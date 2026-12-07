// _import_sjy.mjs — append the new supplier catalogue to the Jerseys sheet
// with rough auto-categorization (preview pass; detailed naming comes later).
// Images served via images.weserv.nl proxy until Firebase billing is restored.
// Run from foot-jersey/:  node _import_sjy.mjs [--dry] [--limit N]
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

const SJY = path.resolve("../catalog-tools/catalog-sjy");
const products = JSON.parse(fs.readFileSync(path.join(SJY, "products.json"), "utf8"));
const IMG = path.join(SJY, "img");

const args = process.argv.slice(2);
const DRY = args.includes("--dry");
const li = args.indexOf("--limit");
const LIMIT = li >= 0 ? parseInt(args[li + 1], 10) : Infinity;

// ── filters (same spirit as scraper fan filter + non-jersey category cut) ──
const EXCLUDE_NAME = /\bplayer\b|training|vest|tracksuit|windbreaker|goalkeeper glove|hoodie|jacket|shorts only|socks/i;
const EXCLUDE_CAT = new Set([
  "Windbreaker", "Tracket Jacket", "Hoodie", "F1", "Training Jersey", "Training Vest",
  "Goalkeeper Gloves", "Bags", "NBA", "Sneaker", "Other",
]);

// ── league mapping from supplier categories ──
const CONFEDS = new Set(["UEFA", "CONMEBOL", "CONCACAF", "CAF", "AFC", "OFC"]);
const LEAGUE_BY_CAT = new Map(Object.entries({
  "Premier League": "england", "Premier league": "england",
  "La Liga": "spain",
  "Serie A": "italy",
  "German Bundesliga": "germany", "Bundesliga": "germany",
  "Ligue 1": "france",
}));
const COUNTRIES = new Set(["Brazil","Argentina","France","Germany","Spain","Portugal","England","Italy","Netherlands","Belgium","Croatia","Uruguay","Colombia","Mexico","USA","United States","Japan","South Korea","Korea","Morocco","Algeria","Tunisia","Egypt","Senegal","Nigeria","Ghana","Cameroon","Ivory Coast","Canada","Australia","Poland","Denmark","Sweden","Norway","Switzerland","Austria","Wales","Scotland","Ireland","Northern Ireland","Serbia","Turkey","Greece","Czech","Ukraine","Russia","Chile","Peru","Ecuador","Paraguay","Venezuela","Bolivia","Costa Rica","Panama","Honduras","Jamaica","Saudi Arabia","Qatar","Iran","Iraq","UAE","China","India","Indonesia","Thailand","Vietnam","New Zealand","Iceland","Finland","Slovakia","Slovenia","Hungary","Romania","Bulgaria","Albania","Georgia","Israel","Curaçao","Curacao","Uzbekistan","Jordan","Cape Verde","Haiti"]);

const LEAGUE_BY_CLUB = new Map(Object.entries({
  "Real Madrid": "spain", "Barcelona": "spain", "Atletico Madrid": "spain", "Sevilla": "spain",
  "Real Betis": "spain", "Valencia": "spain", "Athletic Bilbao": "spain", "Real Sociedad": "spain", "Villarreal": "spain",
  "Manchester United": "england", "Manchester City": "england", "Arsenal": "england", "Chelsea": "england",
  "Liverpool": "england", "Tottenham Hotspur": "england", "Newcastle United": "england", "West Ham United": "england",
  "Aston Villa": "england", "Everton": "england", "Leeds United": "england", "Nottingham Forest": "england",
  "AC Milan": "italy", "Inter Milan": "italy", "Juventus": "italy", "Naples": "italy", "Napoli": "italy",
  "Roma": "italy", "AS Roma": "italy", "Lazio": "italy", "Atalanta": "italy", "Fiorentina": "italy",
  "Bayern Munich": "germany", "Borussia Dortmund": "germany", "Bayer Leverkusen": "germany",
  "RB Leipzig": "germany", "Eintracht Frankfurt": "germany", "Stuttgart": "germany",
  "PSG": "france", "Marseille": "france", "Lyon": "france", "Monaco": "france", "Lille": "france",
}));

