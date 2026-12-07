// _find_wc_rows.mjs — search every cell of Jerseys + backups for the screenshot products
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

const meta = await sheets.spreadsheets.get({ spreadsheetId: SID });
const NEEDLE = /chile world cup|belgium away world cup|costa rica world cup|france away world/i;
for (const s of meta.data.sheets) {
  const title = s.properties.title;
  const res = await sheets.spreadsheets.values.get({ spreadsheetId: SID, range: `${title}!A:J` }).catch(() => null);
  if (!res) continue;
  const rows = res.data.values || [];
  let hits = 0;
  for (let i = 1; i < rows.length; i++) {
    const joined = (rows[i] || []).join(" | ");
    if (NEEDLE.test(joined)) {
      hits++;
      if (hits <= 4) console.log(`[${title}] row ${i + 1}:`, joined.slice(0, 220));
    }
  }
  console.log(`${title}: ${rows.length - 1} rows, ${hits} matches`);
}
