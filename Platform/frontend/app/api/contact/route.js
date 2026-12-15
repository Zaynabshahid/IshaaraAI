// Messages from the Contact us page, kept for the team in data/messages.json until the backend is built. The file is
// kept out of git, because messages hold people's names and emails.
import fs from "node:fs";
import path from "node:path";

export const dynamic = "force-dynamic";

const FILE = path.join(process.cwd(), "data", "messages.json");   // npm runs in Platform/frontend
const KEEP = 1000;

const clean = (value, max) => String(value || "").replace(/\s+$/g, "").slice(0, max);

export async function POST(request) {
  let body;
  try { body = await request.json(); } catch { return Response.json({ error: "The message could not be read." }, { status: 400 }); }
  const message = {
    sent_at: new Date().toISOString(),
    name: clean(body.name, 80).trim(),
    email: clean(body.email, 120).trim(),
    topic: clean(body.topic, 80).trim(),
    message: clean(body.message, 1500).trim(),
  };
  if (!message.name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(message.email) || message.message.length < 10) {
    return Response.json({ error: "Please fill in your name, your email and your message." }, { status: 400 });
  }
  let all = [];
  try { all = JSON.parse(fs.readFileSync(FILE, "utf8")); } catch { /* the first message */ }
  all.push(message);
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  fs.writeFileSync(FILE, JSON.stringify(all.slice(-KEEP), null, 1) + "\n");
  return Response.json({ ok: true });
}
