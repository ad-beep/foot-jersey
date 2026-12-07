// Server-only: looks a discount code up in the DiscountCodes sheet and checks
// it is still usable. Used by checkout routes that need the real discount.
import { google } from 'googleapis';
import { getAdminDb } from './firebase-admin';
import type { CodeDiscount } from './order-pricing';

const RANGE = 'DiscountCodes!A:I';

function getSheetsAuth() {
  const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const rawKey = process.env.GOOGLE_PRIVATE_KEY;
  if (!email || !rawKey) throw new Error('Missing Google credentials env vars');
  return new google.auth.GoogleAuth({
    credentials: { client_email: email, private_key: rawKey.replace(/\\n/g, '\n') },
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  });
}

/**
 * Returns the code's discount terms if it exists, is active, has not expired
 * and has uses left; otherwise null. Throws on configuration / network errors
 * so callers can tell "invalid code" apart from "couldn't check".
 */
export async function lookupDiscountCode(rawCode: string): Promise<CodeDiscount | null> {
  const code = rawCode.toUpperCase().trim();
  if (!code) return null;

  const spreadsheetId = process.env.GOOGLE_SHEETS_SPREADSHEET_ID;
  if (!spreadsheetId) throw new Error('GOOGLE_SHEETS_SPREADSHEET_ID not set');

  const sheets = google.sheets({ version: 'v4', auth: getSheetsAuth() });
  const res = await sheets.spreadsheets.values.get({ spreadsheetId, range: RANGE });
  const rows = res.data.values ?? [];
  const row = rows.find((r, i) => i > 0 && r[0]?.toUpperCase().trim() === code);
  if (!row) return null;

  // Columns: code, type, value, min_order, max_uses, current_uses, expiry_date, is_active, created_at
  const maxUses = parseInt(row[4]) || 0;
  const sheetsUses = parseInt(row[5]) || 0;
  const expiryDate = row[6];
  const isActive = row[7]?.toLowerCase() !== 'false';

  // Firestore holds the atomic usage count; fall back to the sheet's count.
  let firestoreUses = 0;
  try {
    const snap = await getAdminDb().collection('discountUsage').doc(code).get();
    if (snap.exists) firestoreUses = (snap.data()?.count as number) || 0;
  } catch { /* use the sheet count */ }
  const currentUses = Math.max(sheetsUses, firestoreUses);

  if (!isActive) return null;
  if (expiryDate && new Date(expiryDate) < new Date()) return null;
  if (maxUses > 0 && currentUses >= maxUses) return null;

  return {
    type: row[1],
    value: parseFloat(row[2]) || 0,
    minOrder: parseFloat(row[3]) || 0,
  };
}
