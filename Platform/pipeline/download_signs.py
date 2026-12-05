"""
Add the signs of a lesson to the shared sign library, from the PSL.org.pk dictionary.

  1. Read the gloss sequence of one video and library/signs/Rules.json.
  2. Work out which dictionary videos are needed (word signs and fingerspelling letters).
  3. Download each one once (slowly, and skipping files already present).
  4. Write Sources.csv / Sources.json in the library (source of every video) and
     script/Order.json in the video folder (for every unit, the ordered list of signs).

The sign library is shared by all lesson videos, so a sign is downloaded only once.
A gloss that already points to a different dictionary entry is not replaced unless
--replace is given.

The videos are copyright Family Educational Services Foundation (FESF). They are kept
out of git. Do not redistribute them. Ask FESF for permission before showing or publishing.

Usage (from Platform/pipeline):
  python download_signs.py                          # video 1, download in lesson order
  python download_signs.py --video 02_topic_name    # another video
  python download_signs.py --dry-run                # only list what is needed
"""
from __future__ import annotations

import argparse
import csv
import datetime as dt
import json
import re
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

import paths

BANK = paths.SIGNS
VIDEOS = paths.SIGN_VIDEOS
API = "https://admin.psl.org.pk/api"
HEADERS = {"User-Agent": "Mozilla/5.0", "Accept": "application/json"}
API_PAUSE, FILE_PAUSE = 2.5, 1.0   # seconds; the site rate-limits fast clients
ATTRIBUTION = "Pakistan Sign Language dictionary, psl.org.pk, (c) Family Educational Services Foundation (FESF)"


def fetch(url: str, binary: bool = False, tries: int = 6):
    for n in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=HEADERS), timeout=90) as r:
                data = r.read()
            return data if binary else json.loads(data)
        except urllib.error.HTTPError as e:
            if e.code != 429 or n == tries - 1:
                raise
            wait = int(e.headers.get("Retry-After") or 30 * (n + 1))
            print(f"    site asked us to slow down, waiting {wait} s", flush=True)
            time.sleep(wait)
        except (urllib.error.URLError, TimeoutError):
            if n == tries - 1:
                raise
            time.sleep(5 * (n + 1))


