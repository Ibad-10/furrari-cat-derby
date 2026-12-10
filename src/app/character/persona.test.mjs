import assert from "node:assert/strict";
import test from "node:test";
import { getSavedCat, isCatPersona, makeFallbackPersona, saveCat } from "../../lib/persona.ts";

test("a locally issued card is raceable and reroll can select a different driver", () => {
  const first = makeFallbackPersona();
  const next = makeFallbackPersona(first.name);
  assert.notEqual(first.name, next.name);
  assert.ok(isCatPersona(next));
  assert.ok(Object.values(next.stats).every((value) => Number.isInteger(value) && value >= 1 && value <= 10));
});

test("incomplete or malformed registry responses cannot become cards", () => {
  const valid = makeFallbackPersona();
  for (const value of [null, {}, { ...valid, bio: {} }, { ...valid, stats: { ...valid.stats, speed: 99 } }]) {
    assert.equal(isCatPersona(value), false);
  }
});

test("the race can read the exact saved record; broken browser data is ignored", () => {
  const entries = new Map();
  globalThis.window = { localStorage: {
    getItem: (key) => entries.get(key) ?? null,
    setItem: (key, value) => entries.set(key, value),
  } };
  try {
    const cat = { nickname: "Pepper", catId: "custom", catImageUrl: "https://example.com/cat.jpg", persona: makeFallbackPersona() };
    saveCat(cat);
    assert.deepEqual(JSON.parse(entries.get("furrari.cat")), cat);
    assert.deepEqual(getSavedCat(), cat);
    for (const corrupt of ["not-json", "null", '{"catId":"custom"}']) {
      entries.set("furrari.cat", corrupt);
      assert.equal(getSavedCat(), null);
    }
  } finally {
    delete globalThis.window;
  }
  assert.equal(getSavedCat(), null);
});
