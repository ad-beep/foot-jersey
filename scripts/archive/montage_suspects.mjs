// _montage_suspects.mjs — build 10x10 contact sheets of "suspect" covers
// (imported rows whose album has no confirmed -0 front image) for visual QA.
// Output: ../catalog-tools/catalog-sjy/qa/sheet-NN.jpg + sheet-NN.json (ids in cell order).
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const SJY = path.resolve("../catalog-tools/catalog-sjy");
const IMG = path.join(SJY, "img");
const QA = path.join(SJY, "qa");
fs.mkdirSync(QA, { recursive: true });

const products = JSON.parse(fs.readFileSync(path.join(SJY, "products.json"), "utf8"));
const EXCLUDE_NAME = /\bplayer\b|training|vest|tracksuit|windbreaker|goalkeeper glove|hoodie|jacket|shorts only|socks/i;
const EXCLUDE_CAT = new Set(["Windbreaker", "Tracket Jacket", "Hoodie", "F1", "Training Jersey", "Training Vest", "Goalkeeper Gloves", "Bags", "NBA", "Sneaker", "Other"]);
const GIMMICK = /women|lady|ladies|baby|infant|toddler|crop top|\bpet\b|\bdog\b|\bcat\b|sleeveless/i;
const isFront = (u) => /-0(-\d+)?\.(webp|jpe?g|png)$/i.test(u);

const suspects = [];
for (const p of products) {
  if (EXCLUDE_NAME.test(p.name) || GIMMICK.test(p.name)) continue;
  if ((p.categories || []).some((c) => EXCLUDE_CAT.has(c))) continue;
  const imgs = p.images || [];
  const src = imgs.find((u) => /-0\.(webp|jpe?g|png)$/i.test(u)) || imgs[0];
  if (!src) continue;
  if ((imgs.find(isFront))) continue; // has a real front (already used or swapped in)
  const file = path.join(IMG, `${p.id}.webp`);
  if (!fs.existsSync(file)) continue;
  suspects.push({ id: p.id, name: p.name, file });
}
console.log("suspects:", suspects.length);

const COLS = 10, ROWS = 10, CELL = 160, PAD = 24; // top pad for numbers
const W = COLS * CELL, H = ROWS * (CELL + PAD);

for (let s = 0; s * COLS * ROWS < suspects.length; s++) {
  const batch = suspects.slice(s * 100, s * 100 + 100);
  const composites = [];
  let svgNums = "";
  for (let i = 0; i < batch.length; i++) {
    const col = i % COLS, row = Math.floor(i / COLS);
    const x = col * CELL, y = row * (CELL + PAD) + PAD;
    try {
      const buf = await sharp(batch[i].file).resize(CELL, CELL, { fit: "contain", background: "#ffffff" }).jpeg().toBuffer();
      composites.push({ input: buf, left: x, top: y });
    } catch { /* unreadable file -> leave blank */ }
    svgNums += `<text x="${x + 4}" y="${y - 6}" font-size="16" font-family="monospace" fill="#000">${i}</text>`;
    svgNums += `<rect x="${x}" y="${y}" width="${CELL}" height="${CELL}" fill="none" stroke="#ddd"/>`;
  }
  const svg = Buffer.from(`<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">${svgNums}</svg>`);
  await sharp({ create: { width: W, height: H, channels: 3, background: "#ffffff" } })
    .composite([...composites, { input: svg, left: 0, top: 0 }])
    .jpeg({ quality: 80 })
    .toFile(path.join(QA, `sheet-${String(s).padStart(2, "0")}.jpg`));
  fs.writeFileSync(path.join(QA, `sheet-${String(s).padStart(2, "0")}.json`), JSON.stringify(batch.map((b) => b.id)));
  console.log(`sheet-${String(s).padStart(2, "0")}: ${batch.length} images`);
}
console.log("done ->", QA);
