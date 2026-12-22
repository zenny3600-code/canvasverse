"""CanvasVerse rule-based engine: language detection, lexicon mood scoring, syllable/rhyme
analysis, music direction and the style-driven prompt pack. Fully offline and deterministic,
so the app works with no AI key; lib/ai.py only refines its output."""

import hashlib
import re
import statistics
import unicodedata

# ---------------------------------------------------------------- lexicons

MOODS: dict[str, dict] = {
    "Melancholic": {
        "polarity": "negative",
        "words": """sad sorrow tears tear cry crying alone lonely broken pain grief grey gray cold empty lost dark
            darkness ache hollow mourn wound bleed silence goodbye weep shadows
            dard gham gam aansu ansoo aansoo tanha tanhai akela toota tuta udaas udas zakhm rona roye judaai
            bewafa khamosh khamoshi andhera veeran bikhra dhuan dhuwan thak
            दर्द ग़म गम आँसू आंसू तन्हा तन्हाई अकेला टूटा टुकड़े उदास ज़ख़्म ज़ख्म रोना रोए जुदाई बेवफ़ा ख़ामोश
            ख़ामोशी अँधेरा अंधेरा वीरान बिखरा थक थके छुप आबरू बे-आबरू धुआँ""",
    },
    "Nostalgic": {
        "polarity": "mixed",
        "words": """remember memory memories yesterday once old childhood used past faded letters home summer
            years ago photograph pictures retold again
            yaad yaadein purani bachpan guzra beete kal pehle kabhi ghar gali mohalla khat
            याद यादें पुरानी बचपन गुज़रा बीते कल पहले कभी घर गली ख़त करते""",
    },
    "Romantic": {
        "polarity": "positive",
        "words": """love heart kiss beloved darling eyes embrace forever together sweet rose tender desire warm
            hold dance danced lips laugh splendour
            ishq pyaar pyar mohabbat dil sanam jaan aankhon aankhen chand chaand humsafar dhadkan
            इश्क़ इश्क प्यार मोहब्बत दिल सनम जान आँखों आंखों चाँद चांद धड़कन हमसफ़र""",
    },
    "Hopeful": {
        "polarity": "positive",
        "words": """hope light rise dawn morning sun sunrise tomorrow bloom new begin shine dream wings fly free
            smile smiling gold golden bright star
            umeed ummeed roshni subah savera sapne sapna khushi muskaan muskurana naya udaan suraj
            उम्मीद रोशनी सुबह सवेरा सपने सपना ख़ुशी खुशी मुस्कान नया उड़ान सूरज""",
    },
    "Bittersweet": {
        "polarity": "mixed",
        "words": """but yet still though although almost anyway over
            lekin magar shayad
            लेकिन मगर शायद""",
        "phrases": ["phir bhi", "fir bhi", "फिर भी", "all over"],
    },
    "Yearning": {
        "polarity": "negative",
        "words": """longing yearn wish would wait waiting far distance miss missing aloft steadfast stedfast
            eternal someday call sleepless
            intezaar intezar khwahish khwahishen armaan arman tadap door doori milna raah talash khwab
            इंतज़ार ख़्वाहिश ख्वाहिश ख़्वाहिशें अरमान तड़प दूर दूरी मिलना राह तलाश ख़्वाब ख्वाब""",
    },
}

