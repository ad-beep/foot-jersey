/**
 * import-goatlab-catalog.js
 *
 * Replaces the entire "Jerseys" sheet with the GoatLab supplier catalog
 * export, re-hosting every image on Firebase Storage first so the site
 * never depends on goatlab.online staying up or keeping the catalog access
 * it granted.
 *
 * Phases (run in order, each resumable/idempotent on its own):
 *   node scripts/import-goatlab-catalog.js dry-run        → build rows, print a summary, write nothing
 *   node scripts/import-goatlab-catalog.js backup         → duplicate the Jerseys sheet as a dated backup tab
 *   node scripts/import-goatlab-catalog.js upload-images  → upload local images to Firebase Storage, save url map
 *   node scripts/import-goatlab-catalog.js write           → clear + write the new rows (needs the url map)
 *
 * Source files (not part of the repo):
 *   <Downloads>/footjersey-catalog.json   — GoatLab's WooCommerce product export
 *   <Downloads>/images/<filename>         — the actual image files it references
 */

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env.local') });

const fs = require('fs');
const os = require('os');
const { google } = require('googleapis');

const SPREADSHEET_ID = process.env.GOOGLE_SHEETS_SPREADSHEET_ID;
const CLIENT_EMAIL    = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
const PRIVATE_KEY     = process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n');
const BUCKET           = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET;
const SHEET_NAME       = 'Jerseys';

const DOWNLOADS_DIR = path.join(os.homedir(), 'Downloads');
const CATALOG_JSON  = path.join(DOWNLOADS_DIR, 'footjersey-catalog.json');
const IMAGES_DIR    = path.join(DOWNLOADS_DIR, 'images');
const URL_MAP_FILE  = path.join(__dirname, 'goatlab-image-map.json');
const PROGRESS_FILE = path.join(__dirname, 'goatlab-upload-progress.json');
const ROWS_OUT_FILE = path.join(__dirname, 'goatlab-rows-preview.json');

const CURRENT_SEASON = '2025/26';

// ─── Category → league mapping ───────────────────────────────────────────────

const LEAGUE_CATEGORY_MAP = {
  'ליגה אנגלית': 'england',
  'ליגה ספרדית': 'spain',
  'ליגה איטלקית': 'italy',
  'ליגה גרמנית': 'germany',
  'ליגה צרפתית': 'france',
  'נבחרות': 'national_teams',
  'בעולם': 'rest_of_world',
  'מסביב לעולם': 'rest_of_world',
};

// Categories that are NOT leagues and should never be read as one.
const NON_LEAGUE_CATEGORIES = new Set([
  'רטרו', 'ספיישל', 'ילדים', 'סטייל', 'מיסטרי בוקס', 'מונדיאל 2026',
]);

// National teams that GoatLab's own categories sometimes mis-file as the
// generic "בעולם" (rest of world) bucket instead of "נבחרות" — found by
// checking every recognized country against the region category it's
// actually filed under (verified data-driven, see import PR notes). Right
// now this is just Argentina (24/24 of its products say "בעולם", never
// "נבחרות" — every other country checked is consistent), but the override
// is name-based so it covers any other country filed the same way.
const COUNTRY_FORCE_NATIONAL_TEAMS = new Set(['ארגנטינה']);

// Known alternate spellings GoatLab uses inconsistently across its own
// catalog (e.g. "ביירן מינכן" vs "באיירן מינכן" for Bayern Munich).
const CATEGORY_SPELLING_ALIASES = { 'ביירן מינכן': 'באיירן מינכן' };

function categoryNames(product) {
  return (product.categories || []).map((c) => CATEGORY_SPELLING_ALIASES[c.name] || c.name);
}

function deriveLeagueFromCategories(product) {
  const names = categoryNames(product);
  if (names.some((n) => COUNTRY_FORCE_NATIONAL_TEAMS.has(n))) return 'national_teams';
  for (const name of names) {
    if (LEAGUE_CATEGORY_MAP[name]) return LEAGUE_CATEGORY_MAP[name];
  }
  return null;
}

/** Build club/country-name -> league from products that DO have a league category, for fallback use on the ones that don't (mostly kids-only-categorized products). */
function buildClubLeagueFallback(products) {
  const map = new Map();
  for (const p of products) {
    const league = deriveLeagueFromCategories(p);
    if (!league) continue;
    for (const name of categoryNames(p)) {
      if (LEAGUE_CATEGORY_MAP[name] || NON_LEAGUE_CATEGORIES.has(name)) continue;
      if (!map.has(name)) map.set(name, league);
    }
  }
  return map;
}

