import { Badge } from "@/components/ui/badge";
import { MOOD_COLORS } from "@/lib/studio";
import type { Analysis } from "@/lib/types";

export default function MoodAnalysisCard({ analysis }: { analysis: Analysis }) {
  const st = analysis.structure;
  return (
    <section className="rounded-xl border border-line bg-panel p-5 animate-fade-up" data-testid="mood-analysis-card">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="overline">Mood & cadence</p>
        <Badge variant="outline" className="border-gold/30 font-mono text-[10px] text-gold" data-testid="analysis-engine-badge">
          {analysis.engine === "ai" ? "AI + rules" : "Rule-based"}
        </Badge>
      </div>

      <div className="mt-3 grid gap-5 md:grid-cols-[1.1fr_1fr]">
        <div>
          <h3 className="font-heading text-3xl tracking-tight" data-testid="primary-mood-label">
            {analysis.primary.label}
            <span className="ml-2 font-mono text-base text-gold" data-testid="primary-mood-confidence">
              {Math.round(analysis.primary.confidence * 100)}%
            </span>
          </h3>
          <p className="mt-1 text-sm text-muted-foreground" data-testid="secondary-mood-label">
            with <span className="text-parchment">{analysis.secondary.label}</span> undertones ·{" "}
            <span className="font-mono text-xs">{analysis.polarity} polarity</span>
          </p>
          <div className="mt-4 space-y-2.5" data-testid="mood-confidence-bars">
            {analysis.moods.map((m) => (
              <div key={m.label}>
                <div className="flex justify-between text-xs">
                  <span>{m.label}</span>
                  <span className="font-mono text-muted-foreground">{Math.round(m.confidence * 100)}%</span>
                </div>
                <div
                  className="mt-1 h-1.5 overflow-hidden rounded-full bg-panel-2"
                  role="progressbar"
                  aria-label={`${m.label} confidence`}
                  aria-valuenow={Math.round(m.confidence * 100)}
                >
                  <div
                    className="h-full origin-left rounded-full animate-grow-x"
                    style={{ width: `${m.confidence * 100}%`, background: MOOD_COLORS[m.label] ?? "#D4AF37" }}
                  />
                </div>
              </div>
            ))}
          </div>
          <p className="mt-4 text-sm leading-relaxed text-parchment/80" data-testid="analysis-summary">{analysis.summary}</p>
        </div>

        <div className="space-y-4">
          <div>
            <p className="overline mb-2">Imagery</p>
            <div className="flex flex-wrap gap-1.5" data-testid="imagery-keywords">
              {analysis.imagery.map((w) => (
                <span key={w} className="rounded-full border border-line bg-panel-2 px-2.5 py-0.5 text-xs text-parchment/90">{w}</span>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-lg border border-line bg-panel-2/60 p-3">
              <p className="overline">Rhyme scheme</p>
              <p className="mt-1 font-mono text-lg text-gold" data-testid="rhyme-scheme-value">{st.rhyme_scheme.slice(0, 10) || "—"}</p>
              <p className="text-xs text-muted-foreground" data-testid="rhyme-scheme-tag">{st.rhyme_tag}</p>
            </div>
            <div className="rounded-lg border border-line bg-panel-2/60 p-3">
              <p className="overline">Syllables / line</p>
              <p className="mt-1 font-mono text-lg" data-testid="avg-syllables-value">{st.avg_syllables}</p>
              <p className="text-xs text-muted-foreground">{st.line_count} lines · {st.word_count} words</p>
            </div>
          </div>
          <div className="rounded-lg border border-line bg-panel-2/60 p-3">
            <p className="overline">Cadence</p>
            <p className="mt-1 text-sm" data-testid="cadence-value">{st.cadence}</p>
            <p className="text-xs text-muted-foreground">{st.beat_feel}</p>
            <div className="mt-2 flex h-8 items-end gap-1" aria-label="syllables per line">
              {st.lines.map((l, i) => (
                <div
                  key={i}
                  title={`Line ${i + 1}: ${l.syllables} syllables`}
                  className="max-w-5 flex-1 rounded-sm bg-gold/60"
                  style={{ height: `${Math.min(100, (l.syllables / Math.max(...st.lines.map((x) => x.syllables))) * 100)}%` }}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
      <p className="mt-4 font-mono text-[10px] text-muted-foreground" data-testid="analysis-engine-note">{analysis.engine_note}</p>
    </section>
  );
}