def safe(name: str) -> str:
    return re.sub(r"[^A-Z0-9-]+", "-", name.upper()).strip("-")


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--replace", action="store_true", help="allow a gloss to move to a different dictionary entry")
    paths.add_video_option(ap)
    args = ap.parse_args()
    video = paths.Video(args.video)

    lesson = json.loads((video.script / "Glosses.json").read_text(encoding="utf-8"))
    mp = json.loads((BANK / "Rules.json").read_text(encoding="utf-8"))
    lex = json.loads((BANK / "Dictionary.json").read_text(encoding="utf-8"))

    def find(title: str, cat: str) -> dict:
        for x in lex:
            if x["cat"] == cat and x["title"].strip() == title:
                return x
        for x in lex:
            if x["cat"] == cat and x["title"].strip().lower() == title.lower():
                return x
        raise SystemExit(f"not in dictionary list: {title} / {cat}")

    # gloss -> (dictionary entry, status, note)
    table = {}
    for g, s in lesson["signs"].items():
        if s["status"] != "MISSING":
            table[g] = (find(s["title"], s["cat"]), s["status"], s["note"])
    for g, s in mp["signs"].items():
        table[g] = (find(*s["entry"]), s["status"], s.get("note", ""))
    for g, e in mp["extra_downloads"].items():
        table[g] = (find(*e), "SUBSTITUTE", "Alternative for the signer to choose from.")

    def letter(ch: str) -> str:
        key = f"LETTER-{ch}"
        table.setdefault(key, (find(ch, "english-alphabet"), "FOUND", "Fingerspelling letter."))
        return key

    unresolved = []

    def expand(tok: str) -> list[str]:
        if tok.startswith("IX:") or tok in mp["skip"]:
            return []                                  # done by the avatar, or dropped
        if tok.startswith("CL:"):
            return [k for t in mp["classifiers"][tok] for k in expand(t)]
        if tok.startswith("FS:"):
            return [letter(c) for c in tok[3:] if c.isalpha()]
        if tok not in table:
            unresolved.append(tok)
            return []
        return [tok]

    playlist = []
    for u in lesson["units"]:
        keys = []
        for t in u["glosses"]:
            for k in expand(t):
                if not keys or keys[-1] != k or k.startswith("LETTER-"):   # no accidental doubles
                    keys.append(k)
        playlist.append({"id": u["id"], "tier": u["tier"],
                         "start_sec": u["start_sec"], "end_sec": u["end_sec"],
                         "caption_en": u["spoken_en"], "caption_ur": u["caption_ur"],
                         "clips": keys})
    if unresolved:
        raise SystemExit("no video and no rule for: " + ", ".join(sorted(set(unresolved))))

    needed = list(dict.fromkeys(
        [k for tier in ("CORE", "STORY") for u in playlist if u["tier"] == tier for k in u["clips"]]
        + list(mp["extra_downloads"])))
    print(f"videos needed: {len(needed)}")
    if args.dry_run:
        print(" ".join(needed))
        return 0

    VIDEOS.mkdir(parents=True, exist_ok=True)
    mf = BANK / "Sources.json"
    manifest = json.loads(mf.read_text(encoding="utf-8")) if mf.exists() else {}
    failed = []

    def save():
        mf.write_text(json.dumps(manifest, ensure_ascii=False, indent=1), encoding="utf-8")

    for i, key in enumerate(needed, 1):
        e, status, note = table[key]
        path = VIDEOS / f"{safe(key)}.mp4"
        old = manifest.get(key)
        if old and old["concept_id"] == e["id"] and path.exists():
            old.update(status=status, note=note)
            old.pop("demo", None)
            continue
        if old and old["concept_id"] != e["id"] and not args.replace:
            failed.append((key, f"library has '{old['dictionary_title']}', this video asks for '{e['title']}'. "
                                "Use another gloss name, or --replace"))
            continue
        try:
            d = fetch(f"{API}/concept/{e['id']}/videos")["data"]
            time.sleep(API_PAUSE)
            vids = [v for v in d["videos"] if v.get("video_url")]
            if not vids:
                raise ValueError("entry has no video")
            blob = fetch(vids[0]["video_url"], binary=True)
            if len(blob) < 10_000 or b"ftyp" not in blob[:64]:
                raise ValueError("download is not an mp4 file")
            part = path.with_suffix(".part")
            part.write_bytes(blob)
            part.replace(path)
            trims_file = BANK / "Trims.json"           # a fresh copy has both performances again
            if trims_file.exists():
                trims = json.loads(trims_file.read_text(encoding="utf-8"))
                if trims.pop(path.stem, None) is not None:
                    trims_file.write_text(json.dumps(trims, indent=1), encoding="utf-8")
            if old and old["concept_id"] != e["id"]:
                (paths.MOTION / f"{path.stem}.json").unlink(missing_ok=True)     # read again from the new video
            time.sleep(FILE_PAUSE)
        except Exception as ex:  # keep going, report at the end
            failed.append((key, str(ex)[:120]))
            print(f"[{i}/{len(needed)}] {key}: FAILED {ex}", flush=True)
            continue
        manifest[key] = {"gloss": key, "file": f"videos/{path.name}", "dictionary_title": e["title"],
                         "urdu": e["urdu"], "category": e["cat"], "concept_id": e["id"], "status": status,
                         "note": note, "variants_on_site": len(vids),
                         "source_page": e["url"], "video_url": vids[0]["video_url"],
                         "bytes": len(blob), "downloaded": dt.date.today().isoformat(), "attribution": ATTRIBUTION}
        save()
        print(f"[{i}/{len(needed)}] {key} <- {e['title']} ({len(blob)//1024} KB)", flush=True)

    save()
    for u in playlist:
        u["missing"] = [k for k in u["clips"] if k not in manifest]
    (video.script / "Order.json").write_text(json.dumps(playlist, ensure_ascii=False, indent=1), encoding="utf-8")
    cols = ["gloss", "dictionary_title", "urdu", "category", "status", "file", "note", "source_page"]
    with (BANK / "Sources.csv").open("w", newline="", encoding="utf-8-sig") as f:
        w = csv.DictWriter(f, fieldnames=cols, extrasaction="ignore")
        w.writeheader()
        w.writerows(manifest[k] for k in sorted(manifest))
    have = sum(k in manifest for k in needed)
    print(f"\ndownloaded {have} of {needed.__len__()}; failed {len(failed)}")
    for k, why in failed:
        print("  ", k, why)
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
