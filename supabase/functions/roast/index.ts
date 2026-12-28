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
  const fromEnv = Deno.env.get(name.toUpperCase());
  if (fromEnv) return (secrets[name] = fromEnv);
  const { data, error } = await supabase.rpc("get_app_secret", { secret_name: name });
  if (error || !data) throw new Error(`secret ${name} unavailable`);
  return (secrets[name] = data as string);
}

const FALLBACK_ROASTS = [
  "Grumpy's shaking so slowly, TfL just announced a planned closure. On his wrist.",
  "Why is our back-marker like the Northern line? Delayed, sweaty, and nobody's surprised.",
  "Whiskers has gone purr-fectly still. Even the King's Guard are telling him to loosen up.",
  "That overtake was so cheeky, the Met Police want a word. Well, a meow.",
  "Last place has real London energy: no idea where he's going, and he's not paying for it.",
  "Our leader's fresher than a Pret sandwich. Admittedly, that's a low bar by four o'clock.",
  "That cat's in last again. Southern Rail have offered him a job.",
  "Speedy's absolutely flying! Someone check Heathrow hasn't lost a passenger.",
  "Caught looking! Like a tourist on the Tube: wrong way, eyes everywhere, total panic.",
  "Our leader's so far ahead, he's paying the congestion charge. On the rest of the field.",
  "Mittens is shaking so fast, Big Ben's asking for timing tips. Tick-tock, darling.",
  "Last place is like a London flat: tiny, overpriced, and not going anywhere.",
  "And they're off! Faster than a Londoner fleeing eye contact on the Victoria line.",
  "Why's our back-marker so relaxed? He thinks he's got nine lives. He's using one now.",
  "Round over! The leader's fresh as a daisy. Last place is fresh as a Wetherspoons carpet.",
  "That cat's purring along nicely. Mind you, so does a Boris bike with no brakes.",
  "Overtake! Smoother than a City banker explaining his bonus, and just as hard to watch.",
  "Look at that shaking! Either a double espresso, or he's just seen the price of rent.",
  "Finish line! Our champion's the cat's whiskers. The rest are more the cat's hairball.",
  "Paws on the gas! Mind the gap, ladies and gentlemen. It's about forty metres now.",
];

const AUDIO_TAGS = ["[excited]", "[laughs]", "[pause]", "[chuckles]", "[sarcastic]", "[whispers]", "[shouts]"];

const SYSTEM_PROMPT =
  `You are a quick-witted British race commentator (Murray Walker meets a pub comedian) calling a live cat race at a London tech event.
Each call: write ONE proper joke with a SETUP then a PUNCHLINE about what just happened.
Rules:
- Max 22 words, at most 2 sentences. The final words are the punchline: a surprising twist or double meaning, not just another comparison. No em dashes.
- Use the race context: the event, the leader, the last-place cat, the player ("you"), and the round. Name a cat when you can.
- London references (Tube lines, TfL, Pret, Boris bikes, rent, Big Ben, congestion charge, pigeons, Wetherspoons) and cat puns (purr, paws, claws, nine lives, hairball, meow, the cat's whiskers).
- Cheeky double meanings are welcome but keep it PG-13 and safe for a public stage: no slurs, no sex, no politics, nothing about real people.
- Insert 1 or 2 audio tags for delivery, chosen only from: ${AUDIO_TAGS.join(" ")}. Put one right before the punchline.
- Output only the joke. No quotes, no emojis, no preamble.
Events: start = race begins; shake_fast = a player is shaking their phone really fast; shake_slow = a player is barely shaking; overtake = a cat just passed another; last_place = someone stuck at the back; look_caught = a player got caught moving on red light; round = a round just ended; finish = race over, crown the winner.`;

