// Hand-written mirrors of backend/models/verse.py — keep in sync.
export type Language = "English" | "Hindi" | "Hinglish";
export type LanguageIn = "auto" | Language;
export type Beat = "hook" | "build" | "climax";

export interface MoodScore {
  label: string;
  confidence: number;
  polarity: string;
  hits: string[];
}

export interface LineStat {
  text: string;
  syllables: number;
  end_word: string;
  rhyme_letter: string;
}

export interface Structure {
  line_count: number;
  word_count: number;
  avg_syllables: number;
  cadence: string;
  beat_feel: string;
  rhyme_scheme: string;
  rhyme_tag: string;
  lines: LineStat[];
}

export interface Music {
  bpm_min: number;
  bpm_max: number;
  key: string;
  scale: string;
  key_mood: string;
  raga_hint: string | null;
  textures: string[];
  instruments: string[];
}

export interface Analysis {
  language: Language;
  primary: MoodScore;
  secondary: MoodScore;
  moods: MoodScore[];
  polarity: string;
  imagery: string[];
  summary: string;
  structure: Structure;
  music: Music;
  scenes: string[];
  ai_captions: string[];
  ai_hashtags: string[];
  engine: "ai" | "rules";
  engine_note: string;
}

export interface Swatch {
  name: string;
  hex: string;
}

export interface Typography {
  display: string;
  body: string;
  vibe: string;
}

export interface StoryBeat {
  beat: Beat;
  label: string;
  time_range: string;
  lyric: string;
  visual: string;
  prompt: string;
  camera: string;
  transition: string;
}

export interface PromptPack {
  style: string;
  era: string;
  palette: Swatch[];
  typography: Typography;
  camera_cue: string;
  storyboard: StoryBeat[];
  hashtags: string[];
  captions: string[];
  negative_prompt: string;
}

export interface Verse {
  id: string;
  title: string;
  text: string;
  language: Language;
  notes: string;
  style: string;
  analysis: Analysis;
  pack: PromptPack;
  images: Partial<Record<Beat, string>>;
  is_sample: boolean;
  created_at: string;
  updated_at: string;
}

export interface VerseCreate {
  title: string;
  text: string;
  language: LanguageIn;
  notes: string;
  style: string;
  use_ai: boolean;
}

export interface VerseUpdate {
  title?: string;
  notes?: string;
}

export interface AnalyzeRequest {
  title: string;
  text: string;
  language: LanguageIn;
  notes: string;
  use_ai: boolean;
}

export interface StyleInfo {
  name: string;
  era: string;
  description: string;
  swatches: string[];
}

export interface MetaResponse {
  styles: StyleInfo[];
  moods: string[];
  languages: string[];
  ai_available: boolean;
}

export interface ExportResponse {
  filename: string;
  mime: string;
  content: string;
}
