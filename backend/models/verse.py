"""Pydantic models for CanvasVerse. Mirrored by hand in frontend/src/lib/types.ts."""

import uuid
from datetime import datetime, timezone
from typing import Literal, Optional

from pydantic import BaseModel, Field

Language = Literal["English", "Hindi", "Hinglish"]
LanguageIn = Literal["auto", "English", "Hindi", "Hinglish"]
Beat = Literal["hook", "build", "climax"]


def now_utc() -> datetime:
    return datetime.now(timezone.utc)


class MoodScore(BaseModel):
    label: str
    confidence: float
    polarity: str
    hits: list[str] = []


class LineStat(BaseModel):
    text: str
    syllables: int
    end_word: str
    rhyme_letter: str


class Structure(BaseModel):
    line_count: int
    word_count: int
    avg_syllables: float
    cadence: str
    beat_feel: str
    rhyme_scheme: str
    rhyme_tag: str
    lines: list[LineStat]


class Music(BaseModel):
    bpm_min: int
    bpm_max: int
    key: str
    scale: str
    key_mood: str
    raga_hint: Optional[str] = None
    textures: list[str]
    instruments: list[str]


class Analysis(BaseModel):
    language: Language
    primary: MoodScore
    secondary: MoodScore
    moods: list[MoodScore]
    polarity: str
    imagery: list[str]
    summary: str
    structure: Structure
    music: Music
    scenes: list[str]
    ai_captions: list[str] = []
    ai_hashtags: list[str] = []
    engine: Literal["ai", "rules"]
    engine_note: str


class Swatch(BaseModel):
    name: str
    hex: str


class Typography(BaseModel):
    display: str
    body: str
    vibe: str


class StoryBeat(BaseModel):
    beat: Beat
    label: str
    time_range: str
    lyric: str
    visual: str
    prompt: str
    camera: str
    transition: str


class PromptPack(BaseModel):
    style: str
    era: str
    palette: list[Swatch]
    typography: Typography
    camera_cue: str
    storyboard: list[StoryBeat]
    hashtags: list[str]
    captions: list[str]
    negative_prompt: str


class Verse(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    text: str
    language: Language
    notes: str = ""
    style: str
    analysis: Analysis
    pack: PromptPack
    images: dict[str, str] = {}
    is_sample: bool = False
    created_at: datetime = Field(default_factory=now_utc)
    updated_at: datetime = Field(default_factory=now_utc)


class VerseCreate(BaseModel):
    title: str = Field(default="Untitled verse", max_length=120)
    text: str = Field(min_length=1, max_length=4000)
    language: LanguageIn = "auto"
    notes: str = Field(default="", max_length=2000)
    style: str = "auto"
    use_ai: bool = True


class VerseUpdate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=120)
    notes: Optional[str] = Field(default=None, max_length=2000)


class AnalyzeRequest(BaseModel):
    title: str = Field(default="Untitled verse", max_length=120)
    text: str = Field(min_length=1, max_length=4000)
    language: LanguageIn = "auto"
    notes: str = Field(default="", max_length=2000)
    use_ai: bool = True


class StyleRequest(BaseModel):
    style: str


class ImageRequest(BaseModel):
    beat: Beat


class StyleInfo(BaseModel):
    name: str
    era: str
    description: str
    swatches: list[str]


class MetaResponse(BaseModel):
    styles: list[StyleInfo]
    moods: list[str]
    languages: list[str]
    ai_available: bool


class ExportResponse(BaseModel):
    filename: str
    mime: str
    content: str
