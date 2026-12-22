import { toast } from "sonner";

export async function copyText(text: string, label = "Copied") {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(label);
  } catch {
    // Clipboard API is blocked in some iframes — fall back to a hidden textarea.
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    if (ok) toast.success(label);
    else toast.error("Copy failed — select the text manually");
  }
}

export function downloadFile(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Curated reference art per style, shown until a preview is generated.
export const STYLE_REFERENCE: Record<string, string> = {
  "Oil Painting":
    "https://images.unsplash.com/photo-1685391722227-df9eec0583ec?crop=entropy&cs=srgb&fm=jpg&q=70&w=700",
  "Impasto Nocturne":
    "https://images.unsplash.com/photo-1748200100018-e64a502ef236?crop=entropy&cs=srgb&fm=jpg&q=70&w=700",
  "Vintage Watercolor":
    "https://images.unsplash.com/photo-1683143726497-a097780bab5a?crop=entropy&cs=srgb&fm=jpg&q=70&w=700",
  "Romantic Chiaroscuro":
    "https://images.unsplash.com/photo-1775309678887-811b74496530?crop=entropy&cs=srgb&fm=jpg&q=70&w=700",
  "Mughal Miniature":
    "https://images.unsplash.com/photo-1554907984-15263bfd63bd?crop=entropy&cs=srgb&fm=jpg&q=70&w=700",
};

export const HERO_IMAGE =
  "https://images.unsplash.com/photo-1514195037031-83d60ed3b448?crop=entropy&cs=srgb&fm=jpg&q=75&w=1800";
export const GALLERY_IMAGE =
  "https://images.unsplash.com/photo-1554907984-15263bfd63bd?crop=entropy&cs=srgb&fm=jpg&q=70&w=1400";

export const MOOD_COLORS: Record<string, string> = {
  Melancholic: "#6C8EAD",
  Nostalgic: "#D49A5A",
  Romantic: "#B5485D",
  Hopeful: "#8DB48E",
  Bittersweet: "#D9776A",
  Yearning: "#9B7EC4",
};