function deriveLeague(product, clubFallback) {
  const direct = deriveLeagueFromCategories(product);
  if (direct) return direct;
  for (const name of categoryNames(product)) {
    if (clubFallback.has(name)) return clubFallback.get(name);
  }
  // Last resort: does the team name contain any known club/country name?
  // Longest name first — otherwise "אינטר" (Inter Milan) would wrongly match
  // inside "אינטר מיאמי" (Inter Miami) before the more specific name is tried.
  let name = product.name;
  for (const [alias, canonical] of Object.entries(CATEGORY_SPELLING_ALIASES)) {
    name = name.replace(alias, canonical);
  }
  const byLengthDesc = Array.from(clubFallback.entries()).sort((a, b) => b[0].length - a[0].length);
  for (const [club, league] of byLengthDesc) {
    if (name.includes(club)) return league;
  }
  return 'rest_of_world';
}

// ─── Season extraction + century normalization ───────────────────────────────
// Mirrors src/lib/utils.ts normalizeSeason() exactly — see that file for why.

function normalizeSeason(raw) {
  const season = (raw || '').trim();
  if (!season) return season;
  const parts = season.split('/');
  if (parts.length !== 2) return season;
  const [p1, p2] = parts;
  if (!/^\d+$/.test(p1) || !/^\d+$/.test(p2)) return season;
  const yy = p1.slice(-2);
  const century = parseInt(yy, 10) >= 50 ? '19' : '20';
  const fixedP1 = `${century}${yy}`;
  const fixedP2 = p2.length > 2 ? p2.slice(-2) : p2.padStart(2, '0');
  return `${fixedP1}/${fixedP2}`;
}

function extractSeason(name) {
  let m = name.match(/\b(19\d{2}|20\d{2})\/(\d{2,4})\b/);
  if (m) return normalizeSeason(m[0]);
  m = name.match(/\b(\d{2})\/(\d{2})\b/);
  if (m) return normalizeSeason(m[0]);
  m = name.match(/\b(19\d{2}|20\d{2})\b/);
  if (m) return m[0];
  return CURRENT_SEASON; // only the one "Real Madrid Yellow Dragon" special has no season at all
}

// ─── Type derivation (priority matches existing catalog convention:
// a special-edition product stays "special" even if it's built on a retro cut) ──

function deriveType(product) {
  const names = new Set(categoryNames(product));
  if (names.has('ספיישל')) return 'special';
  if (names.has('רטרו')) return 'retro';
  if (names.has('ילדים')) return 'kids';
  return 'regular';
}

// ─── Tags ─────────────────────────────────────────────────────────────────────

function deriveTags(product) {
  const names = new Set();
  categoryNames(product).forEach((n) => names.add(n));
  (product.tags || []).forEach((t) => names.add(t.name));
  names.delete('חולצה'); // "shirt" — present on almost every product, adds no search value
  return Array.from(names);
}

// ─── Sizes ────────────────────────────────────────────────────────────────────

function deriveSizes(product) {
  const sizeAttr = (product.attributes || []).find((a) => a.name === 'מידה');
  if (!sizeAttr) return 'S,M,L,XL,XXL';
  return sizeAttr.terms.map((t) => t.name).join(',');
}

// ─── Image filename helpers ───────────────────────────────────────────────────

function originalFilename(image) {
  return image.original_filename || path.basename(new URL(image.src).pathname);
}

// ─── Build sheet rows (pure — no network) ────────────────────────────────────

function buildRows(products, clubFallback, imageUrlMap) {
  const rows = [];
  const warnings = [];

  for (const p of products) {
    const league = deriveLeague(p, clubFallback);
    const season = extractSeason(p.name);
    const type = deriveType(p);
    const tags = deriveTags(p);
    const sizes = deriveSizes(p);
    const price = String(parseFloat(p.prices?.price) || 0);

    const images = p.images || [];
    const hostedUrls = images.map((img) => imageUrlMap[originalFilename(img)] || null);
    if (hostedUrls.some((u) => !u)) {
      warnings.push(`product ${p.id} "${p.name}" has an image with no uploaded URL yet`);
    }
    let mainImage = '';
    const extraImages = [];
    for (const u of hostedUrls) {
      if (!u) continue;
      if (!mainImage) mainImage = u;
      else extraImages.push(u);
    }

    const fullTags = [...tags];
    if (extraImages.length > 0) fullTags.push(`images:${extraImages.join(',')}`);

    rows.push([
      `gl-${p.id}`,
      p.name,
      league,
      season,
      type,
      fullTags.join('|'),
      mainImage,
      sizes,
      price,
      new Date().toISOString().slice(0, 10),
    ]);
  }

  return { rows, warnings };
}

