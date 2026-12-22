import { useMemo } from "react";
import { Sparkles, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { liveStats, RHYME_COLORS } from "@/lib/rhyme";
import type { LanguageIn } from "@/lib/types";

export interface EditorDraft {
  title: string;
  text: string;
  language: LanguageIn;
  notes: string;
  useAi: boolean;
}

const LANG_LABELS: Record<string, string> = {
  auto: "Auto-detect",
  English: "English",
  Hindi: "Hindi (Devanagari)",
  Hinglish: "Hinglish",
};

interface Props {
  draft: EditorDraft;
  onChange: (d: EditorDraft) => void;
  onAnalyze: () => void;
  onSaveDetails?: () => void;
  analyzing: boolean;
  saving?: boolean;
  dirty: boolean;
  isNew: boolean;
  aiAvailable: boolean;
}

export default function StudioEditor({ draft, onChange, onAnalyze, onSaveDetails, analyzing, saving, dirty, isNew, aiAvailable }: Props) {
  const stats = useMemo(() => liveStats(draft.text), [draft.text]);
  const set = <K extends keyof EditorDraft>(k: K, v: EditorDraft[K]) => onChange({ ...draft, [k]: v });

  return (
    <section className="rounded-xl border border-line bg-panel p-4 md:p-5" data-testid="studio-editor">
      <div className="flex items-center justify-between gap-2">
        <p className="overline">Composer</p>
        <div className="flex items-center gap-3 font-mono text-xs text-muted-foreground" data-testid="editor-live-counts">
          <span data-testid="editor-line-count">{stats.lineCount} lines</span>
          <span className="text-line">|</span>
          <span data-testid="editor-word-count">{stats.wordCount} words</span>
          {stats.scheme && (
            <>
              <span className="text-line">|</span>
              <span className="text-gold" data-testid="editor-live-scheme">{stats.scheme.slice(0, 12)}</span>
            </>
          )}
        </div>
      </div>

      <Input
        value={draft.title}
        onChange={(e) => set("title", e.target.value)}
        placeholder="Title your verse"
        className="mt-3 h-11 border-transparent bg-transparent px-0 font-heading text-2xl tracking-tight focus-visible:border-transparent focus-visible:ring-0"
        maxLength={120}
        data-testid="verse-title-input"
      />

      <Textarea
        value={draft.text}
        onChange={(e) => set("text", e.target.value)}
        placeholder={"Paste a shayari, poem or song verse…\nदिल की बात यहाँ लिखिए…"}
        className="mt-2 min-h-56 resize-y border-line bg-panel-2 font-heading text-lg leading-relaxed"
        lang="hi"
        maxLength={4000}
        data-testid="verse-editor-textarea"
      />

      <div className="mt-4">
        <p className="overline mb-2">Rhyme-end highlighter</p>
        <div className="max-h-56 space-y-1 overflow-y-auto rounded-lg border border-line/70 bg-canvas/60 p-3" data-testid="rhyme-highlighter">
          {stats.lines.length === 0 && <p className="text-sm text-muted-foreground">Line endings light up here as you type.</p>}
          {stats.lines.map((l, i) => {
            const color = RHYME_COLORS[l.colorIndex % RHYME_COLORS.length];
            const head = l.endWord ? l.text.slice(0, l.text.lastIndexOf(l.endWord)) : l.text;
            const tail = l.endWord ? l.text.slice(l.text.lastIndexOf(l.endWord)) : "";
            return (
              <div key={i} className="flex items-baseline gap-3" data-testid={`rhyme-line-${i}`}>
                <span
                  className="w-5 shrink-0 text-center font-mono text-xs font-semibold"
                  style={{ color: l.rhymes ? color : "#5B6474" }}
                >
                  {l.letter}
                </span>
                <span className="font-heading text-[15px] leading-relaxed text-parchment/85">
                  {head}
                  <mark
                    className="rounded px-1 text-parchment"
                    style={{ background: l.rhymes ? `${color}33` : "transparent", boxShadow: l.rhymes ? `inset 0 -2px 0 ${color}` : "none" }}
                  >
                    {tail}
                  </mark>
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label className="overline">Language</Label>
          <Select value={draft.language} onValueChange={(v: string) => set("language", v as LanguageIn)}>
            <SelectTrigger className="w-full" data-testid="language-select">
              <SelectValue>{(v) => LANG_LABELS[v as string]}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {Object.entries(LANG_LABELS).map(([v, l]) => (
                <SelectItem key={v} value={v} data-testid={`language-option-${v.toLowerCase()}`}>{l}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <label className="flex items-center gap-2.5 self-end rounded-lg border border-line bg-panel-2 px-3 py-2 text-sm" data-testid="ai-toggle-label">
          <Checkbox checked={draft.useAi} onCheckedChange={(c) => set("useAi", !!c)} data-testid="ai-refine-checkbox" />
          <span className="flex items-center gap-1.5">
            <Sparkles className="size-3.5 text-gold" /> AI refinement
          </span>
          <span className="ml-auto font-mono text-[10px] text-muted-foreground">{aiAvailable ? "rules fallback" : "rules only"}</span>
        </label>
      </div>

      <div className="mt-3 space-y-1.5">
        <Label className="overline">Mood notes</Label>
        <Textarea
          value={draft.notes}
          onChange={(e) => set("notes", e.target.value)}
          placeholder="Your own notes — who it's for, the reel idea, a reference song…"
          className="min-h-20 border-line bg-panel-2 text-sm"
          maxLength={2000}
          data-testid="mood-notes-textarea"
        />
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button
          onClick={onAnalyze}
          disabled={analyzing || !draft.text.trim()}
          className="h-10 px-5 transition-transform duration-200 active:scale-[0.98]"
          data-testid="analyze-verse-button"
        >
          <Wand2 className="size-4" />
          {analyzing ? "Reading the verse…" : isNew ? "Analyse & save" : dirty ? "Re-analyse & save" : "Re-analyse"}
        </Button>
        {!isNew && onSaveDetails && (
          <Button variant="outline" onClick={onSaveDetails} disabled={saving} className="h-10" data-testid="save-details-button">
            {saving ? "Saving…" : "Save title & notes"}
          </Button>
        )}
        {dirty && !isNew && (
          <span className="text-xs text-amber-gold" data-testid="editor-dirty-hint">Verse edited — re-analyse to refresh results</span>
        )}
      </div>
    </section>
  );
}
