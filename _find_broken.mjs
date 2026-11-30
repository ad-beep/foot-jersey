// _find_broken.mjs — locate rows with no/broken image_url in the Jerseys tab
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

const all = await sheets.spreadsheets.values.get({ spreadsheetId: SID, range: "Jerseys!A:J" });
const rows = all.data.values || [];
let noImg = 0;
const byGroup = {};
for (let i = 1; i < rows.length; i++) {
  const r = rows[i] || [];
  const id = r[0] || "", img = (r[6] || "").trim();
  if (!img) {
    noImg++;
    const g = id.startsWith("jn-") ? "jn" : id.startsWith("sh-") ? "sh" : "other";
    byGroup[g] = byGroup[g] || [];
    if (byGroup[g].length < 8) byGroup[g].push([id, r[1], r[4], (r[5] || "").slice(0, 40)]);
  }
}
console.log("rows with EMPTY image_url:", noImg);
console.log(JSON.stringify(byGroup, null, 1));

// also: the 4 world cup cards from the screenshot
for (let i = 1; i < rows.length; i++) {
  const r = rows[i] || [];
  if (/Chile World Cup|Belgium Away World Cup|Costa Rica World Cup|France away World cup/i.test(r[1] || "")) {
    console.log("SCREENSHOT ROW:", JSON.stringify(r));
  }
}
