import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { GALLERY_IMAGE } from "@/lib/studio";

const SCHEMA = `Verse {
  id, title, text, language: "English"|"Hindi"|"Hinglish",
  notes, style, is_sample, images {hook|build|climax → image_id},
  analysis: {
    primary/secondary: { label, confidence 0–1, polarity, hits[] },
    moods[], polarity, imagery[], summary,
    structure: { line_count, word_count, avg_syllables, cadence,
                 beat_feel, rhyme_scheme "AABA", rhyme_tag,
                 lines[{ text, syllables, end_word, rhyme_letter }] },
    music: { bpm_min, bpm_max, key, scale, key_mood, raga_hint,
             textures[], instruments[] },
    scenes[3], engine: "ai"|"rules", engine_note
  },
  pack: { style, era, palette[5]{name,hex}, typography{display,body,vibe},
          camera_cue, storyboard[3]{beat,label,time_range,lyric,visual,
          prompt,camera,transition}, hashtags[], captions[], negative_prompt }
}`;

const STEPS: { title: string; body: string }[] = [
  {
    title: "1 · Language detection",
    body: "If more than 30% of letters are Devanagari (U+0900–U+097F) the verse is Hindi. Otherwise, if more than 12% of tokens are common Romanised Hindi function words (hai, mein, tera, dil, yaad…), it is Hinglish; else English.",
  },
  {
    title: "2 · Normalisation & tokens",
    body: "Text is Unicode-NFC normalised, lower-cased and the nukta (़) is removed so ख़्वाब and ख्वाब match the same lexicon entry. Tokens are Devanagari runs or Latin words.",
  },
  {
    title: "3 · Lexicon mood scoring",
    body: "Six moods (Melancholic, Nostalgic, Romantic, Hopeful, Bittersweet, Yearning) each own a tri-lingual word list (English + Hinglish + Devanagari). score(mood) = number of matching tokens + phrase hits (e.g. “phir bhi”). Bittersweet gets a bonus of 0.8 × min(positive, negative) when joy and sorrow co-exist. confidence = min(0.97, 0.22 + 0.62·score/total + 0.03·min(score,5)).",
  },
  {
    title: "4 · Syllables & cadence",
    body: "English syllables = vowel groups minus a silent final ‘e’. Devanagari syllables ≈ aksharas = independent vowels + consonants not followed by a virama (्). The standard deviation of per-line counts gives cadence (σ<1.5 metered, <3.5 flowing, else free-form); the average gives beat feel.",
  },
  {
    title: "5 · Rhyme scheme",
    body: "The rhyme key of each line's last word is its final vowel-group + coda (English) or last two code points (Devanagari, which also catches the ghazal radif). Lines sharing a key get the same letter → AABB, ABAB, AABA (Ruba'i/Ghazal), AAAA, ABCB…",
  },
  {
    title: "6 · Music direction",
    body: "The primary mood maps to a BPM band, key family and texture set (e.g. Melancholic → 64–80 BPM, minor, felt piano). Dense lines (>13 syllables) push BPM +6, sparse lines (<7) −4. The key is picked deterministically from the family by a hash of the text; Hindi/Hinglish verses add a raga hint.",
  },
  {
    title: "7 · Prompt pack",
    body: "Each painting style holds descriptors, lighting, camera, transition, typography and 3 base swatches; the mood adds 2 accent swatches → 5-colour palette. Three scenes (Hook/Build/Climax) are combined with the style text into image prompts, so ‘Regenerate Style’ swaps the era instantly without touching the verse or analysis.",
  },
  {
    title: "8 · Optional AI refinement",
    body: "When the Emergent AI key is available, an LLM re-reads the verse with the rule results and returns strict JSON (moods, imagery, summary, scenes, captions). It is validated against the allowed mood labels; any error or timeout silently keeps the rule-based result, so the app never depends on the AI.",
  },
];

export default function HowItWorksModal({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[88vh] overflow-y-auto border-line bg-popover sm:max-w-2xl" data-testid="how-it-works-modal">
        <div
          className="-mx-6 -mt-6 mb-2 h-28 bg-cover bg-center sm:rounded-t-xl"
          style={{
            backgroundImage: `linear-gradient(to top, #161B24 5%, rgba(22,27,36,0.4)), url(${GALLERY_IMAGE})`,
          }}
        />
        <DialogHeader>
          <DialogTitle className="font-heading text-2xl tracking-tight">How the analysis works</DialogTitle>
          <DialogDescription>
            A transparent, rule-based NLP pipeline with an optional AI layer — every number in the studio can be
            traced back to these steps.
          </DialogDescription>
        </DialogHeader>
        <Tabs defaultValue="pipeline">
          <TabsList data-testid="how-it-works-tabs">
            <TabsTrigger value="pipeline" data-testid="how-tab-pipeline">Pipeline</TabsTrigger>
            <TabsTrigger value="schema" data-testid="how-tab-schema">Data schema</TabsTrigger>
            <TabsTrigger value="api" data-testid="how-tab-api">REST API</TabsTrigger>
          </TabsList>
          <TabsContent value="pipeline" className="mt-3 space-y-3">
            {STEPS.map((s) => (
              <div key={s.title} className="rounded-lg border border-line bg-panel-2/60 p-3">
                <p className="font-mono text-xs uppercase tracking-[0.14em] text-gold">{s.title}</p>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{s.body}</p>
              </div>
            ))}
          </TabsContent>
          <TabsContent value="schema" className="mt-3">
            <pre className="overflow-x-auto rounded-lg border border-line bg-canvas p-4 font-mono text-xs leading-relaxed text-parchment/90">
              {SCHEMA}
            </pre>
          </TabsContent>
          <TabsContent value="api" className="mt-3">
            <ul className="space-y-1.5 font-mono text-xs text-muted-foreground">
              {[
                "GET    /api/meta                    styles, moods, AI availability",
                "GET    /api/verses?q=&mood=&language=  library (search + filters)",
                "POST   /api/verses                  create + analyse + prompt pack",
                "GET    /api/verses/{id}             one verse",
                "PATCH  /api/verses/{id}             title / mood notes",
                "POST   /api/verses/{id}/analyze     re-analyse edited text",
                "POST   /api/verses/{id}/style       regenerate style (keeps verse)",
                "POST   /api/verses/{id}/images      AI painting preview for a beat",
                "GET    /api/verses/{id}/export?format=md|json   reel brief",
                "DELETE /api/verses/{id}             remove from library",
              ].map((r) => (
                <li key={r} className="whitespace-pre rounded border border-line/60 bg-canvas px-2 py-1">{r}</li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-muted-foreground">
              Every route is validated with Pydantic and scoped to the signed-in user (Clerk session token).
            </p>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
