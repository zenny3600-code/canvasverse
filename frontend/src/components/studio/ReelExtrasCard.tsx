import { Copy, FileJson, FileText } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { errorMessage, useExport } from "@/hooks/useVerses";
import { copyText, downloadFile } from "@/lib/studio";
import type { PromptPack } from "@/lib/types";

export default function ReelExtrasCard({ verseId, pack }: { verseId: string; pack: PromptPack }) {
  const exp = useExport(verseId);
  const doExport = (format: "md" | "json") =>
    exp.mutate(format, {
      onSuccess: (r) => {
        downloadFile(r.filename, r.content, r.mime);
        toast.success(`Exported ${r.filename}`);
      },
      onError: (e) => toast.error(errorMessage(e, "Export failed")),
    });

  return (
    <section className="grid gap-4 rounded-xl border border-line bg-panel p-5 md:grid-cols-2 animate-fade-up" data-testid="reel-extras-card">
      <div>
        <div className="flex items-center justify-between">
          <p className="overline">Caption starters</p>
          <button type="button" className="font-mono text-[11px] text-gold hover:text-amber-gold" onClick={() => copyText(pack.captions.join("\n\n"), "Captions copied")} data-testid="copy-captions-button">
            copy
          </button>
        </div>
        <ul className="mt-2 space-y-2" data-testid="caption-list">
          {pack.captions.map((c) => (
            <li key={c} className="rounded-lg border border-line/70 bg-panel-2/60 p-2.5 font-heading text-sm leading-relaxed text-parchment/90">{c}</li>
          ))}
        </ul>
      </div>
      <div className="flex flex-col">
        <div className="flex items-center justify-between">
          <p className="overline">Hashtag pack</p>
          <button type="button" className="font-mono text-[11px] text-gold hover:text-amber-gold" onClick={() => copyText(pack.hashtags.join(" "), "Hashtags copied")} data-testid="copy-hashtags-button">
            copy
          </button>
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5" data-testid="hashtag-list">
          {pack.hashtags.map((h) => (
            <span key={h} className="rounded-full bg-[#1F2D3D] px-2.5 py-0.5 font-mono text-[11px] text-[#BAE6FD]">{h}</span>
          ))}
        </div>
        <div className="mt-auto pt-5">
          <p className="overline mb-2">Export reel brief</p>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={() => doExport("md")} disabled={exp.isPending} data-testid="export-brief-markdown">
              <FileText className="size-3.5" /> Markdown
            </Button>
            <Button size="sm" variant="outline" onClick={() => doExport("json")} disabled={exp.isPending} data-testid="export-brief-json">
              <FileJson className="size-3.5" /> JSON
            </Button>
            <Button
              size="sm"
              variant="ghost"
              disabled={exp.isPending}
              onClick={() => exp.mutate("md", { onSuccess: (r) => copyText(r.content, "Brief copied as Markdown") })}
              data-testid="copy-brief-markdown"
            >
              <Copy className="size-3.5" /> Copy brief
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
