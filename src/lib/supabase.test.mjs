import assert from "node:assert/strict";
import test from "node:test";

process.env.NEXT_PUBLIC_SUPABASE_URL = "https://project.supabase.co";
process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "test-anon-key";
const { isCatPhotoUrl, saveRaceResult } = await import("./supabase.ts");

test("only images in this project's cats bucket may be shown on the leaderboard", () => {
  const bucket = "https://project.supabase.co/storage/v1/object/public/cats/";
  assert.equal(isCatPhotoUrl(`${bucket}1766800000000-ab12cd.jpg`), true);
  for (const url of [null, "", "https://evil.test/cat.jpg", `https://evil.test/?${bucket}a.jpg`, bucket, `${bucket}../other/a.jpg`, `${bucket}a.jpg?next=1`]) {
    assert.equal(isCatPhotoUrl(url), false, String(url));
  }
});

test("long persona names are shortened to fit the race_results nickname limit", async () => {
  let row;
  globalThis.fetch = async (_url, init) => {
    row = JSON.parse(init.body);
    return new Response(null, { status: 201 });
  };
  const result = { cat_id: "nyan", cat_image_url: null, mode: "solo", finish_position: 1, total_shakes: 9, top_speed: 6, finish_time_ms: 1000 };
  assert.equal(await saveRaceResult({ ...result, nickname: "Lord Fluffington\u{1F451} of Zone 2" }), true);
  assert.equal(row.nickname, "Lord Fluffington");
  await saveRaceResult({ ...result, nickname: "Fluffington III\u{1F451}\u{1F451}" });
  assert.equal(row.nickname, "Fluffington III\u{1F451}");
});
