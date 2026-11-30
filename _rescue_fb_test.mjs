// _rescue_fb_test.mjs — can the Admin SDK still read Storage despite closed billing?
import fs from "node:fs";
import admin from "firebase-admin";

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
admin.initializeApp({
  credential: admin.credential.cert({
    projectId: "footjersey-9b9d0",
    clientEmail: env.FIREBASE_ADMIN_CLIENT_EMAIL,
    privateKey: env.FIREBASE_ADMIN_PRIVATE_KEY,
  }),
  storageBucket: "footjersey-9b9d0.firebasestorage.app",
});
const bucket = admin.storage().bucket();
try {
  const [files] = await bucket.getFiles({ prefix: "jerseys/", maxResults: 3 });
  console.log("LIST OK:", files.map((f) => f.name));
  if (files[0]) {
    const [buf] = await files[0].download();
    console.log("DOWNLOAD OK:", files[0].name, buf.length, "bytes");
  }
} catch (e) {
  console.log("FAILED:", e.message?.slice(0, 300));
}
