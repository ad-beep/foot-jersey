// _cleanup_sheet.mjs — catalogue cleanup (2026-07-02, user-approved):
// KEEP stussy-type rows, drip rows, and rows with Firebase-hosted images.
// REMOVE everything else. A full backup tab is created first.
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

const BACKUP_TITLE = "Jerseys_backup_2026-07-02";

// 1. read current data
const meta = await sheets.spreadsheets.get({ spreadsheetId: SID });
const jerseysSheet = meta.data.sheets.find((s) => s.properties.title === "Jerseys");
if (!jerseysSheet) throw new Error("Jerseys tab not found");
const existingBackup = meta.data.sheets.find((s) => s.properties.title === BACKUP_TITLE);

const res = await sheets.spreadsheets.values.get({ spreadsheetId: SID, range: "Jerseys!A:J" });
const rows = res.data.values || [];
const header = rows[0];
console.log("Read", rows.length - 1, "data rows");

// 2. classify (same rules as analyze_keep.mjs)
const stussyRe = /stussy|סטוסי|סטאסי/i;
const dripRe = /drip|דריפ/i;
const keep = [];
for (let i = 1; i < rows.length; i++) {
  const r = rows[i] || [];
  if (!r.length) continue; // drop fully empty rows
  const all = r.join(" | ");
  const img = r[6] || "";
  if (stussyRe.test(all) || dripRe.test(all) || /firebasestorage|firebase/i.test(img)) keep.push(r);
}
console.log("Keeping", keep.length, "rows; removing", rows.length - 1 - keep.length);

// 3. backup tab (duplicate Jerseys) unless it already exists
if (existingBackup) {
  console.log("Backup tab already exists:", BACKUP_TITLE);
} else {
  await sheets.spreadsheets.batchUpdate({
    spreadsheetId: SID,
    requestBody: {
      requests: [{
        duplicateSheet: {
          sourceSheetId: jerseysSheet.properties.sheetId,
          newSheetName: BACKUP_TITLE,
        },
      }],
    },
  });
  console.log("Backup created:", BACKUP_TITLE);
}

// 4. verify backup row count before touching live data
const bk = await sheets.spreadsheets.values.get({ spreadsheetId: SID, range: `'${BACKUP_TITLE}'!A:A` });
const bkRows = (bk.data.values || []).length;
console.log("Backup rows (incl header):", bkRows);
if (bkRows < rows.length) throw new Error("Backup smaller than source — aborting before any deletion");

// 5. rewrite Jerseys: clear, then header + keep rows
await sheets.spreadsheets.values.clear({ spreadsheetId: SID, range: "Jerseys!A:J" });
await sheets.spreadsheets.values.update({
  spreadsheetId: SID,
  range: "Jerseys!A1",
  valueInputOption: "RAW",
  requestBody: { values: [header, ...keep] },
});

// 6. verify
const after = await sheets.spreadsheets.values.get({ spreadsheetId: SID, range: "Jerseys!A:A" });
console.log("Jerseys tab now has", (after.data.values || []).length - 1, "data rows (expected", keep.length + ")");
