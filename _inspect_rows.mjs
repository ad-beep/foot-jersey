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

const res = await sheets.spreadsheets.values.get({ spreadsheetId: SID, range: "Jerseys!A770:Z790" });
(res.data.values || []).forEach((r, i) => console.log("R" + (770 + i) + ":", JSON.stringify(r)));

// check liveness of a few drip/stussy image URLs
const urls = [
  "https://cdn.shopify.com/s/files/1/0732/1452/5714/files/12_97beb8b7-08f9-4a73-8157-566caba63283.png?v=1760683713",
  "https://cdn.shopify.com/s/files/1/0732/1452/5714/files/1_9ebe27ee-0df2-4cbf-9e2a-c25a3648f151.png?v=1760683177",
  "https://cdn.shopify.com/s/files/1/0732/1452/5714/files/17.png?v=1742317234",
];
for (const u of urls) {
  try {
    const r = await fetch(u, { method: "HEAD" });
    console.log(r.status, u.slice(50, 100));
  } catch (e) {
    console.log("ERR", e.message, u.slice(50, 100));
  }
}