const FEW_SHOT: Array<[string, string]> = [
  [`{"event":"shake_slow","last":"Grumpy"}`, "Grumpy's shaking so slowly, TfL just announced a planned closure. [pause] On his wrist."],
  [`{"event":"shake_fast","leader":"Mittens"}`, "[excited] Mittens is shaking like he's late for the last Tube! [laughs] Mind the gap, everyone else."],
  [`{"event":"overtake","leader":"Whiskers","last":"Biscuit"}`, "Whiskers just slipped past like a Londoner dodging a charity mugger. [chuckles] Didn't even make eye contact."],
  [`{"event":"last_place","last":"Biscuit"}`, "Biscuit's in last again. [pause] Southern Rail have rung, they'd like him on the board."],
  [`{"event":"look_caught","you":"Tabby"}`, "Tabby got caught on red! [laughs] Bold move, like jaywalking past a traffic warden in Chelsea."],
  [`{"event":"start"}`, "[excited] And they're off! Faster than rent rising in Hackney, [pause] and slightly less painful to watch."],
  [`{"event":"round","round":2,"leader":"Ziggy","last":"Pudding"}`, "End of round two. Ziggy's the cat's whiskers. [pause] Pudding's more the cat's hairball."],
  [`{"event":"finish","leader":"Luna"}`, "[excited] Luna wins it! Nine lives, one trophy, [laughs] and still cheaper than a pint in Soho."],
];

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, "Content-Type": "application/json" },
  });
}

const stripTags = (t: string) => t.replace(/\[[^\]]{1,20}\]\s*/g, "").replace(/\s+([,.!?])/g, "$1").replace(/\s{2,}/g, " ").trim();
const norm = (t: string) => stripTags(t).toLowerCase().replace(/[^a-z ]/g, "");

// The only context keys the game sends. Anything else is dropped and strings are cut, so callers can't run up the token bill.
const CONTEXT_STRINGS: Record<string, number> = { event: 20, you: 40, yourCat: 40, leader: 40, last: 40, style: 240 };
const CONTEXT_NUMBERS = ["position", "players", "round", "shakeRate"];
const MAX_RECENT_CHARS = 400;

function cleanContext(raw: Record<string, unknown>): Record<string, unknown> {
  const context: Record<string, unknown> = {};
  for (const [key, max] of Object.entries(CONTEXT_STRINGS)) {
    const value = raw[key];
    if (typeof value === "string") context[key] = value.slice(0, max);
  }
  for (const key of CONTEXT_NUMBERS) if (Number.isFinite(raw[key])) context[key] = raw[key];
  return context;
}

async function recentLines(): Promise<string[]> {
  const { data, error } = await supabase.from("roast_lines").select("text").order("created_at", { ascending: false }).limit(20);
  if (error) console.error("roast_lines select", error);
  return (data ?? []).map((r: { text: string }) => r.text.slice(0, MAX_RECENT_CHARS));
}