IMAGERY: dict[str, str] = {}
for label, forms in {
    "moon": "moon chand chaand चाँद चांद", "stars": "star stars sitara sitare तारा तारे सितारे",
    "rain": "rain rainy baarish barish barsaat बारिश बरसात", "night": "night nights raat shaam sham रात शाम",
    "sea": "sea ocean samandar समंदर", "river": "river nadi dariya नदी दरिया", "fire": "fire flame aag आग",
    "smoke": "smoke dhuan dhuwan धुआँ", "sand": "sand ret रेत", "rose": "rose roses gulab गुलाब",
    "eyes": "eyes lids aankhen aankhon आँखें आँखों आंखों", "sky": "sky heaven aasmaan आसमान",
    "clouds": "cloud clouds baadal badal बादल बादलों", "wind": "wind breeze hawa हवा",
    "rooftop": "roof rooftop chhat छत", "city lights": "city shehar शहर", "old lane": "street lane gali kooche कूचे गली",
    "window": "window khidki खिड़की", "candle": "candle shama शमा", "letters": "letter letters khat ख़त",
    "mirror": "mirror aaina आईना", "garden": "garden bagh बाग़", "flowers": "flower flowers phool फूल",
    "sun": "sun suraj सूरज", "dawn": "dawn morning subah सुबह", "jacket": "jacket coat",
    "photographs": "pictures photograph photo photos", "dreams": "dream dreams khwab sapne ख़्वाब सपने",
    "heart": "heart dil दिल", "tears": "tears aansu आँसू आंसू", "hermit": "eremite hermit",
    "procession": "baraat बारात", "shattered pieces": "pieces tukde टुकड़े", "dance": "dance danced",
}.items():
    for form in forms.split():
        IMAGERY[form] = label

STOPWORDS = set("""a an the and or of to in on at is are was were be i you he she it we they my your me our
    with for from that this as by not so if then than when what who all like can just its it's i'm""".split())

HINGLISH_MARKERS = set("""hai hain mein main tera teri tum tumhe mera meri kya nahi nahin ko se ka ki ke hum
    ho tha thi kyun kyu dil yaad ishq pyaar jo bhi ab aur woh wo koi kisi raha rahi""".split())

# ---------------------------------------------------------------- music & art tables

MUSIC: dict[str, dict] = {
    "Melancholic": dict(bpm=(64, 80), keys=[("D", "minor"), ("A", "minor"), ("F#", "minor")],
                        key_mood="Minor — introspective, heavy-hearted", raga="Raag Darbari / Bhairavi colour",
                        textures=["felt piano", "soft rain foley", "breathy close-mic vocal"],
                        instruments=["sarangi", "cello", "felt piano"]),
    "Nostalgic": dict(bpm=(74, 90), keys=[("E", "minor"), ("C", "major"), ("G", "major")],
                      key_mood="Major-minor blend — warm, sepia-toned", raga="Raag Pilu / Khamaj",
                      textures=["vinyl crackle", "lo-fi tape wobble", "hummed harmonies"],
                      instruments=["nylon guitar", "Rhodes keys", "harmonium"]),
    "Romantic": dict(bpm=(78, 96), keys=[("A", "major"), ("D", "major"), ("F", "major")],
                     key_mood="Major — tender, glowing", raga="Raag Yaman",
                     textures=["airy falsetto", "string swells", "brushed drums"],
                     instruments=["acoustic guitar", "violin", "santoor"]),
    "Hopeful": dict(bpm=(98, 118), keys=[("G", "major"), ("C", "major"), ("E", "major")],
                    key_mood="Major (lydian lift) — rising, open", raga="Raag Bilawal",
                    textures=["claps & shakers", "bright pluck synths", "stacked group vocals"],
                    instruments=["ukulele", "piano", "bansuri"]),
    "Bittersweet": dict(bpm=(86, 104), keys=[("B", "minor"), ("E", "minor"), ("C#", "minor")],
                        key_mood="Relative minor with major chorus lifts — smiling through it", raga="Raag Kafi",
                        textures=["bedroom-pop synths", "chorused guitar", "doubled vocal"],
                        instruments=["clean electric guitar", "analog synth pad", "tabla loop"]),
    "Yearning": dict(bpm=(68, 84), keys=[("C", "minor"), ("G", "minor"), ("F", "minor")],
                     key_mood="Minor (dorian colour) — reaching, suspended", raga="Raag Marwa / Puriya Dhanashri",
                     textures=["reverb-drenched vocal", "tanpura drone", "slow-swell strings"],
                     instruments=["tanpura", "viola", "ambient guitar"]),
}

