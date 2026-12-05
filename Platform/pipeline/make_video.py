"""
Step 3 - render AJ signing and put the real signer next to him.

Does the whole job for a list of signs: reads motion (if not done yet), animates and
renders AJ in Blender, and writes into the tests folder of a video
  tests/<name>.blend   open in Blender and press Space to watch
  tests/<name>.mp4     signer on the left, AJ on the right

Usage (from Platform/pipeline):
  python make_video.py --name Test5 --lesson 5
  python make_video.py --name Space SUN MOON EARTH ROTATE ECLIPSE
  python make_video.py --video 02_topic_name --name Check --lesson 5
"""
from __future__ import annotations

import argparse
import json
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

import cv2
import numpy as np

import paths

SCRIPTS = paths.PIPELINE
FPS = 30
W, H, TOP, BOTTOM = 1540, 840, 48, 72
LEFT_W = 820                                          # signer side of the 1280 x 720 dictionary video


def text(img, s, x, y, scale=0.7, colour=(40, 40, 40), thick=1):
    cv2.putText(img, s, (x, y), cv2.FONT_HERSHEY_SIMPLEX, scale, colour, thick, cv2.LINE_AA)


class Clip:
    def __init__(self, name):
        cap = cv2.VideoCapture(str(paths.SIGN_VIDEOS / f"{name}.mp4"))
        self.fps = cap.get(cv2.CAP_PROP_FPS)
        self.frames = []
        while True:
            ok, f = cap.read()
            if not ok:
                break
            f = cv2.resize(f, (1280, 720))
            self.frames.append(f[:, :LEFT_W])
        cap.release()

    def at(self, t):
        return self.frames[min(len(self.frames) - 1, max(0, round(t * self.fps)))]


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("signs", nargs="*")
    ap.add_argument("--lesson", type=int)
    ap.add_argument("--name", required=True)
    paths.add_video_option(ap)
    args = ap.parse_args()
    video_folder = paths.Video(args.video)
    out = video_folder.tests
    sys.dont_write_bytecode = True
    names = list(args.signs)
    if args.lesson:
        order = json.loads((video_folder.script / "Order.json").read_text(encoding="utf-8"))
        names += list(dict.fromkeys(k for u in order if u["tier"] == "CORE" for k in u["clips"]))[: args.lesson]
    if not names:
        ap.error("give sign names or --lesson N")

    if any(not (paths.MOTION / f"{s}.json").exists() for s in names):
        subprocess.run([sys.executable, str(SCRIPTS / "read_motion.py"), *names], check=True)

    out.mkdir(exist_ok=True)
    work = Path(tempfile.mkdtemp(prefix="aj_frames_"))
    try:
        r = subprocess.run([paths.blender_program(), "-b", str(paths.AVATAR), "--python-exit-code", "1", "--python",
                            str(SCRIPTS / "animate_aj.py"), "--", "--signs", *names,
                            "--blend", str(out / f"{args.name}.blend"), "--frames", str(work)],
                           capture_output=True, text=True, errors="replace")
        if r.returncode:
            print(r.stdout[-3000:], r.stderr[-3000:])
            return 1
        timeline = json.loads((work / "timeline.json").read_text(encoding="utf-8"))
        sources = json.loads((paths.SIGNS / "Sources.json").read_text(encoding="utf-8"))
        clips = {s: Clip(s) for s in names}
        raw = work / "raw.mp4"                         # large; Blender compresses it afterwards
        video = cv2.VideoWriter(str(raw), cv2.VideoWriter_fourcc(*"avc1"), FPS, (W, H))
        if not video.isOpened():                      # some OpenCV builds (e.g. on a Mac) have no H.264 writer
            video = cv2.VideoWriter(str(raw), cv2.VideoWriter_fourcc(*"mp4v"), FPS, (W, H))
        if not video.isOpened():
            raise RuntimeError("cannot open the video writer")
        shown = (names[0], 0.0)                       # while AJ rests, the signer's last picture is kept
        for i, step in enumerate(timeline):
            if step["clip"]:
                shown = (step["clip"], step["t"])
            page = np.full((H, W, 3), 245, np.uint8)
            page[TOP:TOP + 720, :LEFT_W] = clips[shown[0]].at(shown[1])
            page[TOP:TOP + 720, LEFT_W:] = cv2.imread(str(work / f"f{i + 1:05d}.jpg"))
            text(page, "Signer: PSL dictionary, psl.org.pk (FESF)", 16, 32)
            text(page, "AJ, our avatar (test render, not reviewed by a PSL signer)", LEFT_W + 16, 32, 0.62)
            x = 16
            for n, s in enumerate(names):
                now = s == step["sign"]
                label = f"{n + 1}. {s}"
                width = cv2.getTextSize(label, cv2.FONT_HERSHEY_SIMPLEX, 0.85, 2)[0][0]
                if now:
                    cv2.rectangle(page, (x - 8, H - 56), (x + width + 8, H - 18), (87, 82, 15), -1)
                text(page, label, x, H - 28, 0.85, (255, 255, 255) if now else (110, 110, 110), 2)
                x += width + 34
            title = sources[step["sign"]]["dictionary_title"] if step["sign"] in sources else ""
            if title and title.lower().replace(" ", "-") != step["sign"].lower():
                text(page, f"dictionary entry used: {title}", W - 420, H - 28, 0.6, (110, 110, 110))
            video.write(page)
        video.release()
        subprocess.run([paths.blender_program(), "-b", "--factory-startup", "--python-exit-code", "1", "--python",
                        str(SCRIPTS / "compress.py"), "--", str(raw), str(out / f"{args.name}.mp4")],
                       check=True, capture_output=True)
    finally:
        shutil.rmtree(work, ignore_errors=True)
    print(f"made {out / (args.name + '.mp4')}  ({len(timeline) / FPS:.1f} s) and {args.name}.blend")
    return 0


if __name__ == "__main__":
    sys.exit(main())
