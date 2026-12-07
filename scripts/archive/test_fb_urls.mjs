// _test_fb_urls.mjs — check every firebasestorage image_url in the Jerseys tab
import fs from "node:fs";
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

const all = await sheets.spreadsheets.values.get({ spreadsheetId: SID, range: "Jerseys!A:G" });
const rows = all.data.values || [];
const fb = [];
for (let i = 1; i < rows.length; i++) {
  const r = rows[i] || [];
  if (/firebasestorage/.test(r[6] || "")) fb.push({ row: i + 1, id: r[0], name: r[1], url: r[6] });
}
console.log("firebase rows:", fb.length);

let ok = 0, bad = 0;
const badList = [];
const CONC = 8;
const queue = [...fb];
async function worker() {
  for (;;) {
    const x = queue.shift();
    if (!x) return;
    try {
      const r = await fetch(x.url, { method: "HEAD" });
      if (r.status === 200) ok++;
      else { bad++; badList.push({ ...x, status: r.status }); }
    } catch (e) { bad++; badList.push({ ...x, status: e.message }); }
  }
}
await Promise.all(Array.from({ length: CONC }, worker));
console.log(`OK: ${ok}, BROKEN: ${bad}`);
for (const b of badList.slice(0, 10)) console.log(`row ${b.row} [${b.status}] ${b.id} ${b.name} :: ${b.url.slice(0, 110)}`);
if (badList.length) fs.writeFileSync("scripts/data/fb_broken.json", JSON.stringify(badList, null, 1));