STYLES: dict[str, dict] = {
    "Oil Painting": dict(
        era="Baroque–Romantic, 17th–19th c.",
        description="Rich layered oils, glazed highlights and visible brush texture.",
        descriptors="rich layered oil on canvas, visible brush texture, glazed highlights, museum varnish sheen",
        lighting="warm directional window light",
        palette=[("Umber Ground", "#3B2A1E"), ("Gilded Ochre", "#C9963B"), ("Linen White", "#EFE4CF")],
        camera="Slow Ken Burns push-in (100% → 112% over each beat)",
        transition="Soft cross-dissolve with canvas grain",
        typography=("Playfair Display", "DM Sans", "Gallery-label serif with quiet sans captions")),
    "Impasto Nocturne": dict(
        era="Post-Impressionist, late 19th c.",
        description="Thick palette-knife strokes and swirling lamplit night skies.",
        descriptors="thick impasto palette-knife strokes, swirling night sky, sculpted paint ridges catching lamplight, post-impressionist nocturne",
        lighting="gas-lamp glow against deep cobalt night",
        palette=[("Nocturne Cobalt", "#1B2A4A"), ("Lamplight Amber", "#E2A43B"), ("Starlit Cream", "#F3E6C4")],
        camera="Slow parallax drift with a 2° rotation",
        transition="Brushstroke wipe",
        typography=("High-contrast didone serif", "Space Grotesk", "Hand-lettered night serif over crisp grotesk")),
    "Vintage Watercolor": dict(
        era="Victorian sketchbook, 1880s–1920s",
        description="Loose wet-on-wet washes, bleeding pigment and paper grain.",
        descriptors="loose wet-on-wet watercolor washes, bleeding pigment edges, cold-press paper texture, faint pencil underdrawing",
        lighting="diffused overcast daylight",
        palette=[("Sepia Wash", "#A47E5B"), ("Sage Mist", "#A9B8A0"), ("Paper Cream", "#F4EBDD")],
        camera="Gentle vertical pan (top → bottom) with paper-grain overlay",
        transition="Ink-bleed dissolve",
        typography=("Lora Italic", "Manrope", "Diary-script serif with airy sans notes")),
    "Romantic Chiaroscuro": dict(
        era="Caravaggio–Rembrandt, Baroque",
        description="Single-candle drama, velvet shadows and luminous skin tones.",
        descriptors="dramatic chiaroscuro, deep tenebrism, velvet shadows, luminous skin tones, baroque oil masterpiece",
        lighting="single candle key light with 90% shadow",
        palette=[("Tenebrist Black", "#0F0C0A"), ("Candle Gold", "#D9A441"), ("Oxblood Velvet", "#5A1A1F")],
        camera="Slow dolly-in from darkness, light bloom on the climax",
        transition="Fade through black with candle flicker",
        typography=("Playfair Display Black", "IBM Plex Sans", "Dramatic engraved serif with restrained sans")),
    "Mughal Miniature": dict(
        era="Mughal atelier, 16th–18th c.",
        description="Jewel-tone pigments, gold-leaf borders and flat ornamental perspective.",
        descriptors="intricate Mughal miniature painting, flat perspective, gold-leaf borders, jewel-tone pigments, fine single-hair brush detail, ornamental floral margins",
        lighting="even jewel-box light with gold-leaf shimmer",
        palette=[("Lapis Lazuli", "#26408B"), ("Gold Leaf", "#CFA244"), ("Ivory Wasli", "#F2E8D5")],
        camera="Static frame with micro-zooms onto ornament details",
        transition="Ornamental border slide",
        typography=("Playfair Display", "Poppins", "Ornate Persianate serif with soft geometric sans")),
}

