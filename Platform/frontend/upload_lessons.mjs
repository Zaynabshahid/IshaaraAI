// Puts the videos of the signed lessons in Cloudflare R2, so that they play on the website online (Vercel). Only for
// lessons whose owners (the YouTube channels and FESF) have given permission: everyone can watch them there.
// For every lesson in data/lessons.json it sends the version the website shows (AJ beside the original video, or AJ
// alone where that is not made) to lessons/<folder>/<version>.mp4. A video already there with the same size is skipped.
//
// Usage (from this folder):
//   node --env-file=.env.local upload_lessons.mjs                        every lesson
//   node --env-file=.env.local upload_lessons.mjs 02_topic_name          one lesson
//   node --env-file=.env.local upload_lessons.mjs --remove 02_topic_name takes a lesson's videos off the website online
import fs from "node:fs";
import path from "node:path";
import { S3Client, PutObjectCommand, HeadObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";

const PROJECT = path.resolve(import.meta.dirname, "..", "..");
const { R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET: Bucket } = process.env;
if (!(R2_ACCOUNT_ID && R2_ACCESS_KEY_ID && R2_SECRET_ACCESS_KEY && Bucket)) {
  console.error("The R2 keys are missing. Run: node --env-file=.env.local upload_lessons.mjs");
  process.exit(1);
}
const s3 = new S3Client({
  region: "auto",
  endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: { accessKeyId: R2_ACCESS_KEY_ID, secretAccessKey: R2_SECRET_ACCESS_KEY },
});

const args = process.argv.slice(2);
const remove = args.includes("--remove");
const only = args.filter((a) => a !== "--remove");
const lessons = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, "data", "lessons.json"), "utf8"));
const unknown = only.filter((f) => !lessons.some((l) => l.folder === f));
if (unknown.length || (remove && !only.length)) {
  console.error(unknown.length ? `No such lesson: ${unknown.join(", ")}` : "Say which lesson to remove.");
  process.exit(1);
}

for (const lesson of lessons.filter((l) => !only.length || only.includes(l.folder))) {
  if (remove) {
    for (const v of ["collage", "psl"]) await s3.send(new DeleteObjectCommand({ Bucket, Key: `lessons/${lesson.folder}/${v}.mp4` }));
    console.log(`${lesson.title}: removed`);
    continue;
  }
  const version = ["collage", "psl"].find((v) => lesson.versions?.[v]?.src);
  if (!version) { console.log(`${lesson.title}: no video made yet`); continue; }
  const file = path.join(PROJECT, decodeURIComponent(lesson.versions[version].src).replace(/^\/media\//, ""));
  if (!fs.existsSync(file)) { console.log(`${lesson.title}: the video is not on this computer (${file})`); process.exitCode = 1; continue; }
  const Key = `lessons/${lesson.folder}/${version}.mp4`;
  const { size } = fs.statSync(file);
  const there = await s3.send(new HeadObjectCommand({ Bucket, Key })).catch((e) => {
    if (e.$metadata?.httpStatusCode === 404) return null;
    throw e;
  });
  if (there?.ContentLength === size) { console.log(`${lesson.title}: already there`); continue; }
  console.log(`${lesson.title}: sending ${Math.round(size / 1e6)} MB…`);
  await s3.send(new PutObjectCommand({ Bucket, Key, Body: fs.createReadStream(file), ContentLength: size, ContentType: "video/mp4" }));
  console.log(`${lesson.title}: done`);
}
