// Server only: the video files, in Cloudflare R2 (S3-compatible storage). The keys are secret: they are read here on
// the server from .env.local and never sent to the browser. The browser gets short-lived signed links instead:
// one to upload a file (for an admin), and one to play a video.
import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand, ListObjectsV2Command } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

const ACCOUNT = process.env.R2_ACCOUNT_ID || "";
const BUCKET = process.env.R2_BUCKET || "";
export const r2Ready = Boolean(ACCOUNT && BUCKET && process.env.R2_ACCESS_KEY_ID && process.env.R2_SECRET_ACCESS_KEY);
export const R2_NOT_READY = "The video storage is not connected yet: add the Cloudflare R2 keys to Platform/frontend/.env.local (see the README).";

const s3 = r2Ready ? new S3Client({
  region: "auto",
  endpoint: `https://${ACCOUNT}.r2.cloudflarestorage.com`,
  credentials: { accessKeyId: process.env.R2_ACCESS_KEY_ID, secretAccessKey: process.env.R2_SECRET_ACCESS_KEY },
}) : null;

function need() { if (!s3) throw new Error(R2_NOT_READY); }

// a link the browser uses to send one file (for 2 hours; big videos take time)
export async function uploadLink(key, contentType) {
  need();
  return getSignedUrl(s3, new PutObjectCommand({ Bucket: BUCKET, Key: key, ContentType: contentType }), { expiresIn: 2 * 3600 });
}

// A link that plays a video for 12 hours. The same link is given again until it has under 2 hours left, so that the
// lessons list does not change every few seconds (a new link would restart a video that is playing).
const links = new Map();                                   // key -> { url, until }
export async function playLinks(keys) {
  need();
  const now = Date.now();
  await Promise.all(keys.filter((k) => !(links.get(k)?.until > now + 2 * 3600e3)).map(async (k) => {
    const url = await getSignedUrl(s3, new GetObjectCommand({ Bucket: BUCKET, Key: k }), { expiresIn: 12 * 3600 });
    links.set(k, { url, until: now + 12 * 3600e3 });
  }));
  return Object.fromEntries(keys.map((k) => [k, links.get(k)?.url]).filter(([, u]) => u));
}

// The videos of the signed lessons that upload_lessons.mjs has put in R2 (Set of keys: lessons/<folder>/<version>.mp4),
// asked again at most once a minute.
let signed = { keys: new Set(), until: 0 };
export async function lessonFiles() {
  need();
  if (signed.until < Date.now()) {
    const keys = new Set();
    let ContinuationToken;
    do {
      const r = await s3.send(new ListObjectsV2Command({ Bucket: BUCKET, Prefix: "lessons/", ContinuationToken }));
      for (const o of r.Contents || []) keys.add(o.Key);
      ContinuationToken = r.NextContinuationToken;
    } while (ContinuationToken);
    signed = { keys, until: Date.now() + 60e3 };
  }
  return signed.keys;
}

export async function deleteFile(key) {
  need();
  await s3.send(new DeleteObjectCommand({ Bucket: BUCKET, Key: key }));
  links.delete(key);
}