MOOD_ACCENTS: dict[str, list[tuple[str, str]]] = {
    "Melancholic": [("Rain Slate", "#4A5A6A"), ("Bruised Lilac", "#6E5A7E")],
    "Nostalgic": [("Polaroid Amber", "#D49A5A"), ("Dusty Teal", "#5E8C8A")],
    "Romantic": [("Rose Madder", "#B5485D"), ("Blush Petal", "#E7B7B0")],
    "Hopeful": [("Dawn Apricot", "#F2B880"), ("Meadow Sage", "#8DB48E")],
    "Bittersweet": [("Wilted Coral", "#D9776A"), ("Twilight Plum", "#4B3A5E")],
    "Yearning": [("Distant Horizon", "#6C8EAD"), ("Moonlit Pewter", "#9AA3AE")],
}

MOOD_STYLE = {"Melancholic": "Impasto Nocturne", "Nostalgic": "Vintage Watercolor", "Romantic": "Romantic Chiaroscuro",
              "Hopeful": "Oil Painting", "Bittersweet": "Oil Painting", "Yearning": "Romantic Chiaroscuro"}

MOOD_WORDS = {
    "Melancholic": ("hushed, rain-soaked", "drifting slowly through muted shadows", "the light finally breaks into quiet grief"),
    "Nostalgic": ("sepia-warm, dust-in-sunbeam", "half-remembered rooms and faded keepsakes", "memory and present overlap like double exposure"),
    "Romantic": ("candle-warm, intimate", "two silhouettes leaning closer", "an embrace glowing against the dark"),
    "Hopeful": ("dawn-lit, airy", "a figure stepping out into widening light", "golden light floods the whole canvas"),
    "Bittersweet": ("golden-hour, wistful", "a smile caught mid-turn, slightly blurred", "joy and loss share the same frame"),
    "Yearning": ("moonlit, distant", "a lone figure reaching toward the horizon", "an endless sky between two worlds"),
}

MOOD_TAGS = {
    "Melancholic": ["#SadShayari", "#MelancholyMood", "#RainyPoetry"],
    "Nostalgic": ["#Nostalgia", "#OldSoul", "#Memories"],
    "Romantic": ["#RomanticPoetry", "#LoveVerses", "#IshqReels"],
    "Hopeful": ["#HopeCore", "#NewBeginnings", "#Uplift"],
    "Bittersweet": ["#Bittersweet", "#IndiePop", "#FeelItAll"],
    "Yearning": ["#Longing", "#Viraha", "#MissingYou"],
}
LANG_TAGS = {"Hindi": ["#HindiShayari", "#UrduPoetry", "#Shayari"],
             "Hinglish": ["#HinglishPoetry", "#ShayariReels", "#DesiPoetry"],
             "English": ["#PoetryReels", "#SpokenWord", "#WritersOfInstagram"]}
MOOD_CAPTION = {
    "Melancholic": "for the nights that feel heavier than they should",
    "Nostalgic": "a little postcard from a version of us that's gone",
    "Romantic": "written for someone who already knows",
    "Hopeful": "save this for the morning you need it",
    "Bittersweet": "smiling at it, and aching at it, at the same time",
    "Yearning": "to everyone waiting on a reply that never comes",
}

BEATS = [("hook", "Hook", "0–3s"), ("build", "Build", "3–10s"), ("climax", "Climax", "10–15s")]
NEGATIVE_PROMPT = "text, watermark, logo, modern clothing, photorealistic 3D render, oversaturated neon, extra limbs, blurry faces"

# ---------------------------------------------------------------- text helpers

DEVA = re.compile(r"[\u0900-\u097F]")
TOKEN = re.compile(r"[\u0900-\u097F]+(?:-[\u0900-\u097F]+)*|[A-Za-z']+")


def normalize(text: str) -> str:
    # NFC, then drop the nukta so ख़ and ख match the same lexicon entry.
    return unicodedata.normalize("NFC", text).replace("\u093C", "").lower()


def _norm_set(words: str) -> set[str]:
    return {normalize(w) for w in words.split()}


_MOOD_SETS = {m: _norm_set(d["words"]) for m, d in MOODS.items()}
_IMAGERY = {normalize(k): v for k, v in IMAGERY.items()}


