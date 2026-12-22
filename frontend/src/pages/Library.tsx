import { useDeferredValue, useState } from "react";
import { Link } from "react-router-dom";
import { Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { errorMessage, useDeleteVerse, useMeta, useVerses } from "@/hooks/useVerses";
import { GALLERY_IMAGE, MOOD_COLORS } from "@/lib/studio";
import type { Verse } from "@/lib/types";
import { cn } from "@/lib/utils";

const LANGS = ["All", "English", "Hindi", "Hinglish"];
const FALLBACK_MOODS = ["Melancholic", "Nostalgic", "Romantic", "Hopeful", "Bittersweet", "Yearning"];

function VerseCard({ v, onDelete }: { v: Verse; onDelete: () => void }) {
  return (
    <article className="group flex flex-col rounded-xl border border-line bg-panel transition-[transform,border-color] duration-200 hover:-translate-y-0.5 hover:border-gold/40" data-testid={`library-card-${v.id}`}>
      <div className="flex h-2 overflow-hidden rounded-t-xl">
        {v.pack.palette.map((s) => (
          <span key={s.hex + s.name} className="flex-1" style={{ background: s.hex }} />
        ))}
      </div>
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-heading text-lg leading-snug tracking-tight" data-testid="library-card-title">{v.title}</h3>
          {v.is_sample && <Badge variant="outline" className="shrink-0 font-mono text-[9px]">sample</Badge>}
        </div>
        <p className="mt-2 line-clamp-3 whitespace-pre-line font-heading text-sm leading-relaxed text-parchment/75">{v.text}</p>
        <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px]">
          <span className="flex items-center gap-1.5 rounded-full bg-panel-2 px-2 py-0.5" data-testid="library-card-mood">
            <span className="size-2 rounded-full" style={{ background: MOOD_COLORS[v.analysis.primary.label] }} />
            {v.analysis.primary.label} {Math.round(v.analysis.primary.confidence * 100)}%
          </span>
          <span className="rounded-full bg-panel-2 px-2 py-0.5" data-testid="library-card-language">{v.language}</span>
          <span className="rounded-full bg-panel-2 px-2 py-0.5 font-mono">{v.analysis.music.bpm_min}–{v.analysis.music.bpm_max} BPM</span>
          <span className="rounded-full bg-panel-2 px-2 py-0.5">{v.style}</span>
        </div>
        {v.notes && <p className="mt-2 line-clamp-2 text-xs italic text-muted-foreground">“{v.notes}”</p>}
        <div className="mt-auto flex items-center gap-2 pt-4">
          <Link to={`/studio/${v.id}`} className={cn(buttonVariants({ size: "sm" }), "flex-1")} data-testid={`library-open-${v.id}`}>
            Open in studio
          </Link>
          <Button size="icon-sm" variant="ghost" onClick={onDelete} aria-label="Delete verse" data-testid={`library-delete-${v.id}`}>
            <Trash2 className="size-4" />
          </Button>
        </div>
      </div>
    </article>
  );
}

export default function Library() {
  const [q, setQ] = useState("");
  const [mood, setMood] = useState("all");
  const [lang, setLang] = useState("All");
  const [pendingDelete, setPendingDelete] = useState<Verse | null>(null);
  const deferredQ = useDeferredValue(q.trim());
  const { data: meta } = useMeta();
  const moods = meta?.moods ?? FALLBACK_MOODS;
  const { data: verses, isLoading, isError } = useVerses({
    q: deferredQ || undefined,
    mood: mood === "all" ? undefined : mood,
    language: lang === "All" ? undefined : lang,
  });
  const del = useDeleteVerse();

  const confirmDelete = () => {
    if (!pendingDelete) return;
    del.mutate(pendingDelete.id, {
      onSuccess: () => {
        toast.success("Removed from library");
        setPendingDelete(null);
      },
      onError: (e) => toast.error(errorMessage(e, "Delete failed")),
    });
  };

  return (
    <div className="mx-auto max-w-7xl p-4 md:p-8" data-testid="library-page">
      <header
        className="relative overflow-hidden rounded-2xl border border-line bg-cover bg-center p-6 md:p-10"
        style={{ backgroundImage: `linear-gradient(to right, rgba(13,17,23,0.95) 30%, rgba(13,17,23,0.6)), url(${GALLERY_IMAGE})` }}
      >
        <p className="overline">Saved library</p>
        <h1 className="mt-2 max-w-xl font-heading text-4xl tracking-tight md:text-5xl">Every verse, framed and filed.</h1>
        <p className="mt-2 max-w-lg text-sm text-muted-foreground">
          Search your drafts, filter by mood or language and reopen any reel brief in the studio.
        </p>
      </header>

      <div className="mt-6 flex flex-col gap-3 md:flex-row md:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search title, verse, notes or imagery…" className="h-10 pl-9" data-testid="library-search-input" />
        </div>
        <Select value={mood} onValueChange={(v: string) => setMood(v)}>
          <SelectTrigger className="h-10 w-full md:w-48" data-testid="library-mood-filter">
            <SelectValue>{(v) => (v === "all" ? "All moods" : (v as string))}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all" data-testid="mood-filter-all">All moods</SelectItem>
            {moods.map((m) => (
              <SelectItem key={m} value={m} data-testid={`mood-filter-${m.toLowerCase()}`}>{m}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="flex rounded-lg border border-line bg-panel p-1" role="tablist" data-testid="library-language-filter">
          {LANGS.map((l) => (
            <button
              key={l}
              type="button"
              role="tab"
              aria-selected={lang === l}
              onClick={() => setLang(l)}
              className={cn("rounded-md px-3 py-1.5 text-xs transition-colors duration-200", lang === l ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:text-parchment")}
              data-testid={`language-filter-${l.toLowerCase()}`}
            >
              {l}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" data-testid="library-grid">
        {isLoading && [0, 1, 2].map((i) => <div key={i} className="h-56 animate-pulse rounded-xl border border-line bg-panel" />)}
        {isError && <p className="text-sm text-muted-foreground" data-testid="library-error">The library couldn’t load right now. Try again shortly.</p>}
        {!isLoading && !isError && verses?.length === 0 && (
          <div className="col-span-full rounded-xl border border-dashed border-line p-10 text-center" data-testid="library-empty">
            <p className="font-heading text-xl">No verses match these filters.</p>
            <Link to="/studio/new" className={cn(buttonVariants({ size: "sm" }), "mt-4")}>Write a new one</Link>
          </div>
        )}
        {!isError && verses?.map((v) => <VerseCard key={v.id} v={v} onDelete={() => setPendingDelete(v)} />)}
      </div>

      <Dialog open={!!pendingDelete} onOpenChange={(o) => !o && setPendingDelete(null)}>
        <DialogContent data-testid="delete-confirm-dialog">
          <DialogHeader>
            <DialogTitle className="font-heading">Remove “{pendingDelete?.title}”?</DialogTitle>
            <DialogDescription>The verse, its analysis and prompt pack will leave your library.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" data-testid="delete-cancel-button" />}>Cancel</DialogClose>
            <Button variant="destructive" onClick={confirmDelete} disabled={del.isPending} data-testid="delete-confirm-button">
              {del.isPending ? "Removing…" : "Remove"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
