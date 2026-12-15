"""
Writes data/lessons.json, the playlist of the website, from the lesson video folders.

For every folder in Platform/videos it reads script/Lesson.json and the timing files made by make_lesson.py and
make_collage.py, and finds the two videos of the lesson:
  the PSL lesson                 output/<file_name>.mp4 (or the project folder, where video 1 was kept)
  the lesson with the YouTube    output/<file_name>_Collage.mp4 (or the collage_prototype folder of the video)
The website plays the videos from where they are, through its /media/ address (app/media/[...path]/route.js); they
are not copied (they show YouTube videos and the PSL dictionary's signs, which are not ours to share). A lesson
without its videos is listed as "not made yet".

Usage (from this folder):  python3 build_site.py      then  npm run dev  and open http://localhost:3000
"""
from __future__ import annotations

import json
import os
import shutil
import subprocess
import sys
from pathlib import Path
from urllib.parse import quote

HERE = Path(__file__).resolve().parent
PLATFORM = HERE.parent
PROJECT = PLATFORM.parent


def seconds(video: Path) -> float | None:
    ffprobe = shutil.which("ffprobe")
    if not ffprobe:
        return None
    r = subprocess.run([ffprobe, "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(video)],
                       capture_output=True, text=True)
    try:
        return round(float(r.stdout), 1)
    except ValueError:
        return None


def first(*places: Path) -> Path | None:
    return next((p for p in places if p.exists()), None)


def version(video: Path | None, timing: Path | None) -> dict | None:
    if not video:
        return None
    starts = {}
    if timing and timing.exists():
        starts = {t["segment"]: t["start_seconds"] for t in json.loads(timing.read_text(encoding="utf-8"))}
    return {"src": "/media/" + quote(Path(os.path.relpath(video, PROJECT)).as_posix()), "seconds": seconds(video),
            "starts": starts}


def lesson_entry(folder: Path, number: int) -> dict | None:
    lesson_file = folder / "script" / "Lesson.json"
    if not lesson_file.exists():
        return None
    lesson = json.loads(lesson_file.read_text(encoding="utf-8"))
    name = lesson.get("file_name", "Lesson")
    out, proto = folder / "output", folder / "collage_prototype"
    psl = first(out / f"{name}.mp4", PROJECT / f"{name}.mp4")
    collage = first(out / f"{name}_Collage.mp4", proto / f"{name}_Collage.mp4")
    sources = lesson.get("sources") or [{"channel": lesson.get("pictures_credit", ""), "title": "", "url": ""}]
    if not lesson.get("sources"):                      # video 1: the YouTube video named in Glosses.json
        glosses = json.loads((folder / "script" / "Glosses.json").read_text(encoding="utf-8"))
        url = glosses.get("source_video")
        sources[0]["url"] = url[0] if isinstance(url, list) else url
        titles = out / "collage" / "titles.json"
        if titles.exists():
            sources[0]["title"] = json.loads(titles.read_text(encoding="utf-8")).get(sources[0]["url"], "")
    parts = []
    for s in lesson["segments"]:
        parts.append({"id": s["id"], "card": bool(s.get("card")), "part": s.get("part") or "",
                      "title": s.get("title", ""), "en": s.get("en") or s.get("text", ""),
                      "ur": s.get("ur") or s.get("text_ur", "")})
    return {
        "number": number,
        "folder": folder.name,
        "title": lesson["heading"],
        "grade": lesson.get("grade", ""),
        "sources": [{"channel": s.get("channel", ""), "title": s.get("title", ""), "url": s.get("url", "")} for s in sources],
        "sentences": sum(not p["card"] for p in parts),
        "parts": parts,
        "versions": {
            "psl": version(psl, first(out / f"{name}_timing.json")),
            "collage": version(collage, collage.with_name(collage.stem + "_timing.json") if collage else None),
        },
    }


def main() -> int:
    lessons = []
    for n, folder in enumerate(sorted(p for p in (PLATFORM / "videos").iterdir() if p.is_dir()), 1):
        entry = lesson_entry(folder, n)
        if entry:
            lessons.append(entry)
            found = [k for k, v in entry["versions"].items() if v]
            print(f"{n:02d} {entry['title']}: {', '.join(found) or 'no videos yet'}")
    out = HERE / "data" / "lessons.json"
    out.parent.mkdir(exist_ok=True)
    out.write_text(json.dumps(lessons, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"wrote data/lessons.json ({len(lessons)} lessons)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