def split_lines(text: str) -> list[str]:
    return [ln.strip() for ln in text.replace("\r", "").split("\n") if ln.strip()]


def tokens(text: str) -> list[str]:
    return [normalize(t).strip("'") for t in TOKEN.findall(text) if t.strip("'")]


def detect_language(text: str) -> str:
    deva = len(DEVA.findall(text))
    letters = sum(1 for c in text if c.isalpha())
    if letters and deva / letters > 0.3:
        return "Hindi"
    toks = tokens(text)
    if toks and sum(1 for t in toks if t in HINGLISH_MARKERS) / len(toks) > 0.12:
        return "Hinglish"
    return "English"


def syllables(word: str) -> int:
    if DEVA.search(word):
        count = 0
        for i, ch in enumerate(word):
            code = ord(ch)
            if 0x0905 <= code <= 0x0914:  # independent vowel
                count += 1
            elif 0x0915 <= code <= 0x0939 or 0x0958 <= code <= 0x095F:  # consonant
                nxt = word[i + 1] if i + 1 < len(word) else ""
                if nxt != "\u094D":  # not a half-letter (virama)
                    count += 1
        return max(count, 1)
    w = word.lower()
    groups = re.findall(r"[aeiouy]+", w)
    n = len(groups)
    if w.endswith("e") and not w.endswith("le") and n > 1:
        n -= 1
    return max(n, 1)


# Independent vowels → their matra form, so आई and लाई share the same ending.
_VOWEL_TO_MATRA = str.maketrans({"आ": "ा", "इ": "ि", "ई": "ी", "उ": "ु", "ऊ": "ू", "ए": "े", "ऐ": "ै", "ओ": "ो", "औ": "ौ"})


def rhyme_key(word: str) -> str:
    w = normalize(word)
    if DEVA.search(w):
        w = w.translate(_VOWEL_TO_MATRA)
        return w[-2:] if len(w) >= 2 else w
    m = re.search(r"[aeiouy]+[^aeiouy]*$", w)
    key = m.group(0) if m else w[-2:]
    if len(key) == 1 and len(w) >= 2:
        key = w[-2:]
    return key


SCHEME_NAMES = {
    "AABB": "Couplet (AABB)", "ABAB": "Alternate (ABAB)", "AAAA": "Monorhyme (AAAA)",
    "AABA": "Ruba'i / Ghazal-style (AABA)", "ABCB": "Ballad (ABCB)", "ABBA": "Enclosed (ABBA)",
    "ABAC": "Partial alternate (ABAC)", "AA": "Couplet (AA)", "AAA": "Monorhyme (AAA)", "AAB": "Tercet (AAB)",
}


def rhyme_scheme(lines: list[str]) -> tuple[list[str], list[str], str]:
    letters, ends, seen = [], [], {}
    for ln in lines:
        toks = TOKEN.findall(ln)
        end = toks[-1] if toks else ln.split()[-1] if ln.split() else ""
        ends.append(end)
        key = rhyme_key(end) if end else f"_{len(seen)}"
        if key not in seen:
            seen[key] = chr(ord("A") + min(len(seen), 25))
        letters.append(seen[key])
    pattern = "".join(letters)
    head = pattern[:4]
    if len(set(letters)) == len(letters):
        tag = "Free verse"
    elif head in SCHEME_NAMES:
        tag = SCHEME_NAMES[head]
    else:
        tag = f"Mixed ({head})"
    return letters, ends, tag


def _pick(seq, text: str):
    h = int(hashlib.md5(text.encode()).hexdigest(), 16)
    return seq[h % len(seq)]


# ---------------------------------------------------------------- analysis