// ─── Google auth (shared by Sheets + Storage, same service account) ─────────

async function getGoogleAuthClient() {
  const auth = new google.auth.GoogleAuth({
    credentials: { client_email: CLIENT_EMAIL, private_key: PRIVATE_KEY },
    scopes: [
      'https://www.googleapis.com/auth/spreadsheets',
      'https://www.googleapis.com/auth/devstorage.read_write',
    ],
  });
  return auth.getClient();
}

// ─── Phase: dry-run ───────────────────────────────────────────────────────────

async function loadProducts() {
  const all = JSON.parse(fs.readFileSync(CATALOG_JSON, 'utf-8'));
  return all.filter((p) => p.id !== 6606 && !(p.categories || []).some((c) => c.name === 'מיסטרי בוקס'));
}

async function dryRun() {
  const products = await loadProducts();
  const clubFallback = buildClubLeagueFallback(products);
  const imageMap = fs.existsSync(URL_MAP_FILE) ? JSON.parse(fs.readFileSync(URL_MAP_FILE, 'utf-8')) : {};

  const { rows, warnings } = buildRows(products, clubFallback, imageMap);

  console.log(`Products: ${products.length}`);
  console.log(`Image URL map entries available: ${Object.keys(imageMap).length}`);
  console.log(`Rows with a missing image URL (expected until upload-images runs): ${warnings.length}`);

  const leagueCounts = {};
  const typeCounts = {};
  rows.forEach((r) => {
    leagueCounts[r[2]] = (leagueCounts[r[2]] || 0) + 1;
    typeCounts[r[4]] = (typeCounts[r[4]] || 0) + 1;
  });
  console.log('League breakdown:', leagueCounts);
  console.log('Type breakdown:', typeCounts);

  const unresolvedLeague = rows.filter((r) => !r[2]);
  console.log('Rows with no league at all:', unresolvedLeague.length);

  fs.writeFileSync(ROWS_OUT_FILE, JSON.stringify(rows, null, 2));
  console.log(`\nFull row preview written to ${ROWS_OUT_FILE}`);
  console.log('\nFirst 3 rows:');
  rows.slice(0, 3).forEach((r) => console.log(JSON.stringify(r)));
}

// ─── Phase: backup ────────────────────────────────────────────────────────────

async function backupSheet() {
  const authClient = await getGoogleAuthClient();
  const sheets = google.sheets({ version: 'v4', auth: authClient });

  const meta = await sheets.spreadsheets.get({ spreadsheetId: SPREADSHEET_ID });
  const jerseysSheet = meta.data.sheets.find((s) => s.properties.title === SHEET_NAME);
  if (!jerseysSheet) throw new Error(`Sheet "${SHEET_NAME}" not found`);

  const dateStr = new Date().toISOString().slice(0, 10);
  const backupTitle = `Jerseys_backup_${dateStr}_pre-goatlab`;

  const existing = meta.data.sheets.find((s) => s.properties.title === backupTitle);
  if (existing) {
    console.log(`Backup "${backupTitle}" already exists — skipping.`);
    return;
  }

  await sheets.spreadsheets.batchUpdate({
    spreadsheetId: SPREADSHEET_ID,
    requestBody: {
      requests: [
        {
          duplicateSheet: {
            sourceSheetId: jerseysSheet.properties.sheetId,
            newSheetName: backupTitle,
          },
        },
      ],
    },
  });

  console.log(`Backed up current "${SHEET_NAME}" sheet as "${backupTitle}".`);
}

// ─── Phase: upload images ─────────────────────────────────────────────────────

function loadProgress() {
  if (fs.existsSync(PROGRESS_FILE)) return JSON.parse(fs.readFileSync(PROGRESS_FILE, 'utf-8'));
  return {};
}
function saveProgress(map) {
  fs.writeFileSync(PROGRESS_FILE, JSON.stringify(map, null, 2));
}

function contentTypeFromExt(ext) {
  const map = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif' };
  return map[ext.toLowerCase()] || 'image/jpeg';
}

async function uploadOneImage(token, localPath, objectPath) {
  const buffer = fs.readFileSync(localPath);
  const ext = path.extname(localPath).slice(1) || 'jpg';
  const uploadUrl =
    `https://storage.googleapis.com/upload/storage/v1/b/${encodeURIComponent(BUCKET)}/o` +
    `?uploadType=media&name=${encodeURIComponent(objectPath)}`;

  const res = await fetch(uploadUrl, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': contentTypeFromExt(ext),
      'Content-Length': String(buffer.length),
    },
    body: buffer,
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Upload failed ${res.status}: ${body}`);
  }
  return `https://firebasestorage.googleapis.com/v0/b/${BUCKET}/o/${encodeURIComponent(objectPath)}?alt=media`;
}

