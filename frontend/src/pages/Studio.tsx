import { useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { FilePlus2 } from "lucide-react";
import { toast } from "sonner";
import { buttonVariants } from "@/components/ui/button";
import StudioEditor from "@/components/studio/StudioEditor";
import type { EditorDraft } from "@/components/studio/StudioEditor";
import MoodAnalysisCard from "@/components/studio/MoodAnalysisCard";
import MusicDirectionCard from "@/components/studio/MusicDirectionCard";
import PaletteSwatchBar from "@/components/studio/PaletteSwatchBar";
import StoryboardReelGrid from "@/components/studio/StoryboardReelGrid";
import ReelExtrasCard from "@/components/studio/ReelExtrasCard";
import { errorMessage, useCreateVerse, useMeta, useReanalyze, useUpdateVerse, useVerse, useVerses } from "@/hooks/useVerses";
import { MOOD_COLORS } from "@/lib/studio";
import type { Verse } from "@/lib/types";
import { cn } from "@/lib/utils";

const EMPTY: EditorDraft = { title: "", text: "", language: "auto", notes: "", useAi: true };

function draftFrom(v: Verse | undefined): EditorDraft {
  return v ? { title: v.title, text: v.text, language: v.language, notes: v.notes, useAi: true } : EMPTY;
}

function DraftRail({ activeId }: { activeId?: string }) {
  const { data: verses, isError } = useVerses();
  return (
    <div className="flex gap-2 overflow-x-auto pb-1" data-testid="draft-rail">
      <Link
        to="/studio/new"
        className={cn(buttonVariants({ variant: activeId === "new" ? "default" : "outline", size: "sm" }), "shrink-0")}
        data-testid="new-verse-button"
      >
        <FilePlus2 className="size-3.5" /> New verse
      </Link>
      {isError && <span className="self-center text-xs text-muted-foreground">Library unavailable right now</span>}
      {verses?.map((v) => (
        <Link
          key={v.id}
          to={`/studio/${v.id}`}
          className={cn(
            "flex shrink-0 items-center gap-2 rounded-md border px-3 py-1.5 text-xs transition-colors duration-200",
            v.id === activeId ? "border-gold/60 bg-accent text-accent-foreground" : "border-line bg-panel text-muted-foreground hover:text-parchment",
          )}
          data-testid={`draft-chip-${v.id}`}
        >
          <span className="size-2 rounded-full" style={{ background: MOOD_COLORS[v.analysis.primary.label] }} />
          <span className="max-w-40 truncate">{v.title}</span>
        </Link>
      ))}
    </div>
  );
}

function Workspace({ verse, isNew }: { verse?: Verse; isNew: boolean }) {
  const navigate = useNavigate();
  const { data: meta } = useMeta();
  const [draft, setDraft] = useState<EditorDraft>(() => draftFrom(verse));
  const create = useCreateVerse();
  const reanalyze = useReanalyze(verse?.id ?? "");
  const update = useUpdateVerse(verse?.id ?? "");
  const dirty = !!verse && (draft.text !== verse.text || draft.language !== verse.language);

  const analyze = () => {
    const body = { title: draft.title.trim() || "Untitled verse", text: draft.text, language: draft.language, notes: draft.notes, use_ai: draft.useAi };
    if (isNew || !verse) {
      create.mutate(
        { ...body, style: "auto" },
        {
          onSuccess: (v) => {
            toast.success("Verse analysed and saved");
            navigate(`/studio/${v.id}`, { replace: true });
          },
          onError: (e) => toast.error(errorMessage(e, "Analysis failed")),
        },
      );
    } else {
      reanalyze.mutate(body, {
        onSuccess: (v) => {
          setDraft(draftFrom(v));
          toast.success("Re-analysed");
        },
        onError: (e) => toast.error(errorMessage(e, "Analysis failed")),
      });
    }
  };
  const saveDetails = () =>
    update.mutate(
      { title: draft.title.trim() || "Untitled verse", notes: draft.notes },
      { onSuccess: () => toast.success("Saved"), onError: (e) => toast.error(errorMessage(e, "Save failed")) },
    );

  return (
    <div className="grid grid-cols-12 gap-6">
      <div className="col-span-12 flex flex-col gap-5 lg:col-span-5">
        <div className="lg:sticky lg:top-20">
          <StudioEditor
            draft={draft}
            onChange={setDraft}
            onAnalyze={analyze}
            onSaveDetails={saveDetails}
            analyzing={create.isPending || reanalyze.isPending}
            saving={update.isPending}
            dirty={dirty}
            isNew={isNew}
            aiAvailable={meta?.ai_available ?? false}
          />
        </div>
      </div>
      <div className="col-span-12 flex flex-col gap-6 lg:col-span-7" data-testid="studio-results">
        {verse ? (
          <>
            <MoodAnalysisCard analysis={verse.analysis} />
            <div className="grid gap-6 md:grid-cols-2">
              <PaletteSwatchBar pack={verse.pack} />
              <MusicDirectionCard music={verse.analysis.music} />
            </div>
            <StoryboardReelGrid verse={verse} styles={meta?.styles ?? []} />
            <ReelExtrasCard verseId={verse.id} pack={verse.pack} />
          </>
        ) : (
          <div className="grain flex min-h-[420px] flex-col justify-end rounded-xl border border-dashed border-line bg-panel/60 p-8" data-testid="studio-empty-results">
            <p className="overline">Visual direction board</p>
            <h2 className="mt-2 max-w-md font-heading text-3xl tracking-tight">
              {create.isPending ? "Listening to the verse’s pulse…" : "Your mood map, music cues and painted storyboard appear here."}
            </h2>
            <p className="mt-3 max-w-md text-sm text-muted-foreground">
              Paste a verse on the left in English, Hindi or Hinglish and press <span className="text-gold">Analyse & save</span>.
              With AI refinement on, it can take 10–30 seconds; the rule-based engine is instant.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export default function Studio() {
  const { id } = useParams();
  const isNew = id === "new";
  const { data: verses, isLoading: listLoading, isError: listError } = useVerses();
  const { data: verse, isLoading, isError } = useVerse(id);

  if (!id) {
    if (listLoading) return <div className="mx-auto max-w-7xl p-8 text-muted-foreground">Opening your studio…</div>;
    if (!listError && verses && verses.length > 0) return <Navigate to={`/studio/${verses[0].id}`} replace />;
    return <Navigate to="/studio/new" replace />;
  }

  return (
    <div className="mx-auto max-w-7xl space-y-5 p-4 md:p-8" data-testid="studio-page">
      <DraftRail activeId={id} />
      {!isNew && isLoading ? (
        <div className="rounded-xl border border-line bg-panel p-8 text-muted-foreground" data-testid="studio-loading">Loading verse…</div>
      ) : !isNew && (isError || !verse) ? (
        <div className="rounded-xl border border-line bg-panel p-8" data-testid="studio-not-found">
          <p className="font-heading text-xl">This verse couldn’t be opened.</p>
          <Link to="/studio/new" className={cn(buttonVariants({ size: "sm" }), "mt-4")}>Start a new verse</Link>
        </div>
      ) : (
        <Workspace key={id} verse={isNew ? undefined : verse} isNew={isNew} />
      )}
    </div>
  );
}
