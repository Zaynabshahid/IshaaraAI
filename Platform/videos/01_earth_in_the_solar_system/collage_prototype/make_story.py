"""
Collage prototype, step 1: AJ signs the story of the YouTube video (the cartoon dialogue).

The story units S01 to S09 of video 1 were glossed in script/Glosses.json but never put into the lesson.
This script signs them, without changing the lesson, its script files or the pipeline:

  1. story_script/ holds copies of the glosses and a lesson file with only the story (English and Urdu
     captions), read by make_lesson.py in place of the files of video 1.
  2. Signs of the story that have no motion yet are downloaded from PSL.org.pk into the shared sign
     library (kept out of git), cut with the saved cut points of Trims.json (or found the same way
     trim_signs.py finds them), and read by read_motion.py.
  3. make_lesson.py renders the story; the result is Story.mp4 and Story_timing.json in this folder.

Then make_collage.py puts the story into the collage.

Usage (from this folder, with the Python of Platform/.venv):
  python make_story.py
"""
from __future__ import annotations

import json
import shutil
import subprocess
import sys
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
PIPELINE = HERE.parents[2] / "pipeline"
sys.path.insert(0, str(PIPELINE))
sys.dont_write_bytecode = True

import download_signs as dl                            # noqa: E402
import make_lesson as ml                               # noqa: E402
import paths                                           # noqa: E402
import trim_signs as tr                                # noqa: E402

SCRIPT = HERE / "story_script"
RECORD = HERE / "story_signs.json"                     # what this script downloaded and cut
EXTRA = {"HURRY": ("hurry", "nouns-general")}          # signs the story copy uses that the library does not list


class StoryVideo(paths.Video):
    """Video 1, but with the story script of this folder."""

    def __init__(self, name: str = paths.FIRST_VIDEO):
        super().__init__(name)
        self.script = SCRIPT


def sign_entries(glosses, rules, lex):
    def find(title, cat):
        for x in lex:
            if x["cat"] == cat and x["title"].strip().lower() == title.strip().lower():
                return x
        raise SystemExit(f"not in the dictionary: {title} / {cat}")
    table = {}
    for g, s in glosses["signs"].items():
        if s["status"] != "MISSING":
            table[g] = find(s["title"], s["cat"])
    for g, s in rules["signs"].items():
        table[g] = find(*s["entry"])
    for g, e in EXTRA.items():
        table[g] = find(*e)
    return table


def prepare_signs(segments) -> None:
    need = ml.needed_signs(segments)
    todo = [s for s in need if not (paths.MOTION / f"{s}.json").exists()]
    if not todo:
        return
    print(f"{len(todo)} signs of the story have no motion yet: {' '.join(todo)}", flush=True)
    sources = ml.read(paths.SIGNS / "Sources.json")
    trims = ml.read(paths.SIGNS / "Trims.json")
    table = sign_entries(ml.read(SCRIPT / "Glosses.json"), ml.read(paths.SIGNS / "Rules.json"),
                         ml.read(paths.SIGNS / "Dictionary.json"))
    record = json.loads(RECORD.read_text(encoding="utf-8")) if RECORD.exists() else {}
    ffmpeg = shutil.which("ffmpeg") or "ffmpeg"
    paths.SIGN_VIDEOS.mkdir(parents=True, exist_ok=True)
    for name in todo:
        video = paths.SIGN_VIDEOS / f"{name}.mp4"
        if not video.exists():
            if name in sources:
                url = sources[name]["video_url"]
            else:
                entry = table.get(name)
                if not entry:
                    raise SystemExit(f"no dictionary entry for {name}")
                found = dl.fetch(f"{dl.API}/concept/{entry['id']}/videos")["data"]["videos"]
                url = next(v["video_url"] for v in found if v.get("video_url"))
                time.sleep(dl.API_PAUSE)
            blob = dl.fetch(url, binary=True)
            if len(blob) < 10_000 or b"ftyp" not in blob[:64]:
                raise SystemExit(f"{name}: the download is not an mp4 file")
            video.write_bytes(blob)
            time.sleep(dl.FILE_PAUSE)
            # the dictionary video shows the sign twice: keep one performance, as trim_signs.py does
            cut = trims.get(name) or tr.analyse(video)
            tr.cut_file(video, cut, ffmpeg)
            record[name] = {"video_url": url, "start": cut["start"], "end": cut["end"],
                            "cut_points": "Trims.json" if name in trims else "found now", "flags": cut.get("flags", [])}
            RECORD.write_text(json.dumps(record, indent=1), encoding="utf-8")
            print(f"  {name}: downloaded and cut ({len(blob) // 1024} KB)", flush=True)
    subprocess.run([sys.executable, str(PIPELINE / "read_motion.py"), *todo], check=True, cwd=PIPELINE)


def main() -> int:
    paths.Video = StoryVideo
    lesson = ml.read(SCRIPT / "Lesson.json")
    segments = ml.build_plan(lesson, ml.read(SCRIPT / "Glosses.json"), ml.read(paths.SIGNS / "Rules.json"), None)
    prepare_signs(segments)
    sys.argv = [sys.argv[0], "--out", str(HERE), "--name", "Story"]
    return ml.main()


if __name__ == "__main__":
    sys.exit(main())
