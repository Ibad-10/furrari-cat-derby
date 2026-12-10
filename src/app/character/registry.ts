import { isCatPersona, makeFallbackPersona } from "@/lib/persona";
import { SUPABASE_ANON_KEY, SUPABASE_URL, uploadCatPhoto } from "@/lib/supabase";

export type Photo = { file: File; preview: string; publicUrl: string | null };

export async function preparePhoto(file: File): Promise<Photo> {
  const src = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = src;
    await img.decode();
    const scale = Math.min(1, 800 / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("No image canvas");
    ctx.fillStyle = "#fff4d4";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    // Re-encoding strips camera metadata and keeps an offline card small enough to save.
    const blob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((b) => b ? resolve(b) : reject(new Error("Image encoding failed")), "image/jpeg", 0.82),
    );
    const preview = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error("Image read failed"));
      reader.readAsDataURL(blob);
    });
    return { file: new File([blob], "driver.jpg", { type: "image/jpeg" }), preview, publicUrl: null };
  } finally {
    URL.revokeObjectURL(src);
  }
}

export async function registerDriver(photo: Photo, previousName?: string) {
  let publicUrl = photo.publicUrl;
  if (!publicUrl) {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      publicUrl = await Promise.race([
        uploadCatPhoto(photo.file).catch(() => null),
        new Promise<null>((resolve) => { timer = setTimeout(resolve, 9000, null); }),
      ]);
    } finally {
      clearTimeout(timer);
    }
  }
  if (publicUrl) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch(`${SUPABASE_URL}/functions/v1/cat-persona`, {
        method: "POST",
        headers: {
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ imageUrl: publicUrl }),
        signal: controller.signal,
      });
      if (response.ok) {
        const persona: unknown = await response.json();
        if (isCatPersona(persona)) return { persona, publicUrl, local: false };
      }
    } catch {
      // Venue Wi-Fi is optional: a locally issued licence is still valid for the race.
    } finally {
      clearTimeout(timer);
    }
  }
  return { persona: makeFallbackPersona(previousName), publicUrl, local: true };
}
