import { Copy, ImagePlus, Loader2, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { errorMessage, useGenerateImage, useImageSrc, useRestyle } from "@/hooks/useVerses";
import { copyText, STYLE_REFERENCE } from "@/lib/studio";
import type { Beat, StoryBeat, StyleInfo, Verse } from "@/lib/types";
import { cn } from "@/lib/utils";

const CARD_BG: Record<Beat, string> = { hook: "#1B222E", build: "#1E2533", climax: "#222B3B" };

const STYLE_ORDER = Object.keys(STYLE_REFERENCE);
const BEAT_OFFSET: Record<Beat, number> = { hook: 0, build: 1, climax: 2 };

function referenceFor(style: string, beat: Beat): string {
  // The style's own reference leads the hook; neighbours vary the build and climax frames.
  const start = Math.max(0, STYLE_ORDER.indexOf(style));
  return STYLE_REFERENCE[STYLE_ORDER[(start + BEAT_OFFSET[beat]) % STYLE_ORDER.length]];
}

function BeatImage({ imageId, style, beat, label }: { imageId?: string; style: string; beat: Beat; label: string }) {
  const { data: src } = useImageSrc(imageId);
  if (imageId && src)
    return <img src={src} alt={`${label} AI preview`} className="h-full w-full object-cover" data-testid="beat-ai-image" />;
  return (
    <>
      <img src={referenceFor(style, beat)} alt={`${style} reference`} className="h-full w-full object-cover opacity-55 saturate-[0.8]" />
      <span className="absolute left-2 top-2 rounded bg-black/55 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider text-parchment/80">
        reference mood
      </span>
    </>
  );
}

function BeatCard({ beat, verse, generating, anyGenerating, onGenerate }: {
  beat: StoryBeat; verse: Verse; generating: boolean; anyGenerating: boolean; onGenerate: () => void;
}) {
  const imageId = verse.images?.[beat.beat];
  return (
    <article
      className="group flex flex-col overflow-hidden rounded-xl border border-line transition-[transform,border-color] duration-200 hover:scale-[1.015] hover:border-amber-gold/40"
      style={{ background: CARD_BG[beat.beat] }}
      data-testid={`storyboard-card-${beat.beat}`}
    >
      <div className="relative aspect-[4/5] overflow-hidden bg-canvas">
        <BeatImage imageId={imageId} style={verse.style} beat={beat.beat} label={beat.label} />
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent p-3 pt-10">
          <p className="font-heading text-[15px] leading-snug text-parchment" data-testid={`beat-lyric-${beat.beat}`}>
            {beat.lyric}
          </p>
        </div>
        {generating && (
          <div className="absolute inset-0 grid place-items-center bg-black/60 backdrop-blur-sm">
            <span className="flex items-center gap-2 text-sm text-parchment">
              <Loader2 className="size-4 animate-spin" /> Painting…
            </span>
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-3">
        <div className="flex items-center justify-between">
          <span className="font-mono text-xs uppercase tracking-[0.16em] text-gold">{beat.label}</span>
          <span className="font-mono text-[11px] text-muted-foreground">{beat.time_range}</span>
        </div>
        <p className="text-xs leading-relaxed text-parchment/80">{beat.visual}</p>
        <p className="text-[11px] text-muted-foreground">
          <span className="text-parchment/70">Camera:</span> {beat.camera}
          <br />
          <span className="text-parchment/70">Transition:</span> {beat.transition}
        </p>
        <pre className="max-h-24 overflow-y-auto whitespace-pre-wrap rounded border border-line/70 bg-canvas/70 p-2 font-mono text-[10px] leading-relaxed text-muted-foreground" data-testid={`beat-prompt-${beat.beat}`}>
          {beat.prompt}
        </pre>
        <div className="mt-auto flex gap-1.5 pt-1">
          <Button size="sm" variant="outline" className="flex-1" onClick={() => copyText(beat.prompt, `${beat.label} prompt copied`)} data-testid={`copy-${beat.beat}-prompt-btn`}>
            <Copy className="size-3.5" /> Copy prompt
          </Button>
          <Button size="sm" variant="secondary" disabled={anyGenerating} onClick={onGenerate} data-testid={`generate-${beat.beat}-image-btn`}>
            <ImagePlus className="size-3.5" /> {imageId ? "Repaint" : "Paint"}
          </Button>
        </div>
      </div>
    </article>
  );
}

export default function StoryboardReelGrid({ verse, styles }: { verse: Verse; styles: StyleInfo[] }) {
  const restyle = useRestyle(verse.id);
  const gen = useGenerateImage(verse.id);
  const pendingBeat = gen.isPending ? gen.variables : undefined;

  const switchStyle = (name: string) => {
    if (name === verse.style || restyle.isPending) return;
    restyle.mutate(name, {
      onSuccess: () => toast.success(`Restyled as ${name}`),
      onError: (e) => toast.error(errorMessage(e, "Could not switch style")),
    });
  };
  const cycle = () => {
    const names = styles.map((s) => s.name);
    switchStyle(names[(names.indexOf(verse.style) + 1) % names.length]);
  };
  const generate = (beat: Beat) =>
    gen.mutate(beat, {
      onSuccess: () => toast.success("Painting preview ready"),
      onError: (e) => toast.error(errorMessage(e, "Image generation failed")),
    });

  return (
    <section className="rounded-xl border border-line bg-panel p-5" data-testid="storyboard-reel-grid">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="overline">Reel storyboard · 15s</p>
          <h3 className="mt-1 font-heading text-2xl tracking-tight" data-testid="current-style-name">{verse.pack.style}</h3>
          <p className="text-xs text-muted-foreground">{verse.pack.era} · {verse.pack.camera_cue}</p>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={() => copyText(verse.pack.storyboard.map((b) => `[${b.label} ${b.time_range}]\n${b.prompt}`).join("\n\n"), "All prompts copied")} data-testid="copy-all-prompts-button">
            <Copy className="size-3.5" /> Copy all
          </Button>
          <Button size="sm" onClick={cycle} disabled={restyle.isPending} data-testid="regenerate-style-button">
            <RefreshCw className={cn("size-3.5", restyle.isPending && "animate-spin")} /> Regenerate style
          </Button>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-1.5" role="radiogroup" aria-label="Painting era" data-testid="style-switcher">
        {styles.map((s) => {
          const active = s.name === verse.style;
          return (
            <button
              key={s.name}
              type="button"
              role="radio"
              aria-checked={active}
              title={`${s.era} — ${s.description}`}
              onClick={() => switchStyle(s.name)}
              className={cn(
                "flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs transition-colors duration-200",
                active ? "border-gold bg-accent text-accent-foreground" : "border-line bg-panel-2 text-muted-foreground hover:text-parchment",
              )}
              data-testid={`style-option-${s.name.toLowerCase().replace(/\s+/g, "-")}`}
            >
              <span className="flex -space-x-1">
                {s.swatches.map((h) => (
                  <span key={h} className="size-2.5 rounded-full ring-1 ring-black/40" style={{ background: h }} />
                ))}
              </span>
              {s.name}
            </button>
          );
        })}
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
        {verse.pack.storyboard.map((b) => (
          <BeatCard
            key={b.beat}
            beat={b}
            verse={verse}
            generating={pendingBeat === b.beat}
            anyGenerating={gen.isPending}
            onGenerate={() => generate(b.beat)}
          />
        ))}
      </div>
      <p className="mt-3 text-[11px] text-muted-foreground">
        <Badge variant="outline" className="mr-1.5 font-mono text-[9px]">negative</Badge>
        {verse.pack.negative_prompt}
      </p>
    </section>
  );
}
