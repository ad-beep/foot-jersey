// _cleanup_gimmicks.mjs — remove gimmick variants (women/baby/pet/crop-top)
// from the imported sj- rows; swap image_url to the true front (-0) photo
// where the album has one but images[0] was something else. Kids stay.
import fs from "node:fs";
import path from "node:path";
import { google } from "googleapis";

function loadEnv(file) {
  const txt = fs.readFileSync(file, "utf8");
  const env = {};
  const re = /^([A-Z0-9_]+)=("(?:[^"\\]|\\.)*"|.*)$/gm;
  let m;
  while ((m = re.exec(txt))) {
    let v = m[2];
    if (v.startsWith('"') && v.endsWith('"')) v = v.slice(1, -1).replace(/\\n/g, "\n");
    env[m[1]] = v;
  }
  return env;
}
const env = loadEnv(".env.local");
const auth = new google.auth.GoogleAuth({
  credentials: { client_email: env.GOOGLE_SERVICE_ACCOUNT_EMAIL, private_key: env.GOOGLE_PRIVATE_KEY },
  scopes: ["https://www.googleapis.com/auth/spreadsheets"],
});
const sheets = google.sheets({ version: "v4", auth });
const SID = env.GOOGLE_SHEETS_SPREADSHEET_ID;

const products = JSON.parse(fs.readFileSync(path.resolve("../catalog-tools/catalog-sjy/products.json"), "utf8"));
const byId = {};
for (const p of products) byId["sj-" + p.id] = p;

const GIMMICK = /women|lady|ladies|baby|infant|toddler|crop top|\bpet\b|\bdog\b|\bcat\b|sleeveless/i;
const isFront = (u) => /-0(-\d+)?\.(webp|jpe?g|png)$/i.test(u);
const weservUrl = (src) =>
  "https://images.weserv.nl/?url=" + encodeURIComponent(src.replace(/^https?:\/\//, "")) + "&output=webp&q=85";

const res = await sheets.spreadsheets.values.get({ spreadsheetId: SID, range: "Jerseys!A:J" });
const rows = res.data.values || [];
const header = rows[0];

const keep = [header];
let removedGimmick = 0, swapped = 0;
const updates = [];
for (let i = 1; i < rows.length; i++) {
  const r = rows[i] || [];
  if (!r.length) continue;
  const id = r[0] || "";
  if (id.startsWith("sj-")) {
    const name = r[1] || "";
    if (GIMMICK.test(name)) { removedGimmick++; continue; }
    // front-image swap where album has a -0 but current URL isn't it
    const p = byId[id];
    if (p) {
      const cur = decodeURIComponent((r[6] || "").split("url=")[1]?.split("&")[0] || "");
      const front = (p.images || []).find(isFront);
      if (front && cur && !isFront(cur)) { r[6] = weservUrl(front); swapped++; }
    }
  }
  keep.push(r);
}
console.log(`removing ${removedGimmick} gimmick rows, swapping ${swapped} covers, keeping ${keep.length - 1} rows`);

await sheets.spreadsheets.values.clear({ spreadsheetId: SID, range: "Jerseys!A:J" });
await sheets.spreadsheets.values.update({
  spreadsheetId: SID,
  range: "Jerseys!A1",
  valueInputOption: "RAW",
  requestBody: { values: keep },
});
const after = await sheets.spreadsheets.values.get({ spreadsheetId: SID, range: "Jerseys!A:A" });
console.log("Jerseys tab now:", (after.data.values || []).length - 1, "data rows");