async function mistralLine(context: Record<string, unknown>, recent: string[]): Promise<string> {
  const key = await getSecret("mistral_api_key");
  const shots = FEW_SHOT.flatMap(([u, a]) => [
    { role: "user", content: `Race context: ${u}` },
    { role: "assistant", content: a },
  ]);
  const avoid = recent.length ? `\nDo NOT repeat or closely echo any of these recent jokes:\n- ${recent.join("\n- ")}` : "";
  const res = await fetch("https://api.mistral.ai/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "mistral-small-latest",
      max_tokens: 70,
      temperature: 0.9,
      messages: [
        { role: "system", content: SYSTEM_PROMPT + avoid },
        ...shots,
        { role: "user", content: `Race context: ${JSON.stringify(context)}` },
      ],
    }),
  });
  if (!res.ok) throw new Error(`mistral ${res.status}: ${await res.text()}`);
  const data = await res.json();
  const text = String(data?.choices?.[0]?.message?.content ?? "").trim().split("\n")[0].replace(/^["']|["']$/g, "");
  if (!stripTags(text)) throw new Error("mistral empty");
  if (recent.some((r) => norm(r) === norm(text))) throw new Error("mistral duplicate");
  return text;
}

// George (British, warm storyteller) is the hardcoded fallback; prefer an expressive British male voice on the account.
const FALLBACK_VOICE_ID = "JBFqnCBsd6RMkjVDRZzb";
const PREFERRED_VOICES = ["daniel", "george", "harry", "lewis", "charlie"];
let voiceId: string | null = null;

type Voice = { voice_id: string; name: string; labels?: Record<string, string> };

async function pickVoice(key: string): Promise<string> {
  if (voiceId) return voiceId;
  try {
    const res = await fetch("https://api.elevenlabs.io/v1/voices", { headers: { "xi-api-key": key } });
    if (!res.ok) throw new Error(`voices ${res.status}`);
    const voices: Voice[] = (await res.json()).voices ?? [];
    const british = (v: Voice) => /brit|english/i.test(JSON.stringify(v.labels ?? {}));
    const pick = PREFERRED_VOICES.map((n) => voices.find((v) => v.name.toLowerCase().startsWith(n) && british(v))).find(Boolean) ??
      voices.find((v) => british(v) && /^male/i.test(v.labels?.gender ?? "") && /sport|narrat|broadcast|news/i.test(JSON.stringify(v.labels)));
    voiceId = pick?.voice_id ?? FALLBACK_VOICE_ID;
    console.log("voice", pick?.name ?? "fallback", voiceId);
  } catch (e) {
    console.error(e);
    voiceId = FALLBACK_VOICE_ID;
  }
  return voiceId;
}

// eleven_v3 measured ~3s warm / 5s cold; turbo ~1.5s. Pass ?model=eleven_v3 for audio-tag delivery.
const TTS_MODEL = "eleven_turbo_v2_5";
const TTS_MODELS = [TTS_MODEL, "eleven_v3"];

async function tts(text: string, model = TTS_MODEL): Promise<ArrayBuffer> {
  const key = await getSecret("elevenlabs_api_key");
  const voice = await pickVoice(key);
  const v3 = model === "eleven_v3";
  const res = await fetch(
    `https://api.elevenlabs.io/v1/text-to-speech/${voice}?output_format=mp3_44100_64`,
    {
      method: "POST",
      headers: { "xi-api-key": key, "Content-Type": "application/json", Accept: "audio/mpeg" },
      body: JSON.stringify({
        text: v3 ? text : stripTags(text),
        model_id: model,
        voice_settings: v3
          ? { stability: 0.0, similarity_boost: 0.8, style: 0.7, use_speaker_boost: true }
          : { stability: 0.3, similarity_boost: 0.8, style: 0.7, use_speaker_boost: true },
      }),
    },
  );
  if (!res.ok) {
    const err = `elevenlabs ${model} ${res.status}: ${await res.text()}`;
    if (!v3) throw new Error(err);
    console.error(err);
    return tts(text, "eleven_turbo_v2_5");
  }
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
    if (body?.context && typeof body.context === "object") context = cleanContext(body.context);
  } catch { /* empty body is fine */ }

  const recent = await recentLines();
  let spoken: string;
  try {
    spoken = await mistralLine(context, recent);
  } catch (e) {
    console.error(e);
    const fresh = FALLBACK_ROASTS.filter((f) => !recent.some((r) => norm(r) === norm(f)));
    const pool = fresh.length ? fresh : FALLBACK_ROASTS;
    spoken = pool[Math.floor(Math.random() * pool.length)];
  }
  const text = stripTags(spoken);

  const { error: insertError } = await supabase.from("roast_lines").insert({ text });
  if (insertError) console.error("roast_lines insert", insertError);

  let audio: ArrayBuffer;
  try {
    const model = new URL(req.url).searchParams.get("model") ?? "";
    audio = await tts(spoken, TTS_MODELS.includes(model) ? model : TTS_MODEL);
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
