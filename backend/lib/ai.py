"""Optional AI refinement on the Emergent Universal Key. Every function falls back to the
rule-based result (never raises) so the studio keeps working without a key or on errors."""

import asyncio
import base64
import json
import logging
import os
import re
import uuid

from lib.engine import MOODS, remusic

logger = logging.getLogger(__name__)

CHAT_PROVIDER, CHAT_MODEL = "anthropic", "claude-sonnet-5-5"
IMAGE_MODEL = "gemini-3.1-flash-image-preview"

SYSTEM = (
    "You are a literary mood analyst and reel art director for English, Hindi (Devanagari) and Hinglish poetry. "
    "Reply with ONE JSON object only, no prose, no markdown fences."
)


def ai_available() -> bool:
    return bool(os.environ.get("EMERGENT_LLM_KEY"))


def _chat(system: str):
    from emergentintegrations.llm.chat import LlmChat

    return LlmChat(api_key=os.environ["EMERGENT_LLM_KEY"], session_id=str(uuid.uuid4()),
                   system_message=system).with_model(CHAT_PROVIDER, CHAT_MODEL)


def _parse_json(raw: str) -> dict:
    m = re.search(r"\{.*\}", raw, re.S)
    if not m:
        raise ValueError("no JSON object in reply")
    return json.loads(m.group(0))


def _clamp(x, lo=0.05, hi=0.99) -> float:
    try:
        return round(max(lo, min(hi, float(x))), 2)
    except (TypeError, ValueError):
        return 0.5


async def enhance(text: str, rules: dict) -> dict:
    """Return the rules analysis refined by the LLM, or the untouched rules analysis."""
    if not ai_available():
        rules["engine_note"] = "Rule-based engine (AI key not configured)"
        return rules
    from emergentintegrations.llm.chat import UserMessage

    labels = list(MOODS)
    prompt = (
        f"Verse ({rules['language']}):\n\"\"\"\n{text}\n\"\"\"\n\n"
        f"Rule-engine guess: primary={rules['primary']['label']}, secondary={rules['secondary']['label']}, "
        f"imagery={rules['imagery']}.\n\n"
        "Return JSON with exactly these keys:\n"
        f'"primary": {{"label": one of {labels}, "confidence": 0-1}},\n'
        f'"secondary": {{"label": one of {labels} (different from primary), "confidence": 0-1}},\n'
        '"imagery": up to 8 short English visual nouns/phrases found or implied in the verse,\n'
        '"summary": one sentence (max 30 words) describing the emotional arc,\n'
        '"scenes": exactly 3 style-agnostic visual scene descriptions (max 30 words each) for a 15s reel: '
        "hook (0-3s close, arresting), build (3-10s), climax (10-15s wide, emotional peak). No painting style words.\n"
        '"captions": 3 short Instagram caption starters in the verse\'s language register,\n'
        '"hashtags": up to 5 extra niche hashtags.'
    )
    try:
        reply = await asyncio.wait_for(_chat(SYSTEM).send_message(UserMessage(text=prompt)), timeout=60)
        data = _parse_json(reply)
        by_label = {m["label"]: m for m in rules["moods"]}
        all_rules = {m["label"]: m for m in rules["moods"]}
        p, s = data.get("primary", {}), data.get("secondary", {})
        if p.get("label") in MOODS and s.get("label") in MOODS and p["label"] != s["label"]:
            def score(d):
                base = all_rules.get(d["label"]) or {"hits": []}
                return {"label": d["label"], "confidence": _clamp(d.get("confidence")),
                        "polarity": MOODS[d["label"]]["polarity"], "hits": base.get("hits", [])}
            primary, secondary = score(p), score(s)
            if secondary["confidence"] > primary["confidence"]:
                secondary["confidence"] = primary["confidence"]
            rest = [m for lbl, m in by_label.items() if lbl not in (primary["label"], secondary["label"])]
            rules["primary"], rules["secondary"] = primary, secondary
            rules["moods"] = [primary, secondary, *rest][:4]
            rules["polarity"] = ("mixed" if primary["polarity"] != secondary["polarity"] or primary["polarity"] == "mixed"
                                 else primary["polarity"])
        img = [str(x).strip().lower() for x in data.get("imagery", []) if str(x).strip()]
        if img:
            rules["imagery"] = list(dict.fromkeys(img))[:8]
        if isinstance(data.get("summary"), str) and data["summary"].strip():
            rules["summary"] = data["summary"].strip()
        scenes = [str(x).strip() for x in data.get("scenes", []) if str(x).strip()]
        if len(scenes) >= 3:
            rules["scenes"] = scenes[:3]
        rules["ai_captions"] = [str(x).strip() for x in data.get("captions", []) if str(x).strip()][:3]
        rules["ai_hashtags"] = [str(x).strip() for x in data.get("hashtags", []) if str(x).strip()][:5]
        rules["engine"] = "ai"
        rules["engine_note"] = f"AI-refined ({CHAT_MODEL}) on top of the rule-based structure engine"
        return remusic(rules, text)
    except Exception as exc:  # any failure → keep the deterministic result
        logger.warning("AI enhance failed, using rules: %s", str(exc)[:200])
        rules["engine_note"] = "Rule-based engine (AI unavailable right now — fallback used)"
        return rules


async def generate_image(prompt: str) -> tuple[bytes, str]:
    """Generate one painting preview. Raises RuntimeError with a user-facing message."""
    if not ai_available():
        raise RuntimeError("AI image generation is not configured")
    from emergentintegrations.llm.chat import LlmChat, UserMessage

    chat = (LlmChat(api_key=os.environ["EMERGENT_LLM_KEY"], session_id=str(uuid.uuid4()),
                    system_message="You are an image generation assistant for classical painting-style reel frames.")
            .with_model("gemini", IMAGE_MODEL).with_params(modalities=["image", "text"]))
    try:
        text, images = await asyncio.wait_for(chat.send_message_multimodal_response(UserMessage(text=prompt)), timeout=120)
    except asyncio.TimeoutError:
        raise RuntimeError("Image generation timed out — please try again")
    except Exception as exc:
        msg = str(exc)
        logger.warning("image generation failed: %s", msg[:200])
        if "budget" in msg.lower() or "402" in msg:
            raise RuntimeError("Universal Key balance is exhausted — top up in Emergent to generate images")
        if "429" in msg:
            raise RuntimeError("Another generation is in progress — wait a moment and retry")
        raise RuntimeError("Image generation failed — please try again")
    if not images:
        raise RuntimeError((text or "No image was generated")[:200])
    img = images[0]
    return base64.b64decode(img["data"]), img.get("mime_type", "image/png")
