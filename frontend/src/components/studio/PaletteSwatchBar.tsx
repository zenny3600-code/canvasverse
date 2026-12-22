import { useState } from "react";
import { Check } from "lucide-react";
import { copyText } from "@/lib/studio";
import type { PromptPack } from "@/lib/types";

export default function PaletteSwatchBar({ pack }: { pack: PromptPack }) {
  const [copied, setCopied] = useState<string | null>(null);
  const copy = (hex: string) => {
    copyText(hex, `Copied ${hex}`);
    setCopied(hex);
    setTimeout(() => setCopied(null), 1200);
  };
  return (
    <section className="rounded-xl border border-line bg-panel p-5 animate-fade-up" data-testid="palette-swatch-bar">
      <div className="flex items-center justify-between">
        <p className="overline">Palette · {pack.style}</p>
        <button
          type="button"
          onClick={() => copyText(pack.palette.map((s) => s.hex).join(", "), "Palette copied")}
          className="font-mono text-[11px] text-gold transition-colors duration-200 hover:text-amber-gold"
          data-testid="copy-palette-button"
        >
          copy all
        </button>
      </div>
      <div className="mt-3 flex h-16 overflow-hidden rounded-lg border border-line">
        {pack.palette.map((s) => (
          <button
            key={s.hex + s.name}
            type="button"
            onClick={() => copy(s.hex)}
            className="group relative flex-1 transition-[flex-grow] duration-300 hover:flex-[1.6]"
            style={{ background: s.hex }}
            aria-label={`Copy ${s.name} ${s.hex}`}
            data-testid={`swatch-${s.hex.slice(1).toLowerCase()}`}
          >
            {copied === s.hex && (
              <span className="absolute inset-0 grid place-items-center bg-black/40 text-white">
                <Check className="size-4" />
              </span>
            )}
          </button>
        ))}
      </div>
      <div className="mt-2 grid grid-cols-5 gap-1">
        {pack.palette.map((s) => (
          <div key={s.name} className="min-w-0">
            <p className="truncate text-[11px] text-parchment/85">{s.name}</p>
            <p className="font-mono text-[10px] text-muted-foreground">{s.hex}</p>
          </div>
        ))}
      </div>
      <div className="mt-4 rounded-lg border border-line bg-panel-2/60 p-3" data-testid="typography-pairing">
        <p className="overline">Typography vibe</p>
        <p className="mt-1 text-sm">
          <span className="font-heading text-base">{pack.typography.display}</span>
          <span className="text-muted-foreground"> + </span>
          <span>{pack.typography.body}</span>
        </p>
        <p className="text-xs text-muted-foreground">{pack.typography.vibe}</p>
      </div>
    </section>
  );
}
