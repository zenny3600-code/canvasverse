# CanvasVerse — Lyric-to-Mood & Visual Reel Studio (SPEC)

Writers paste English / Hindi (Devanagari) / Hinglish verses; app analyses mood, rhyme, cadence, suggests BPM/key and
builds an old-painting reel storyboard (Hook 0-3s, Build 3-10s, Climax 10-15s) with prompts, 5-swatch palette,
typography vibe, camera cues, captions, hashtags. Optional AI painting preview per beat. Export Markdown/JSON brief.

## Auth
Emergent-managed Clerk (email+password, Google). Every /api/verses* and /api/images* route requires a Clerk session
token (Bearer). Each user sees only their own verses (user_id = Clerk sub). No roles/admin.

## Engines
- backend/lib/engine.py: rule-based (offline) language detection, tri-lingual lexicon mood scoring, syllables
  (vowel groups / Devanagari aksharas), rhyme scheme, music table, 5 styles (Oil Painting, Impasto Nocturne,
  Vintage Watercolor, Romantic Chiaroscuro, Mughal Miniature), prompt pack, markdown export.
- backend/lib/ai.py: optional refinement via EMERGENT_LLM_KEY (claude-sonnet-5-5) -> falls back to rules on any error.
  Images: gemini-3.1-flash-image-preview, stored in Emergent object storage (canvasverse/previews/<user>/<uuid>).

## Data (MongoDB)
- verses: Verse model (models/verse.py) + user_id, is_deleted (soft delete).
- user_meta: {user_id, seeded_at} — first GET /api/verses seeds 4 sample verses per user:
  "Baadlon Ki Baraat (sample)" Hindi Melancholic AABA; "Bright Star — John Keats (sample)" English;
  "Rooftop Gold (sample chorus)" English Bittersweet AAAA; "Baarish Wali Yaad (sample)" Hinglish Nostalgic AABB.
- images: {id, user_id, verse_id, beat, storage_path, content_type, is_deleted}.

## API (all under /api)
GET /meta · GET /verses?q=&mood=&language= · POST /verses · GET/PATCH/DELETE /verses/{id} ·
POST /verses/{id}/analyze · POST /verses/{id}/style · POST /verses/{id}/images {beat} ·
GET /images/{id}?auth=<token> · GET /verses/{id}/export?format=md|json · GET /clerk/config

## Frontend routes
/ landing · /sign-in · /sign-up · /studio (redirects to latest verse) · /studio/new · /studio/:id · /library
