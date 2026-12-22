// Client-side mirror of lib/engine.py's line/rhyme helpers, for the live editor highlighter.
const DEVA = /[\u0900-\u097F]/;
const TOKEN = /[\u0900-\u097F]+(?:-[\u0900-\u097F]+)*|[A-Za-z']+/g;

export const RHYME_COLORS = ["#D4AF37", "#C86D51", "#6C8EAD", "#8DB48E", "#B5485D", "#9B7EC4"];

const VOWEL_TO_MATRA: Record<string, string> = {
  "आ": "ा", "इ": "ि", "ई": "ी", "उ": "ु", "ऊ": "ू", "ए": "े", "ऐ": "ै", "ओ": "ो", "औ": "ौ",
};

function normalize(s: string): string {
  return s.normalize("NFC").replace(/\u093C/g, "").toLowerCase();
}

function rhymeKey(word: string): string {
  const w = normalize(word);
  if (DEVA.test(w)) {
    const m = w.replace(/[आइईउऊएऐओऔ]/g, (c) => VOWEL_TO_MATRA[c] ?? c);
    return m.length >= 2 ? m.slice(-2) : m;
  }
  const m = w.match(/[aeiouy]+[^aeiouy]*$/);
  let key = m ? m[0] : w.slice(-2);
  if (key.length === 1 && w.length >= 2) key = w.slice(-2);
  return key;
}

export interface LiveLine {
  text: string;
  endWord: string;
  letter: string;
  colorIndex: number;
  rhymes: boolean;
}

export function liveStats(text: string) {
  const lines = text.replace(/\r/g, "").split("\n").map((l) => l.trim()).filter(Boolean);
  const words = text.match(TOKEN)?.length ?? 0;
  const seen = new Map<string, number>();
  const keys: string[] = [];
  const out: LiveLine[] = lines.map((ln) => {
    const toks = ln.match(TOKEN) ?? [];
    const end = toks[toks.length - 1] ?? "";
    const key = end ? rhymeKey(end) : `_${seen.size}`;
    if (!seen.has(key)) seen.set(key, seen.size);
    keys.push(key);
    const idx = seen.get(key)!;
    return { text: ln, endWord: end, letter: String.fromCharCode(65 + Math.min(idx, 25)), colorIndex: idx, rhymes: false };
  });
  out.forEach((l, i) => {
    l.rhymes = keys.filter((k) => k === keys[i]).length > 1;
  });
  return { lines: out, lineCount: lines.length, wordCount: words, scheme: out.map((l) => l.letter).join("") };
}
