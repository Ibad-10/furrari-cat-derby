import sharp from "sharp";
import { writeFileSync } from "node:fs";
const Q = {
  grumpy: "Grumpy Cat Tardar Sauce",
  pop: "kitten meowing",
  maxwell: "black and white tuxedo cat face",
  huh: "surprised cat face",
  nyan: "cat portrait close-up",
  keyboard: "cat lying on computer keyboard",
  smudge: "white cat close-up face",
  bongo: "ginger cat head close-up",
};
const UA = { "User-Agent": "FurrariCatDerby/1.0 (hackathon; contact via github Ibad-10)" };
const OK = /^(cc0|cc[- ]by(-sa)?[- ]?[\d.]*|public domain|pd)/i;
const strip = (s = "") => s.replace(/<[^>]+>/g, "").trim();
const credits = [];
const ONLY = process.env.ONLY?.split(",");
for (const [id, q] of Object.entries(Q)) {
  if (ONLY && !ONLY.includes(id)) continue;
  const u = `https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6&gsrlimit=15&gsrsearch=${encodeURIComponent(q + " filetype:bitmap")}&prop=imageinfo&iiprop=url|extmetadata|mime&iiurlwidth=600`;
  const j = await (await fetch(u, { headers: UA })).json();
  const pages = Object.values(j.query?.pages ?? {}).sort((a, b) => a.index - b.index);
  let done = false;
  for (const p of pages) {
    const ii = p.imageinfo?.[0];
    if (/Schmidt|Sphynx|lizard|Standard Orange|Ducreux/.test(p.title)) continue;
    if (!ii || !/jpeg|png/.test(ii.mime)) continue;
    const lic = strip(ii.extmetadata?.LicenseShortName?.value);
    if (!OK.test(lic) || /nc|nd/i.test(lic)) continue;
    try {
      const buf = Buffer.from(await (await fetch(ii.thumburl, { headers: UA })).arrayBuffer());
      const out = await sharp(buf).resize(256, 256, { fit: "cover", position: id === "grumpy" ? "north" : sharp.strategy.attention }).jpeg({ quality: 78, mozjpeg: true }).toBuffer();
      writeFileSync(`public/cats/photo-${id}.jpg`, out);
      credits.push({ id, title: p.title, author: strip(ii.extmetadata?.Artist?.value) || "Unknown", lic, url: ii.descriptionurl, kb: Math.round(out.length / 1024) });
      done = true;
      break;
    } catch (e) { console.error(id, e.message); }
  }
  if (!done) console.error("NO PHOTO", id);
}
writeFileSync(`scripts/cat-credits${ONLY ? "-partial" : ""}.json`, JSON.stringify(credits, null, 2));
console.log(credits);