def score_moods(text: str) -> list[dict]:
    toks = tokens(text)
    norm = normalize(text)
    scores: dict[str, float] = {}
    hits: dict[str, list[str]] = {}
    for mood, words in _MOOD_SETS.items():
        found = [t for t in toks if t in words]
        found += [p for p in MOODS[mood].get("phrases", []) if normalize(p) in norm]
        scores[mood] = float(len(found))
        hits[mood] = list(dict.fromkeys(found))[:6]
    # Bittersweet also rises when positive and negative signals coexist.
    pos = scores["Romantic"] + scores["Hopeful"]
    neg = scores["Melancholic"] + scores["Yearning"]
    scores["Bittersweet"] += 0.8 * min(pos, neg)
    total = sum(scores.values())
    out = []
    for mood, s in scores.items():
        if total == 0:
            conf = {"Nostalgic": 0.42, "Yearning": 0.34}.get(mood, 0.2)
        else:
            conf = min(0.97, 0.22 + 0.62 * s / total + 0.03 * min(s, 5))
        out.append({"label": mood, "confidence": round(conf, 2), "polarity": MOODS[mood]["polarity"],
                    "hits": hits[mood]})
    out.sort(key=lambda m: m["confidence"], reverse=True)
    return out


def extract_imagery(text: str) -> list[str]:
    toks = tokens(text)
    found = list(dict.fromkeys(_IMAGERY[t] for t in toks if t in _IMAGERY))
    if len(found) < 3:
        extra = [t for t in toks if not DEVA.search(t) and t not in STOPWORDS and t not in HINGLISH_MARKERS
                 and len(t) > 4 and t not in found]
        found += list(dict.fromkeys(extra))[: 3 - len(found)]
    if len(found) < 3:
        found += [x for x in ["night", "window", "candle"] if x not in found][: 3 - len(found)]
    return found[:8]


def density(avg_syl: float, language: str) -> float:
    # Devanagari akshara counts run ~4 higher per line than English syllables for the same pace.
    return avg_syl - 4 if language == "Hindi" else avg_syl


def music_for(mood: str, avg_syl: float, text: str, language: str) -> dict:
    m = MUSIC[mood]
    avg_syl = density(avg_syl, language)
    lo, hi = m["bpm"]
    if avg_syl > 13:
        lo, hi = lo + 6, hi + 6
    elif avg_syl < 7:
        lo, hi = lo - 4, hi - 4
    key, scale = _pick(m["keys"], text)
    instruments = list(m["instruments"])
    if language == "English":
        instruments = [i.replace("sarangi", "solo viola").replace("santoor", "harp").replace("harmonium", "pump organ")
                       .replace("bansuri", "flute").replace("tanpura", "drone pad").replace("tabla loop", "lo-fi drum loop")
                       for i in instruments]
    return {"bpm_min": lo, "bpm_max": hi, "key": f"{key} {scale}", "scale": scale, "key_mood": m["key_mood"],
            "raga_hint": m["raga"] if language != "English" else None, "textures": list(m["textures"]),
            "instruments": instruments}


def rule_scenes(mood: str, imagery: list[str]) -> list[str]:
    atmos, motion, climax = MOOD_WORDS[mood]
    a, b, c = (imagery + ["night", "window", "candle"])[:3]
    return [
        f"Extreme close-up on {a}, {atmos} atmosphere, a lone figure barely visible at the edge of frame",
        f"Mid shot among {b} and {c}: {motion}",
        f"Wide cinematic tableau where {a} and {b} converge — {climax}",
    ]


