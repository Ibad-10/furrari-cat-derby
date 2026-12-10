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

const secrets: Record<string, string> = {};
async function getSecret(name: string): Promise<string> {
  if (secrets[name]) return secrets[name];
  const { data, error } = await supabase.rpc("get_app_secret", { secret_name: name });
  if (error || !data) throw new Error(`secret ${name} unavailable`);
  return (secrets[name] = data as string);
}

const FALLBACK_ROASTS = [
  "That cat's slower than the Northern line on a Monday morning!",
  "Last place is moving like it's queueing at Pret for a free coffee.",
  "Even a Boris bike with a flat tyre would overtake that cat!",
  "That cat's paused for a Windows update. Ninety-eight percent, folks!",
  "Our back-marker's racing like it just got the layoff email.",
  "Slower than the Central line in August, and twice as sweaty!",
  "That cat's still tapping in at Bank station. Wrong exit, mate!",
  "Last place has the pace of a Zone 6 rail replacement bus!",
  "That moggy's buffering harder than Wi-Fi on the Jubilee line.",
  "Back there it's like waiting for a Shoreditch startup to turn a profit!",
];

const SYSTEM_PROMPT =
  "You are a playful British horse-racing style commentator calling a cat race. " +
  "Reply with ONE line under 15 words, no quotes, no emojis. " +
  "Use London and tech jokes (Northern line, Pret, Boris bikes, Windows updates, layoffs, Zone 6, etc). " +
  "Gently roast the last-place cat by name if given. Cheeky, never offensive, no slurs, nothing about real people's looks.";

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, "Content-Type": "application/json" },
  });
}

async function mistralLine(context: Record<string, unknown>): Promise<string> {
  const key = await getSecret("mistral_api_key");
  const res = await fetch("https://api.mistral.ai/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "mistral-small-latest",
      max_tokens: 40,
      temperature: 1,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: `Race state: ${JSON.stringify(context)}. Give me the next commentary line.` },
      ],
    }),
  });
  if (!res.ok) throw new Error(`mistral ${res.status}: ${await res.text()}`);
  const data = await res.json();
  const text = String(data?.choices?.[0]?.message?.content ?? "").trim().replace(/^["']|["']$/g, "");
  if (!text) throw new Error("mistral empty");
  return text;
}

async function tts(text: string): Promise<ArrayBuffer> {
  const key = await getSecret("elevenlabs_api_key");
  const res = await fetch(
    "https://api.elevenlabs.io/v1/text-to-speech/JBFqnCBsd6RMkjVDRZzb?output_format=mp3_44100_64",
    {
      method: "POST",
      headers: { "xi-api-key": key, "Content-Type": "application/json", Accept: "audio/mpeg" },
      body: JSON.stringify({ text, model_id: "eleven_flash_v2_5" }),
    },
  );
  if (!res.ok) throw new Error(`elevenlabs ${res.status}: ${await res.text()}`);
  return await res.arrayBuffer();
}

function toBase64(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(bin);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "POST only" }, 405);

  let context: Record<string, unknown> = {};
  try {
    const body = await req.json();
    if (body?.context && typeof body.context === "object") context = body.context;
  } catch { /* empty body is fine */ }

  let text: string;
  try {
    text = await mistralLine(context);
  } catch (e) {
    console.error(e);
    text = FALLBACK_ROASTS[Math.floor(Math.random() * FALLBACK_ROASTS.length)];
  }

  const { error: insertError } = await supabase.from("roast_lines").insert({ text });
  if (insertError) console.error("roast_lines insert", insertError);

  let audio: ArrayBuffer;
  try {
    audio = await tts(text);
  } catch (e) {
    console.error(e);
    return json({ text });
  }

  if ((req.headers.get("accept") ?? "").includes("audio/mpeg")) {
    return new Response(audio, {
      headers: { ...CORS, "Content-Type": "audio/mpeg", "x-roast-text": encodeURIComponent(text) },
    });
  }
  return json({ text, audioBase64: toBase64(audio) });
});
