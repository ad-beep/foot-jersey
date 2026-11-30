// analyze_keep.mjs — classify live Jerseys rows into KEEP vs REMOVE for the
// catalogue cleanup: keep stussy-type, drip jerseys, and Firebase-hosted images.
// Run from the foot-jersey dir:  node ../catalog-tools/analyze_keep.mjs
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

const env = loadEnv(path.join(process.cwd(), ".env.local"));
const auth = new google.auth.GoogleAuth({
  credentials: { client_email: env.GOOGLE_SERVICE_ACCOUNT_EMAIL, private_key: env.GOOGLE_PRIVATE_KEY },
  scopes: ["https://www.googleapis.com/auth/spreadsheets"],
});
const sheets = google.sheets({ version: "v4", auth });
const SID = env.GOOGLE_SHEETS_SPREADSHEET_ID;

const res = await sheets.spreadsheets.values.get({ spreadsheetId: SID, range: "Jerseys!A:J" });
const rows = res.data.values || [];
const header = rows[0];
console.log("HEADER:", JSON.stringify(header));
console.log("TOTAL DATA ROWS:", rows.length - 1);

// column indexes by header name guesswork — print and verify
const idx = {};
header.forEach((h, i) => (idx[h.trim().toLowerCase()] = i));
console.log("COLS:", JSON.stringify(idx));

const get = (r, names, fallback) => {
  for (const n of names) if (idx[n] != null) return r[idx[n]] || "";
  return fallback != null ? r[fallback] || "" : "";
};

const stussyRe = /stussy|סטוסי|סטאסי/i;
const dripRe = /drip|דריפ/i;

const keep = [], remove = [];
const reasons = { stussy: 0, drip: 0, firebase: 0 };
for (let i = 1; i < rows.length; i++) {
  const r = rows[i] || [];
  const all = r.join(" | ");
  const img = get(r, ["image_url", "image", "img"], 6);
  const isStussy = stussyRe.test(all);
  const isDrip = dripRe.test(all);
  const isFirebase = /firebasestorage|firebase/i.test(img);
  if (isStussy) reasons.stussy++;
  if (isDrip) reasons.drip++;
  if (!isStussy && !isDrip && isFirebase) reasons.firebase++;
  (isStussy || isDrip || isFirebase ? keep : remove).push({ row: i + 1, r });
}
console.log(`\nKEEP: ${keep.length}  (stussy ${reasons.stussy}, drip ${reasons.drip}, firebase-only ${reasons.firebase})`);
console.log(`REMOVE: ${remove.length}`);

console.log("\n--- KEEP samples (up to 25) ---");
for (const k of keep.slice(0, 25)) console.log(`R${k.row}:`, JSON.stringify(k.r.slice(0, 8)));
console.log("\n--- REMOVE samples (10) ---");
for (const k of remove.slice(0, 10)) console.log(`R${k.row}:`, JSON.stringify(k.r.slice(0, 8)));

// host breakdown of image urls for sanity
const hosts = {};
for (let i = 1; i < rows.length; i++) {
  const img = get(rows[i] || [], ["image_url", "image", "img"], 6);
  const h = (img.match(/https?:\/\/([^/]+)/) || [])[1] || "(none)";
  hosts[h] = (hosts[h] || 0) + 1;
}
console.log("\nIMAGE HOSTS:", JSON.stringify(hosts, null, 1));

fs.writeFileSync(path.resolve("../catalog-tools/cleanup_keep.json"), JSON.stringify({ keep: keep.map(k => k.row), remove: remove.map(k => k.row) }, null, 1));
console.log("\nRow lists saved -> catalog-tools/cleanup_keep.json");
