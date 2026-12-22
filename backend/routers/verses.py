"""Verses, analysis, prompt packs, preview images and exports — all scoped to the signed-in user."""

import json
import logging
import re
import uuid
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, Header, HTTPException, Query, Response
from pymongo.errors import DuplicateKeyError
from starlette.concurrency import run_in_threadpool

from clerk_auth import require_user, verify_session_token
from lib import ai
from lib.db import db
from lib.engine import MOODS, STYLES, analyze_rules, build_pack, resolve_style, to_markdown
from lib.samples import SAMPLES
from models.verse import (AnalyzeRequest, ExportResponse, ImageRequest, MetaResponse, StyleInfo, StyleRequest,
                          Verse, VerseCreate, VerseUpdate, now_utc)
from storage import APP_NAME, get_object, put_object

router = APIRouter()
logger = logging.getLogger(__name__)


def _verse(doc: dict) -> Verse:
    for f in ("created_at", "updated_at"):
        if isinstance(doc.get(f), datetime) and doc[f].tzinfo is None:
            doc[f] = doc[f].replace(tzinfo=timezone.utc)
    return Verse(**doc)


async def _get_owned(verse_id: str, user_id: str) -> dict:
    doc = await db.verses.find_one({"id": verse_id, "user_id": user_id, "is_deleted": {"$ne": True}}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Verse not found")
    return doc


async def _seed_if_new(user_id: str) -> None:
    try:
        res = await db.user_meta.update_one({"user_id": user_id}, {"$setOnInsert": {"user_id": user_id,
                                            "seeded_at": now_utc()}}, upsert=True)
    except DuplicateKeyError:
        return
    if res.upserted_id is None:
        return
    for i, s in enumerate(SAMPLES):
        analysis = analyze_rules(s["text"], s["language"])
        pack = build_pack(analysis, s["style"], s["text"])
        v = Verse(title=s["title"], text=s["text"], language=s["language"], notes=s["notes"], style=s["style"],
                  analysis=analysis, pack=pack, is_sample=True)
        doc = v.model_dump()
        # Older timestamps for samples so the user's own drafts sort above them.
        doc["created_at"] = doc["updated_at"] = datetime(2025, 1, 1, 12, i, tzinfo=timezone.utc)
        await db.verses.insert_one({**doc, "user_id": user_id})


async def _analyze(text: str, language: str, use_ai: bool) -> dict:
    rules = analyze_rules(text, language)
    if use_ai:
        return await ai.enhance(text, rules)
    rules["engine_note"] = "Rule-based engine (AI refinement switched off)"
    return rules


# ---------------------------------------------------------------- meta

@router.get("/meta", response_model=MetaResponse)
async def meta():
    return MetaResponse(
        styles=[StyleInfo(name=n, era=s["era"], description=s["description"], swatches=[h for _, h in s["palette"]])
                for n, s in STYLES.items()],
        moods=list(MOODS), languages=["English", "Hindi", "Hinglish"], ai_available=ai.ai_available())


# ---------------------------------------------------------------- verses CRUD

@router.get("/verses", response_model=list[Verse])
async def list_verses(q: Optional[str] = None, mood: Optional[str] = None, language: Optional[str] = None,
                      user: dict = Depends(require_user)):
    await _seed_if_new(user["user_id"])
    query: dict = {"user_id": user["user_id"], "is_deleted": {"$ne": True}}
    if mood:
        query["analysis.primary.label"] = mood
    if language:
        query["language"] = language
    if q and q.strip():
        rx = {"$regex": re.escape(q.strip()), "$options": "i"}
        query["$or"] = [{"title": rx}, {"text": rx}, {"notes": rx}, {"analysis.imagery": rx}]
    docs = await db.verses.find(query, {"_id": 0}).sort("updated_at", -1).to_list(500)
    return [_verse(d) for d in docs]


@router.post("/verses", response_model=Verse, status_code=201)
async def create_verse(body: VerseCreate, user: dict = Depends(require_user)):
    analysis = await _analyze(body.text, body.language, body.use_ai)
    style = resolve_style(body.style, analysis)
    v = Verse(title=body.title.strip() or "Untitled verse", text=body.text, language=analysis["language"],
              notes=body.notes, style=style, analysis=analysis, pack=build_pack(analysis, style, body.text))
    await db.verses.insert_one({**v.model_dump(), "user_id": user["user_id"]})
    return v


@router.get("/verses/{verse_id}", response_model=Verse)
async def get_verse(verse_id: str, user: dict = Depends(require_user)):
    return _verse(await _get_owned(verse_id, user["user_id"]))


@router.patch("/verses/{verse_id}", response_model=Verse)
async def update_verse(verse_id: str, body: VerseUpdate, user: dict = Depends(require_user)):
    await _get_owned(verse_id, user["user_id"])
    changes = {k: v for k, v in body.model_dump().items() if v is not None}
    changes["updated_at"] = now_utc()
    await db.verses.update_one({"id": verse_id, "user_id": user["user_id"]}, {"$set": changes})
    return _verse(await _get_owned(verse_id, user["user_id"]))


@router.post("/verses/{verse_id}/analyze", response_model=Verse)
async def reanalyze(verse_id: str, body: AnalyzeRequest, user: dict = Depends(require_user)):
    doc = await _get_owned(verse_id, user["user_id"])
    analysis = await _analyze(body.text, body.language, body.use_ai)
    style = doc["style"] if doc.get("style") in STYLES else resolve_style("auto", analysis)
    changes = {"title": body.title.strip() or doc["title"], "text": body.text, "notes": body.notes,
               "language": analysis["language"], "analysis": analysis, "style": style,
               "pack": build_pack(analysis, style, body.text), "images": {}, "updated_at": now_utc()}
    await db.verses.update_one({"id": verse_id, "user_id": user["user_id"]}, {"$set": changes})
    return _verse({**doc, **changes})


@router.post("/verses/{verse_id}/style", response_model=Verse)
async def restyle(verse_id: str, body: StyleRequest, user: dict = Depends(require_user)):
    if body.style not in STYLES:
        raise HTTPException(status_code=422, detail=f"Unknown style. Choose one of: {', '.join(STYLES)}")
    doc = await _get_owned(verse_id, user["user_id"])
    changes = {"style": body.style, "pack": build_pack(doc["analysis"], body.style, doc["text"]), "images": {},
               "updated_at": now_utc()}
    await db.verses.update_one({"id": verse_id, "user_id": user["user_id"]}, {"$set": changes})
    return _verse({**doc, **changes})


@router.delete("/verses/{verse_id}", status_code=204)
async def delete_verse(verse_id: str, user: dict = Depends(require_user)):
    res = await db.verses.update_one({"id": verse_id, "user_id": user["user_id"], "is_deleted": {"$ne": True}},
                                     {"$set": {"is_deleted": True, "updated_at": now_utc()}})
    if res.matched_count == 0:
        raise HTTPException(status_code=404, detail="Verse not found")
    await db.images.update_many({"verse_id": verse_id, "user_id": user["user_id"]}, {"$set": {"is_deleted": True}})
    return Response(status_code=204)


# ---------------------------------------------------------------- preview images

@router.post("/verses/{verse_id}/images", response_model=Verse)
async def generate_preview(verse_id: str, body: ImageRequest, user: dict = Depends(require_user)):
    doc = await _get_owned(verse_id, user["user_id"])
    beat = next((b for b in doc["pack"]["storyboard"] if b["beat"] == body.beat), None)
    if not beat:
        raise HTTPException(status_code=404, detail="Storyboard beat not found")
    try:
        data, mime = await ai.generate_image(beat["prompt"])
    except RuntimeError as exc:
        raise HTTPException(status_code=502, detail=str(exc))
    ext = "jpg" if "jpeg" in mime else "webp" if "webp" in mime else "png"
    path = f"{APP_NAME}/previews/{user['user_id']}/{uuid.uuid4()}.{ext}"
    try:
        result = await run_in_threadpool(put_object, path, data, mime)
    except Exception as exc:
        logger.warning("storage upload failed: %s", str(exc)[:200])
        raise HTTPException(status_code=502, detail="Could not save the preview image — please try again")
    image_id = str(uuid.uuid4())
    await db.images.insert_one({"id": image_id, "user_id": user["user_id"], "verse_id": verse_id, "beat": body.beat,
                                "storage_path": result["path"], "content_type": mime, "style": doc["style"],
                                "is_deleted": False, "created_at": now_utc()})
    images = {**doc.get("images", {}), body.beat: image_id}
    await db.verses.update_one({"id": verse_id, "user_id": user["user_id"]},
                               {"$set": {"images": images, "updated_at": now_utc()}})
    return _verse({**doc, "images": images})


# <img src> cannot send headers, so the token may also arrive as ?auth=<token>.
@router.get("/images/{image_id}")
async def get_image(image_id: str, authorization: str = Header(None), auth: str = Query(None)):
    token = authorization[7:] if authorization and authorization.lower().startswith("bearer ") else auth
    if not token:
        raise HTTPException(status_code=401, detail="Not signed in")
    claims = await run_in_threadpool(verify_session_token, token)
    rec = await db.images.find_one({"id": image_id, "user_id": claims["sub"], "is_deleted": False})
    if not rec:
        raise HTTPException(status_code=404, detail="Image not found")
    try:
        data, ctype = await run_in_threadpool(get_object, rec["storage_path"])
    except Exception:
        raise HTTPException(status_code=502, detail="Could not load the image")
    return Response(content=data, media_type=rec.get("content_type", ctype),
                    headers={"Cache-Control": "private, max-age=86400"})


# ---------------------------------------------------------------- export

@router.get("/verses/{verse_id}/export", response_model=ExportResponse)
async def export_brief(verse_id: str, format: str = Query("md", pattern="^(md|json)$"),
                       user: dict = Depends(require_user)):
    v = _verse(await _get_owned(verse_id, user["user_id"])).model_dump(mode="json")
    slug = re.sub(r"[^a-z0-9]+", "-", v["title"].lower()).strip("-") or "reel-brief"
    if format == "json":
        brief = {"schema": "canvasverse.reel-brief/v1", **{k: v[k] for k in
                 ("id", "title", "language", "text", "notes", "style", "analysis", "pack", "created_at", "updated_at")}}
        return ExportResponse(filename=f"{slug}.json", mime="application/json",
                              content=json.dumps(brief, ensure_ascii=False, indent=2))
    return ExportResponse(filename=f"{slug}.md", mime="text/markdown", content=to_markdown(v))
