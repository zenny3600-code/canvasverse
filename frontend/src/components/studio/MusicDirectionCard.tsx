import { Music2 } from "lucide-react";
import type { Music } from "@/lib/types";

export default function MusicDirectionCard({ music }: { music: Music }) {
  const mid = Math.round((music.bpm_min + music.bpm_max) / 2);
  const period = `${(60 / mid).toFixed(2)}s`;
  return (
    <section className="rounded-xl border border-line bg-panel p-5 animate-fade-up" data-testid="music-direction-card">
      <div className="flex items-center justify-between">
        <p className="overline">Music direction</p>
        <Music2 className="size-4 text-gold" />
      </div>
      <div className="mt-3 flex items-end justify-between gap-3">
        <div>
          <p className="font-mono text-3xl tracking-tight" data-testid="bpm-range-value">
            {music.bpm_min}–{music.bpm_max}
            <span className="ml-1 text-sm text-muted-foreground">BPM</span>
          </p>
          <p className="mt-1 font-mono text-sm text-gold" data-testid="musical-key-value">{music.key}</p>
        </div>
        <div className="flex h-10 items-end gap-[3px]" style={{ ["--bpm-period" as string]: period }} aria-hidden>
          {[0.6, 1, 0.75, 0.9, 0.5, 0.8, 0.65].map((h, i) => (
            <span
              key={i}
              className="w-1 origin-bottom rounded-full bg-gold/80 animate-bpm-pulse"
              style={{ height: `${h * 100}%`, animationDelay: `${i * 0.09}s` }}
            />
          ))}
        </div>
      </div>
      <p className="mt-2 text-sm text-muted-foreground" data-testid="key-mood-value">{music.key_mood}</p>
      {music.raga_hint && (
        <p className="mt-1 text-xs text-parchment/80" data-testid="raga-hint-value">Raga colour: {music.raga_hint}</p>
      )}
      <div className="mt-3 space-y-2">
        <div className="flex flex-wrap gap-1.5" data-testid="music-textures">
          {music.textures.map((t) => (
            <span key={t} className="rounded border border-verdigris/50 bg-verdigris/15 px-2 py-0.5 text-xs text-[#9FD3CC]">{t}</span>
          ))}
        </div>
        <div className="flex flex-wrap gap-1.5" data-testid="music-instruments">
          {music.instruments.map((t) => (
            <span key={t} className="rounded border border-terracotta/40 bg-terracotta/10 px-2 py-0.5 text-xs text-[#E9B4A3]">{t}</span>
          ))}
        </div>
      </div>
    </section>
  );
}