function classify(p) {
  const cats = p.categories || [];
  const name = p.name || "";
  if (EXCLUDE_NAME.test(name)) return null;
  if (cats.some((c) => EXCLUDE_CAT.has(c))) return null;

  let league = "rest_of_world";
  if (cats.some((c) => CONFEDS.has(c)) || cats.some((c) => COUNTRIES.has(c))) league = "national_teams";
  for (const c of cats) if (LEAGUE_BY_CLUB.has(c)) league = LEAGUE_BY_CLUB.get(c);
  for (const c of cats) if (LEAGUE_BY_CAT.has(c)) league = LEAGUE_BY_CAT.get(c);

  let type = "regular";
  if (/retro/i.test(name) || cats.includes("Retro")) type = "retro";
  else if (/kids|kid /i.test(name) || cats.includes("Kids")) type = "kids";
  else if (/world cup/i.test(name)) type = "world_cup";

  // season
  let season = "";
  let m;
  if ((m = name.match(/(19|20)(\d\d)[-\/](\d{2,4})/))) {
    const y1 = m[1] + m[2];
    const y2 = m[3].length === 4 ? m[3].slice(2) : m[3];
    season = `${y1}/${y2}`;
  } else if ((m = name.match(/\b(2\d)\/(\d\d)\b/))) {
    season = `20${m[1]}/${m[2]}`;
  } else if ((m = name.match(/\b(19\d\d|20\d\d)\b/))) {
    season = m[1];
  }

  const tags = [`en:${name.replace(/\|/g, " ")}`];
  if (/long sleeve/i.test(name)) tags.push("ארוך");
  if (/women/i.test(name) || cats.includes("Women")) tags.push("נשים");
  if (type === "world_cup") tags.push("מונדיאל");
  if (type === "retro") tags.push("רטרו");

  const src = (p.images || []).find((u) => /-0\.(webp|jpe?g|png)$/i.test(u)) || (p.images || [])[0];
  if (!src) return null;
  if (!fs.existsSync(path.join(IMG, `${p.id}.webp`))) return null; // only items whose image we verified

  const imageUrl = "https://images.weserv.nl/?url=" + encodeURIComponent(src.replace(/^https?:\/\//, "")) + "&output=webp&q=85";
  return [`sj-${p.id}`, name, league, season, type, tags.join("|"), imageUrl];
}

const rows = [];
for (const p of products) {
  const r = classify(p);
  if (r) rows.push(r);
  if (rows.length >= LIMIT) break;
}
const byLeague = {}, byType = {};
for (const r of rows) { byLeague[r[2]] = (byLeague[r[2]] || 0) + 1; byType[r[4]] = (byType[r[4]] || 0) + 1; }
console.log(`rows to import: ${rows.length}`);
console.log("by league:", JSON.stringify(byLeague));
console.log("by type:", JSON.stringify(byType));
console.log("samples:", JSON.stringify(rows.slice(0, 3), null, 1));

if (DRY) process.exit(0);

// skip ids already in the sheet (idempotent re-runs)
const existing = await sheets.spreadsheets.values.get({ spreadsheetId: SID, range: "Jerseys!A:A" });
const have = new Set((existing.data.values || []).flat());
const newRows = rows.filter((r) => !have.has(r[0]));
console.log(`appending ${newRows.length} new rows (${rows.length - newRows.length} already present)`);

const CHUNK = 2000;
for (let i = 0; i < newRows.length; i += CHUNK) {
  await sheets.spreadsheets.values.append({
    spreadsheetId: SID,
    range: "Jerseys!A1",
    valueInputOption: "RAW",
    insertDataOption: "INSERT_ROWS",
    requestBody: { values: newRows.slice(i, i + CHUNK) },
  });
  console.log(`  appended ${Math.min(i + CHUNK, newRows.length)}/${newRows.length}`);
}
const after = await sheets.spreadsheets.values.get({ spreadsheetId: SID, range: "Jerseys!A:A" });
console.log("Jerseys tab total data rows:", (after.data.values || []).length - 1);
