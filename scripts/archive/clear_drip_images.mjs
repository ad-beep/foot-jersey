// _clear_drip_images.mjs — blank the image_url cell on all drip rows
// (user will re-add drip images manually via admin panel).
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

const res = await sheets.spreadsheets.values.get({ spreadsheetId: SID, range: "Jerseys!A:J" });
const rows = res.data.values || [];
const dripRe = /drip|דריפ/i;
const updates = [];
for (let i = 1; i < rows.length; i++) {
  const r = rows[i] || [];
  if (dripRe.test(r.join(" | ")) && r[6]) {
    updates.push({ range: `Jerseys!G${i + 1}`, values: [[""]] });
    console.log(`clearing R${i + 1}: ${r[1]} (${(r[6] || "").slice(0, 60)}...)`);
  }
}
if (updates.length) {
  await sheets.spreadsheets.values.batchUpdate({
    spreadsheetId: SID,
    requestBody: { valueInputOption: "RAW", data: updates },
  });
}
console.log(`Cleared image_url on ${updates.length} drip rows`);