def analyze_rules(text: str, language: str = "auto") -> dict:
    lines = split_lines(text)
    lang = detect_language(text) if language == "auto" else language
    moods = score_moods(text)
    primary, secondary = moods[0], moods[1]
    imagery = extract_imagery(text)
    syl = [sum(syllables(w) for w in TOKEN.findall(ln)) or 1 for ln in lines]
    avg = round(sum(syl) / len(syl), 1) if syl else 0.0
    std = statistics.pstdev(syl) if len(syl) > 1 else 0.0
    cadence = ("Metered & even" if std < 1.5 else "Flowing with gentle swing" if std < 3.5
               else "Free-form, conversational")
    dens = density(avg, lang)
    beat_feel = ("Spacious, breath-led phrasing" if dens < 8 else "Lyrical mid-tempo phrasing" if dens <= 13
                 else "Dense, rap-adjacent phrasing")
    letters, ends, tag = rhyme_scheme(lines)
    polarity = ("mixed" if primary["polarity"] == "mixed" or primary["polarity"] != secondary["polarity"]
                else primary["polarity"])
    has_signal = any(m["hits"] for m in moods)
    return {
        "language": lang,
        "primary": primary,
        "secondary": secondary,
        "moods": moods[:4],
        "polarity": polarity,
        "imagery": imagery,
        "summary": (f"A {primary['label'].lower()} {lang} verse with {secondary['label'].lower()} undertones; "
                    f"imagery of {', '.join(imagery[:3])} drives the visual story."),
        "structure": {
            "line_count": len(lines),
            "word_count": len(TOKEN.findall(text)),
            "avg_syllables": avg,
            "cadence": cadence,
            "beat_feel": beat_feel,
            "rhyme_scheme": "".join(letters),
            "rhyme_tag": tag,
            "lines": [{"text": ln, "syllables": s, "end_word": e, "rhyme_letter": lt}
                      for ln, s, e, lt in zip(lines, syl, ends, letters)],
        },
        "music": music_for(primary["label"], avg, text, lang),
        "scenes": rule_scenes(primary["label"], imagery),
        "ai_captions": [],
        "ai_hashtags": [],
        "engine": "rules",
        "engine_note": ("Rule-based lexicon engine" if has_signal
                        else "Rule-based engine — few lexicon matches, low-confidence defaults used"),
    }


def remusic(analysis: dict, text: str) -> dict:
    """Recompute music + fallback scenes after the primary mood changes (used by the AI merge)."""
    mood = analysis["primary"]["label"]
    analysis["music"] = music_for(mood, analysis["structure"]["avg_syllables"], text, analysis["language"])
    return analysis


# ---------------------------------------------------------------- prompt pack

def resolve_style(style: str, analysis: dict) -> str:
    if style in STYLES:
        return style
    mood = analysis["primary"]["label"]
    if mood == "Yearning" and analysis["language"] != "English":
        return "Mughal Miniature"
    return MOOD_STYLE.get(mood, "Oil Painting")


def _beat_lyrics(lines: list[str]) -> list[str]:
    if not lines:
        return ["", "", ""]
    if len(lines) == 1:
        return [lines[0]] * 3
    if len(lines) == 2:
        return [lines[0], lines[0], lines[1]]
    return [lines[0], " / ".join(lines[1:-1]), lines[-1]]


