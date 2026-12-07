// _upload_sjy.mjs — upload catalog-sjy images to Firebase Storage.
// Run from foot-jersey/:  node _upload_sjy.mjs [--limit N]
// Resumable: keeps catalog-tools/catalog-sjy/uploads.json (id -> public URL).
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { initializeApp, cert } from "firebase-admin/app";
import { getStorage } from "firebase-admin/storage";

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
const BUCKET = env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET;

initializeApp({
  credential: cert({
    projectId: "footjersey-9b9d0",
    clientEmail: env.FIREBASE_ADMIN_CLIENT_EMAIL,
    privateKey: env.FIREBASE_ADMIN_PRIVATE_KEY,
  }),
  storageBucket: BUCKET,
});
const bucket = getStorage().bucket();

const SJY = path.resolve("../catalog-tools/catalog-sjy");
const IMG = path.join(SJY, "img");
const OUT = path.join(SJY, "uploads.json");

const args = process.argv.slice(2);
const li = args.indexOf("--limit");
const LIMIT = li >= 0 ? parseInt(args[li + 1], 10) : Infinity;

const uploads = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, "utf8")) : {};
const files = fs.readdirSync(IMG).filter((f) => /^\d+\.webp$/.test(f));
console.log(`${files.length} local images, ${Object.keys(uploads).length} already uploaded`);

let done = 0, failed = 0, n = 0;
const queue = files.filter((f) => !uploads[f.replace(".webp", "")]).slice(0, LIMIT);
console.log(`uploading ${queue.length} files...`);

async function worker(items) {
  for (const f of items) {
    const id = f.replace(".webp", "");
    const dest = `jerseys-sjy/${f}`;
    const token = crypto.randomUUID();
    try {
      await bucket.upload(path.join(IMG, f), {
        destination: dest,
        metadata: {
          contentType: "image/webp",
          cacheControl: "public, max-age=31536000, immutable",
          metadata: { firebaseStorageDownloadTokens: token },
        },
      });
      uploads[id] = `https://firebasestorage.googleapis.com/v0/b/${BUCKET}/o/${encodeURIComponent(dest)}?alt=media&token=${token}`;
      done++;
    } catch (e) {
      failed++;
      if (failed <= 5) console.log("FAIL", f, e.message);
    }
    if (++n % 200 === 0) {
      fs.writeFileSync(OUT, JSON.stringify(uploads));
      console.log(`  ${n}/${queue.length} (ok ${done}, failed ${failed})`);
    }
  }
}
const CONC = 8;
const buckets = Array.from({ length: CONC }, (_, i) => queue.filter((_, j) => j % CONC === i));
await Promise.all(buckets.map(worker));
fs.writeFileSync(OUT, JSON.stringify(uploads));
console.log(`Done. uploaded ${done}, failed ${failed}, total mapped ${Object.keys(uploads).length}`);
if (queue.length && done) console.log("sample URL:", uploads[queue[0].replace(".webp", "")]);