async function uploadImages() {
  if (!BUCKET) throw new Error('NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET not set');
  const products = await loadProducts();

  // Every distinct filename referenced, across all products (dedupe — some
  // images are reused, no need to upload twice).
  const filenames = new Set();
  for (const p of products) {
    for (const img of p.images || []) filenames.add(originalFilename(img));
  }
  console.log(`Distinct image files referenced: ${filenames.size}`);

  const authClient = await getGoogleAuthClient();
  const progress = loadProgress();
  let uploaded = 0, skipped = 0, failed = 0, missing = 0;
  const total = filenames.size;
  let i = 0;

  for (const filename of filenames) {
    i++;
    if (progress[filename]) { skipped++; continue; }

    const localPath = path.join(IMAGES_DIR, filename);
    if (!fs.existsSync(localPath)) {
      missing++;
      console.warn(`  MISSING local file: ${filename}`);
      continue;
    }

    try {
      const { token } = await authClient.getAccessToken();
      const objectPath = `goatlab/${filename}`;
      const url = await uploadOneImage(token, localPath, objectPath);
      progress[filename] = url;
      uploaded++;
      if (uploaded % 25 === 0) saveProgress(progress);
      process.stdout.write(`\r  ${i}/${total} (uploaded ${uploaded}, skipped ${skipped}, failed ${failed}, missing ${missing})`);
    } catch (err) {
      failed++;
      console.error(`\n  FAILED ${filename}: ${err.message}`);
    }
  }

  saveProgress(progress);
  fs.writeFileSync(URL_MAP_FILE, JSON.stringify(progress, null, 2));
  console.log(`\nDone. uploaded=${uploaded} skipped=${skipped} failed=${failed} missing=${missing}`);
  console.log(`URL map (${Object.keys(progress).length} entries) saved to ${URL_MAP_FILE}`);
}

// ─── Phase: write to sheet ─────────────────────────────────────────────────────

async function writeSheet() {
  if (!fs.existsSync(URL_MAP_FILE)) throw new Error('Run upload-images first — no image URL map found.');
  const products = await loadProducts();
  const clubFallback = buildClubLeagueFallback(products);
  const imageMap = JSON.parse(fs.readFileSync(URL_MAP_FILE, 'utf-8'));

  const { rows, warnings } = buildRows(products, clubFallback, imageMap);
  if (warnings.length > 0) {
    console.warn(`${warnings.length} rows are missing at least one image URL (main image still present unless logged below):`);
    warnings.slice(0, 20).forEach((w) => console.warn('  ' + w));
  }
  const noMainImage = rows.filter((r) => !r[6]);
  if (noMainImage.length > 0) {
    throw new Error(`${noMainImage.length} rows have NO main image at all — fix upload-images before writing. Example: ${JSON.stringify(noMainImage[0])}`);
  }

  const header = ['id', 'team_name', 'league', 'season', 'type', 'tags', 'image_url', 'available_sizes', 'price', 'date_added'];

  const authClient = await getGoogleAuthClient();
  const sheets = google.sheets({ version: 'v4', auth: authClient });

  console.log(`Clearing "${SHEET_NAME}"...`);
  await sheets.spreadsheets.values.clear({ spreadsheetId: SPREADSHEET_ID, range: `${SHEET_NAME}!A:J` });

  console.log(`Writing ${rows.length} rows...`);
  const result = await sheets.spreadsheets.values.update({
    spreadsheetId: SPREADSHEET_ID,
    range: `${SHEET_NAME}!A1`,
    valueInputOption: 'RAW',
    requestBody: { values: [header, ...rows] },
  });

  console.log(`Updated ${result.data.updatedRows} rows (including header). Done.`);
}

// ─── Main ──────────────────────────────────────────────────────────────────────

const phase = process.argv[2];

(async () => {
  if (phase === 'dry-run') await dryRun();
  else if (phase === 'backup') await backupSheet();
  else if (phase === 'upload-images') await uploadImages();
  else if (phase === 'write') await writeSheet();
  else {
    console.error('Usage: node scripts/import-goatlab-catalog.js <dry-run|backup|upload-images|write>');
    process.exit(1);
  }
})().catch((err) => {
  console.error('\nError:', err.message);
  process.exit(1);
});
