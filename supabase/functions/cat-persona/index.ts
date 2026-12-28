import { createClient } from "npm:@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, accept",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Expose-Headers": "x-roast-text",
};

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
);

let mistralKey: string | null = null;
async function getMistralKey(): Promise<string> {
  if (mistralKey) return mistralKey;
  const fromEnv = Deno.env.get("MISTRAL_API_KEY");
  if (fromEnv) return (mistralKey = fromEnv);
  const { data, error } = await supabase.rpc("get_app_secret", { secret_name: "mistral_api_key" });
  if (error || !data) throw new Error("mistral key unavailable");
  return (mistralKey = data as string);
}

const PROMPT = `You are a cheeky London pub-quiz host creating a racing persona for the animal in this photo.
Return ONLY a JSON object with exactly these keys:
{"name": string, "title": string, "catchphrase": string, "bio": string (ONE sentence), "emoji": string (one emoji),
 "stats": {"speed": int 1-10, "chaos": int 1-10, "drip": int 1-10, "zoomies": int 1-10}, "meme_rating": string (e.g. "9/10 certified unit")}
Make it funny and London-flavoured (Tube lines, Pret, Zone 2 flats, Boris bikes, tech bros, etc).
Example name/title: "Sir Whiskers", "Duke of Zone 2". Base stats loosely on how the cat looks.
If the image is NOT a cat, playfully roast that in the bio (e.g. "clearly a dog in a cat costume") but still fill in every field.
Never be offensive.`;

type Persona = {
  name: string; title: string; catchphrase: string; bio: string; emoji: string;
  stats: { speed: number; chaos: number; drip: number; zoomies: number };
  meme_rating: string;
};

const clamp = (n: unknown) => Math.min(10, Math.max(1, Math.round(Number(n) || 5)));

function normalize(p: Record<string, any>): Persona {
  const s = p?.stats ?? {};
  return {
    name: String(p?.name ?? "Mystery Moggy"),
    title: String(p?.title ?? "Baron of the Bakerloo"),
    catchphrase: String(p?.catchphrase ?? "Mind the gap, losers."),
    bio: String(p?.bio ?? "A cat of few words and many naps."),
    emoji: String(p?.emoji ?? "🐱"),
    stats: { speed: clamp(s.speed), chaos: clamp(s.chaos), drip: clamp(s.drip), zoomies: clamp(s.zoomies) },
    meme_rating: String(p?.meme_rating ?? "7/10"),
  };
}

async function callMistral(model: string, image: string): Promise<Persona> {
  const key = await getMistralKey();
  const res = await fetch("https://api.mistral.ai/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model,
      temperature: 0.9,
      max_tokens: 400,
      response_format: { type: "json_object" },
      messages: [{
        role: "user",
        content: [
          { type: "text", text: PROMPT },
          { type: "image_url", image_url: image },
        ],
      }],
    }),
  });
  if (!res.ok) throw new Error(`mistral ${model} ${res.status}: ${await res.text()}`);
  const data = await res.json();
  const raw = String(data?.choices?.[0]?.message?.content ?? "");
  const match = raw.match(/\{[\s\S]*\}/);
  return normalize(JSON.parse(match ? match[0] : raw));
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, "Content-Type": "application/json" },
  });
}

const CATS_BUCKET = `${Deno.env.get("SUPABASE_URL")}/storage/v1/object/public/cats/`;
const isCatPhotoUrl = (url: unknown): url is string =>
  typeof url === "string" && url.startsWith(CATS_BUCKET) && /^[\w.-]+$/.test(url.slice(CATS_BUCKET.length));

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "POST only" }, 405);

  let body: { imageUrl?: unknown } | null = null;
  try { body = await req.json(); } catch { /* handled below */ }

  const image = body?.imageUrl;
  if (!isCatPhotoUrl(image)) return json({ error: "imageUrl must be a photo in the cats bucket" }, 400);

  for (const model of ["mistral-small-latest", "pixtral-12b-2409"]) {
    try {
      return json(await callMistral(model, image));
    } catch (e) {
      console.error(e);
    }
  }
  return json({ error: "persona generation failed" }, 502);
});