def build_pack(analysis: dict, style: str, text: str) -> dict:
    s = STYLES[style]
    mood = analysis["primary"]["label"]
    accents = MOOD_ACCENTS[mood]
    sp = s["palette"]
    palette = [sp[0], accents[0], sp[1], accents[1], sp[2]]
    palette_desc = ", ".join(f"{n.lower()} {h}" for n, h in palette)
    lyrics = _beat_lyrics([ln["text"] for ln in analysis["structure"]["lines"]] or split_lines(text))
    scenes = (analysis.get("scenes") or rule_scenes(mood, analysis["imagery"]))[:3]
    while len(scenes) < 3:
        scenes.append(rule_scenes(mood, analysis["imagery"])[len(scenes)])
    storyboard = []
    for (beat, label, rng), lyric, scene in zip(BEATS, lyrics, scenes):
        prompt = (f"{scene}. Painted as {s['descriptors']}. Lighting: {s['lighting']}. "
                  f"Palette: {palette_desc}. Emotional tone: {mood.lower()} with "
                  f"{analysis['secondary']['label'].lower()} undertones. Vertical 9:16 reel frame, "
                  f"no text, no watermark.")
        storyboard.append({"beat": beat, "label": label, "time_range": rng, "lyric": lyric, "visual": scene,
                           "prompt": prompt, "camera": s["camera"], "transition": s["transition"]})
    style_tag = "#" + style.replace(" ", "") + "Art"
    hashtags = ["#CanvasVerse", "#ReelPoetry", *MOOD_TAGS[mood], *LANG_TAGS[analysis["language"]], style_tag]
    for t in analysis.get("ai_hashtags", []):
        t = "#" + re.sub(r"[^\w]", "", t.lstrip("#"))
        if len(t) > 2 and t not in hashtags:
            hashtags.append(t)
    first = lyrics[0]
    captions = analysis.get("ai_captions") or [
        f"“{first}” — {MOOD_CAPTION[mood]}.",
        f"Painted this feeling in {style.lower()} tones. Which line stays with you?",
        f"{analysis['music']['bpm_min']} BPM, {analysis['music']['key']}, and one verse I couldn't keep to myself.",
    ]
    display, body, vibe = s["typography"]
    return {
        "style": style, "era": s["era"],
        "palette": [{"name": n, "hex": h} for n, h in palette],
        "typography": {"display": display, "body": body, "vibe": vibe},
        "camera_cue": s["camera"],
        "storyboard": storyboard,
        "hashtags": hashtags[:14],
        "captions": captions[:3],
        "negative_prompt": NEGATIVE_PROMPT,
    }


# ---------------------------------------------------------------- export

def to_markdown(v: dict) -> str:
    a, p = v["analysis"], v["pack"]
    st, mu = a["structure"], a["music"]
    out = [f"# Reel Brief — {v['title']}", "", f"*Language:* {v['language']}  ·  *Style:* {p['style']} ({p['era']})  ·  "
           f"*Engine:* {a['engine']}", "", "## Verse", "", *[f"> {ln['text']}" for ln in st["lines"]], ""]
    if v.get("notes"):
        out += ["## Mood notes", "", v["notes"], ""]
    out += ["## Mood analysis", "", f"- **Primary:** {a['primary']['label']} ({round(a['primary']['confidence'] * 100)}%)",
            f"- **Secondary:** {a['secondary']['label']} ({round(a['secondary']['confidence'] * 100)}%)",
            f"- **Polarity:** {a['polarity']}", f"- **Imagery:** {', '.join(a['imagery'])}", f"- {a['summary']}", "",
            "## Structure", "", f"- Lines: {st['line_count']} · Words: {st['word_count']} · Avg syllables/line: {st['avg_syllables']}",
            f"- Rhyme scheme: `{st['rhyme_scheme']}` — {st['rhyme_tag']}", f"- Cadence: {st['cadence']} · {st['beat_feel']}", "",
            "## Music direction", "", f"- **BPM:** {mu['bpm_min']}–{mu['bpm_max']}", f"- **Key:** {mu['key']} — {mu['key_mood']}"]
    if mu.get("raga_hint"):
        out.append(f"- **Raga hint:** {mu['raga_hint']}")
    out += [f"- **Textures:** {', '.join(mu['textures'])}", f"- **Instruments:** {', '.join(mu['instruments'])}", "",
            "## Palette", "", *[f"- {sw['name']} `{sw['hex']}`" for sw in p["palette"]], "",
            f"**Typography:** {p['typography']['display']} + {p['typography']['body']} — {p['typography']['vibe']}  ",
            f"**Camera:** {p['camera_cue']}", "", "## Storyboard", ""]
    for b in p["storyboard"]:
        out += [f"### {b['label']} ({b['time_range']})", "", f"*On-screen:* {b['lyric']}", "", f"*Visual:* {b['visual']}", "",
                f"*Camera:* {b['camera']} · *Transition:* {b['transition']}", "", "```", b["prompt"], "```", ""]
    out += [f"*Negative prompt:* {p['negative_prompt']}", "", "## Captions", "", *[f"- {c}" for c in p["captions"]], "",
            "## Hashtags", "", " ".join(p["hashtags"]), ""]
    return "\n".join(out)
