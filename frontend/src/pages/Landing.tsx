import { Link } from "react-router-dom";
import { Show } from "@clerk/react";
import { ArrowRight, Music2, Palette, ScrollText } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { HERO_IMAGE, STYLE_REFERENCE } from "@/lib/studio";
import { cn } from "@/lib/utils";

const FEATURES = [
  { icon: ScrollText, title: "Mood & rhyme reading", body: "Primary and secondary moods with confidence, imagery, cadence and AABB / ABAB / ghazal-style schemes — in English, Hindi and Hinglish." },
  { icon: Music2, title: "Music direction", body: "A BPM band, key and scale mood, raga colour and texture hints tuned to the verse’s pulse." },
  { icon: Palette, title: "Painted reel storyboard", body: "Hook, Build and Climax frames with old-master prompts, a 5-swatch palette, camera cues, captions and hashtags." },
];

const BEATS = [
  { label: "Hook · 0–3s", style: "Impasto Nocturne", line: "दिल के टुकड़े समेटे बैठे हैं तन्हा रात में" },
  { label: "Build · 3–10s", style: "Vintage Watercolor", line: "Baarish ki boondon mein teri yaad aayi hai" },
  { label: "Climax · 10–15s", style: "Romantic Chiaroscuro", line: "Bright star, would I were stedfast as thou art" },
];

export default function Landing() {
  const cta = (
    <>
      <Show when="signed-in">
        <Link to="/studio" className={cn(buttonVariants({ size: "lg" }), "h-11 px-6")} data-testid="hero-open-studio-button">
          Open the studio <ArrowRight className="size-4" />
        </Link>
      </Show>
      <Show when="signed-out">
        <Link to="/sign-up" className={cn(buttonVariants({ size: "lg" }), "h-11 px-6")} data-testid="hero-get-started-button">
          Start writing — it’s free <ArrowRight className="size-4" />
        </Link>
        <Link to="/sign-in" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-11 px-6")} data-testid="hero-sign-in-button">
          I have an account
        </Link>
      </Show>
    </>
  );

  return (
    <div data-testid="landing-page">
      <section
        className="relative overflow-hidden border-b border-line bg-cover bg-center"
        style={{ backgroundImage: `linear-gradient(to right, rgba(13,17,23,0.94) 0%, rgba(13,17,23,0.84) 50%, rgba(13,17,23,0.66) 100%), url(${HERO_IMAGE})` }}
      >
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 md:px-8 md:py-24 lg:grid-cols-12">
          <div className="lg:col-span-6 animate-fade-up">
            <p className="overline text-gold">Lyric-to-Mood & Visual Reel Studio</p>
            <h1 className="mt-4 font-heading text-5xl leading-[1.05] tracking-tighter md:text-6xl">
              Turn a verse into a <em className="text-gold">painted</em> fifteen seconds.
            </h1>
            <p className="mt-5 max-w-lg text-base leading-relaxed text-parchment/75">
              Paste a shayari, poem or chorus. CanvasVerse reads its mood and cadence, suggests the tempo and key,
              and hands you an old-master storyboard — prompts, palette, captions and all.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">{cta}</div>
            <p className="mt-6 font-mono text-[11px] text-muted-foreground">English · हिन्दी · Hinglish — works offline with a rule-based engine, sharper with AI.</p>
          </div>
          <div className="relative lg:col-span-6">
            <div className="grid grid-cols-3 gap-3 lg:translate-y-6">
              {BEATS.map((b, i) => (
                <div
                  key={b.label}
                  className="overflow-hidden rounded-xl border border-line bg-panel shadow-2xl shadow-black/50 animate-fade-up"
                  style={{ animationDelay: `${0.15 * (i + 1)}s`, transform: `translateY(${i === 1 ? -24 : 0}px)` }}
                >
                  <div className="relative aspect-[9/16]">
                    <img src={STYLE_REFERENCE[b.style]} alt={b.style} className="h-full w-full object-cover" />
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 to-transparent p-2.5 pt-12">
                      <p className="font-mono text-[9px] uppercase tracking-widest text-gold">{b.label}</p>
                      <p className="mt-1 font-heading text-xs leading-snug text-parchment">{b.line}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 md:px-8">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <p className="overline">Inside the atelier</p>
            <h2 className="mt-3 font-heading text-3xl tracking-tight md:text-4xl">From ink to easel, in three readings.</h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-3 lg:col-span-8">
            {FEATURES.map((f) => (
              <div key={f.title} className="rounded-xl border border-line bg-panel p-5 transition-colors duration-200 hover:border-gold/40">
                <f.icon className="size-5 text-gold" />
                <h3 className="mt-3 font-heading text-lg">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
