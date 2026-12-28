import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test, { beforeEach } from "node:test";

// Runs the real handlers in Node: Deno, the npm: import and every network call are faked.
const SUPABASE_URL = "https://project.supabase.co";
const CAT_PHOTO = `${SUPABASE_URL}/storage/v1/object/public/cats/1-abc.jpg`;
let env;
let rpcCalls;
let requests;
let recentRoasts;
let mistralReply;

globalThis.fakeSupabase = {
  rpc: async (_name, { secret_name }) => {
    rpcCalls.push(secret_name);
    return { data: `db-${secret_name}`, error: null };
  },
  from: () => ({
    select: () => ({ order: () => ({ limit: async () => ({ data: recentRoasts, error: null }) }) }),
    insert: async () => ({ error: null }),
  }),
};
registerHooks({
  resolve: (specifier, context, next) => specifier.startsWith("npm:@supabase/supabase-js")
    ? { url: "data:text/javascript,export const createClient = () => globalThis.fakeSupabase;", shortCircuit: true }
    : next(specifier, context),
});
globalThis.fetch = async (url, init = {}) => {
  requests.push({ url: String(url), headers: init.headers, body: init.body && JSON.parse(init.body) });
  if (String(url).includes("mistral")) return Response.json({ choices: [{ message: { content: mistralReply } }] });
  if (String(url).endsWith("/voices")) return Response.json({ voices: [] });
  return new Response(new Uint8Array([1]));
};

let loads = 0;
async function load(name) {
  let handler;
  globalThis.Deno = { env: { get: (key) => env[key] }, serve: (fn) => { handler = fn; } };
  await import(`./${name}/index.ts?load=${++loads}`);
  return (body, query = "") => handler(new Request(`https://edge.test/${name}${query}`, { method: "POST", body: JSON.stringify(body) }));
}
const sent = (part) => requests.filter((r) => r.url.includes(part));

beforeEach(() => {
  env = { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY: "test" };
  rpcCalls = [];
  requests = [];
  recentRoasts = [];
  mistralReply = "A joke. A punchline.";
});

test("roast sends Mistral only known context keys, with strings capped", async () => {
  recentRoasts = [{ text: "r".repeat(50_000) }];
  const roast = await load("roast");
  const style = "Heckle the player about how they are shaking their phone.";
  await roast({ context: { event: "overtake", you: "x".repeat(50_000), leader: { a: 1 }, round: 2, shakeRate: "9".repeat(50_000), style, junk: "y".repeat(50_000) } });

  const { messages } = sent("mistral")[0].body;
  const context = JSON.parse(messages.at(-1).content.replace("Race context: ", ""));
  assert.deepEqual(context, { event: "overtake", you: "x".repeat(40), round: 2, style });
  assert.ok(JSON.stringify(messages).length < 10_000);
});

test("roast lets the caller pick only the two known voice models", async () => {
  const roast = await load("roast");
  for (const [query, expected] of [
    ["", "eleven_turbo_v2_5"],
    ["?model=eleven_v3", "eleven_v3"],
    ["?model=eleven_multilingual_v2", "eleven_turbo_v2_5"],
  ]) {
    requests = [];
    await roast({}, query);
    assert.equal(sent("text-to-speech")[0].body.model_id, expected);
  }
});

test("cat-persona only sends photos from the cats bucket to Mistral", async () => {
  mistralReply = JSON.stringify({ name: "Sir Whiskers" });
  const persona = await load("cat-persona");
  for (const body of [
    null,
    {},
    { imageUrl: 7 },
    { imageUrl: "https://evil.test/cat.jpg" },
    { imageUrl: `${SUPABASE_URL}.evil.test/storage/v1/object/public/cats/a.jpg` },
    { imageUrl: `${SUPABASE_URL}/storage/v1/object/public/cats/../other/a.jpg` },
    { imageBase64: "AAAA" },
  ]) assert.equal((await persona(body)).status, 400, JSON.stringify(body));
  assert.equal(requests.length, 0);

  const ok = await persona({ imageUrl: CAT_PHOTO });
  assert.equal(ok.status, 200);
  assert.equal((await ok.json()).name, "Sir Whiskers");
  assert.equal(sent("mistral")[0].body.messages[0].content[1].image_url, CAT_PHOTO);
});

test("API keys come from Edge Function secrets, then from get_app_secret", async () => {
  mistralReply = JSON.stringify({ name: "Sir Whiskers" });
  env = { ...env, MISTRAL_API_KEY: "env-mistral", ELEVENLABS_API_KEY: "env-eleven" };
  await (await load("roast"))({});
  await (await load("cat-persona"))({ imageUrl: CAT_PHOTO });
  assert.deepEqual(sent("mistral").map((r) => r.headers.Authorization), ["Bearer env-mistral", "Bearer env-mistral"]);
  assert.equal(sent("text-to-speech")[0].headers["xi-api-key"], "env-eleven");
  assert.deepEqual(rpcCalls, []);

  requests = [];
  delete env.MISTRAL_API_KEY;
  delete env.ELEVENLABS_API_KEY;
  await (await load("roast"))({});
  await (await load("cat-persona"))({ imageUrl: CAT_PHOTO });
  assert.deepEqual(sent("mistral").map((r) => r.headers.Authorization), ["Bearer db-mistral_api_key", "Bearer db-mistral_api_key"]);
  assert.equal(sent("text-to-speech")[0].headers["xi-api-key"], "db-elevenlabs_api_key");
});
