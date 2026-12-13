"""
Step 3: build the complete lesson video.

  1. Read the lesson (script/Lesson.json) and the sign sequence (script/Glosses.json, library/signs/Rules.json).
  2. Draw the caption pages with a headless browser, so that Urdu is shaped correctly.
  3. Animate and render AJ in Blender.
  4. Put the pictures of the lesson video, the captions, the sign strip and AJ together.
  5. Save the video in the output folder of the video, for example output/Earth_Lesson.mp4.

Usage (from Platform/pipeline):
  python make_lesson.py                              # video 1, full length
  python make_lesson.py --video 02_topic_name        # another video
  python make_lesson.py --only C04 C26               # a short test, saved with _test in the name
"""
from __future__ import annotations

import argparse
import html
import json
import os
import shutil
import subprocess
import sys
import tempfile
from functools import lru_cache
from multiprocessing import Pool
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

import paths

SCRIPTS = paths.PIPELINE
FPS = 30
W, H = 1920, 1080
VIDEO_BOX = (24, 92, 1040, 585)                        # x, y, width, height
STRIP_BOX = (24, 940, 1040, 108)
AVATAR_BOX = (1080, 80, 840, 1000)
FADE = 10                                              # frames to fade from one segment into the next
QUESTION_WORDS = {"WHY", "WHAT", "HOW", "WHEN"}


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


# ---------------------------------------------------------------- the plan: what AJ does in every segment
def expand(unit, rules, asked):
    """Turn the gloss line of one unit into avatar actions and the words shown in the sign strip.
    asked: extra signs of this unit that are signed as a question."""
    items, chips = [], []

    def add(token, new_clause):
        if token.startswith("FS:"):
            word = token[3:]
            chips.append({"text": word, "spell": True})
            items.append({"type": "spell", "word": word, "disp": len(chips) - 1, "clause": new_clause})
            return True
        if items and items[-1].get("sign") == token:
            return False                               # the same sign twice in a row adds nothing
        chips.append({"text": token.replace("-", " ")})
        question = token in QUESTION_WORDS or token in asked
        items.append({"type": "sign", "sign": token, "disp": len(chips) - 1, "clause": new_clause, "question": question})
        return True

    previous = ""
    for number, clause in enumerate(unit["gloss_line"].split("|")):
        new_clause = number > 0
        for token in clause.split():
            used = False
            if token.startswith("IX:"):                # point at the place of the thing just named
                items.append({"type": "point", "target": token[3:], "disp": len(chips) - 1, "clause": new_clause})
                used = True
            elif token == "NOT":                       # said with a head shake over the sign before it
                chips.append({"text": "NOT"})
                items[-1].update(negate=True, not_disp=len(chips) - 1)
            elif token == "SIDE":
                chips.append({"text": "SIDE"})
                items.append({"type": "point", "target": "otherside" if previous == "OTHER" else "side",
                              "disp": len(chips) - 1, "clause": new_clause})
                used = True
            elif token.startswith("CL:"):              # replaced by dictionary signs, see library/signs/Rules.json
                for t in rules["classifiers"][token]:
                    used = add(t, new_clause and not used) or used
            elif token not in rules["skip"]:
                used = add(token, new_clause)
            if used:
                new_clause = False
            previous = token
    return items, chips


def build_plan(lesson, glosses, rules, only):
    units = {u["id"]: u for u in glosses["units"]}
    segments = []
    for seg in lesson["segments"]:
        if only and seg["id"] not in only:
            continue
        seg = dict(seg)
        if seg.get("card"):
            if seg.get("gloss_line"):                  # a card written like a sentence (it may fingerspell or use NOT)
                seg["items"], seg["chips"] = expand(seg, rules, [])
            else:
                seg["items"] = [{"type": "sign", "sign": s, "disp": i} for i, s in enumerate(seg["signs"])]
                seg["chips"] = [{"text": s.replace("-", " ")} for s in seg["signs"]]
            seg["min_seconds"] = 7.0 if seg.get("credits") else 4.0
        else:
            seg["items"], seg["chips"] = expand(units[seg["id"]], rules, lesson.get("question_signs", {}).get(seg["id"], []))
            seg["min_seconds"] = seg["video"][1] - seg["video"][0] + 1.2
        segments.append(seg)
    return segments


def needed_signs(segments):
    names = []
    for seg in segments:
        for item in seg["items"]:
            if item["type"] == "sign":
                names.append(item["sign"])
            elif item["type"] == "spell":
                names += [f"LETTER-{c}" for c in item["word"]]
    return list(dict.fromkeys(names))


# ---------------------------------------------------------------- caption pages
PAGE = """<!doctype html><html><head><meta charset="utf-8"><style>
html,body{{margin:0;padding:0;width:1920px;height:1080px;overflow:hidden;background:#f3efe6;
 font-family:"Segoe UI",Arial,"Geeza Pro","Noto Nastaliq Urdu",sans-serif;color:#1f2d36}}
div{{position:absolute;box-sizing:border-box}}
.head{{left:0;top:0;width:1920px;height:76px;background:#0f5257;color:#fff}}
.title{{left:28px;top:13px;font-size:34px;font-weight:700;white-space:nowrap}}
.part{{left:560px;top:20px;width:800px;text-align:center;font-size:28px;color:#fbe3a6;white-space:nowrap}}
.grade{{right:28px;top:21px;font-size:26px;white-space:nowrap}}
.side{{left:1080px;top:80px;width:840px;height:1000px;background:#9db3cf}}
.video{{left:24px;top:92px;width:1040px;height:585px;background:#000}}
.caption{{left:24px;top:689px;width:1040px;height:243px;background:#fff;border-radius:14px;overflow:hidden}}
.caption .in{{position:static;padding:10px 26px}}
.en{{position:static;font-weight:600;line-height:1.32}}
.ur{{position:static;direction:rtl;text-align:right;color:#0f5257;line-height:1.75;margin-top:4px}}
.credit{{left:28px;top:1054px;font-size:15px;color:#5d6a72;white-space:nowrap}}
.card{{left:24px;top:92px;width:1040px;height:840px;background:#fff;border-radius:18px;text-align:center;
 display:flex;flex-direction:column;justify-content:center;align-items:center;padding:30px 60px}}
.card p{{margin:10px 0}}
</style></head><body>
<div class="head"><div class="title">{heading}</div><div class="part">{part}</div><div class="grade">{grade}</div></div>
<div class="side"></div>
{body}
<div class="credit">Pictures: {pictures}. Signs: Pakistan Sign Language dictionary, psl.org.pk (FESF). Draft, not yet checked by a PSL signer.</div>
<script>
const box=document.querySelector('.caption'); if(box){{const en=box.querySelector('.en'),ur=box.querySelector('.ur');
let s=33; do{{en.style.fontSize=s+'px';ur.style.fontSize=s+'px';s--}}while(box.querySelector('.in').scrollHeight>243&&s>20)}}
</script></body></html>"""


def page_html(lesson, seg):
    e = html.escape
    if seg.get("card"):
        lines = [f'<p style="font-size:68px;font-weight:700;color:#0f5257">{e(seg["title"])}</p>',
                 f'<p dir="rtl" style="font-size:52px;color:#d9603b;line-height:1.8">{e(seg["title_ur"])}</p>',
                 f'<p style="font-size:34px">{e(seg["text"])}</p>',
                 f'<p dir="rtl" style="font-size:32px;line-height:1.8;color:#0f5257">{e(seg["text_ur"])}</p>']
        if seg.get("note"):
            lines.append(f'<p style="font-size:30px;margin-top:40px;font-weight:600">{e(seg["note"])}</p>')
        if seg.get("credits"):
            lines.append('<p style="font-size:21px;color:#5d6a72;margin-top:24px;line-height:1.6">'
                         f"Lesson pictures: {e(lesson['pictures_credit'])}, YouTube.<br>"
                         "Signs: Pakistan Sign Language dictionary, psl.org.pk, Family Educational Services Foundation.<br>"
                         "Avatar: AJ from Mixamo.</p>")
        body = f'<div class="card">{"".join(lines)}</div>'
        part = ""
    else:
        body = ('<div class="video"></div><div class="caption"><div class="in">'
                f'<div class="en">{e(seg["en"])}</div><div class="ur" lang="ur">{e(seg["ur"])}</div></div></div>')
        part = e(seg["part"])
    return PAGE.format(heading=e(lesson["heading"]), grade=e(lesson["grade"]), part=part, body=body,
                       pictures=e(lesson["pictures_credit"]))


def draw_pages(lesson, segments, work):
    browser = paths.browser_program()
    for n, seg in enumerate(segments):
        src, png = work / f"page{n:02d}.html", work / f"page{n:02d}.png"
        src.write_text(page_html(lesson, seg), encoding="utf-8")
        subprocess.run([browser, "--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1",
                        f"--user-data-dir={work / 'browser'}", f"--window-size={W},{H}", f"--screenshot={png}",
                        src.as_uri()], check=True, capture_output=True, timeout=120)
        assert png.exists(), f"page not drawn: {png}"


# ---------------------------------------------------------------- the sign strip
@lru_cache(maxsize=None)
def font(size, bold=False):
    return ImageFont.truetype(paths.font_file(bold), size)


def strip(chips, current, letter):
    _, _, width, height = STRIP_BOX
    img = Image.new("RGB", (width, height), (243, 239, 230))
    draw = ImageDraw.Draw(img)
    f = font(24, True)
    pages, row, x = [[]], 0, 0
    for i, chip in enumerate(chips):
        text = " ".join(chip["text"]) if chip.get("spell") else chip["text"]
        w = int(draw.textlength(text, font=f)) + 26
        if x + w > width:
            x, row = 0, row + 1
            if row == 2:
                pages.append([])
                row = 0
        pages[-1].append((i, chip, text, x, row, w))
        x += w + 8
    page = next((p for p in pages if any(i == current for i, *_ in p)), pages[-1] if current >= len(chips) else pages[0])
    for i, chip, text, x, row, w in page:
        y = 6 + row * 52
        if i == current:
            fill, ink, edge = (217, 96, 59), (255, 255, 255), (217, 96, 59)
        elif i < current:
            fill, ink, edge = (209, 228, 228), (15, 82, 87), (209, 228, 228)
        else:
            fill, ink, edge = (255, 255, 255), (105, 118, 126), (205, 199, 186)
        draw.rounded_rectangle([x, y, x + w - 1, y + 42], radius=10, fill=fill, outline=edge, width=2)
        if chip.get("spell") and i == current and letter >= 0:
            cx = x + 13
            for k, ch in enumerate(chip["text"]):
                cw = draw.textlength(ch, font=f)
                if k == letter:
                    draw.rounded_rectangle([cx - 4, y + 5, cx + cw + 4, y + 38], radius=6, fill=(255, 255, 255))
                draw.text((cx, y + 5), ch, font=f, fill=(217, 96, 59) if k == letter else (255, 255, 255))
                cx += cw + draw.textlength(" ", font=f)
        else:
            draw.text((x + 13, y + 5), text, font=f, fill=ink)
    return cv2.cvtColor(np.array(img), cv2.COLOR_RGB2BGR)


# ---------------------------------------------------------------- composing the frames (one process per segment)
class Pictures:
    """The piece of the lesson video for one segment, read forwards so that little memory is needed."""

    def __init__(self, source, start, end):
        self.cap = cv2.VideoCapture(source)
        self.fps = self.cap.get(cv2.CAP_PROP_FPS)
        self.cap.set(cv2.CAP_PROP_POS_FRAMES, round(start * self.fps))
        self.count = int((end - start) * self.fps) + 1
        self.at, self.picture = -1, None

    def get(self, index):
        index = min(index, self.count - 1)             # after the last frame the picture holds
        while self.at < index:
            ok, f = self.cap.read()
            if not ok:
                self.count = self.at + 1
                break
            self.at += 1
            if self.at >= index:
                self.picture = cv2.resize(f, VIDEO_BOX[2:], interpolation=cv2.INTER_CUBIC)
        return self.picture


def compose_segment(job):
    work, source, n, segments, timeline, ranges = job
    work = Path(work)
    total = len(timeline)
    cache = {}

    def frame(i):
        k_seg = timeline[i]["seg"]
        if k_seg not in cache:
            seg = segments[k_seg]
            cache[k_seg] = (cv2.imread(str(work / f"page{k_seg:02d}.png")),
                            None if seg.get("card") else Pictures(source, *seg["video"]), {})
        page, video, strips = cache[k_seg]
        canvas = page.copy()
        k = i - ranges[k_seg][0]
        if video:
            x, y, w, h = VIDEO_BOX
            canvas[y:y + h, x:x + w] = video.get(int(max(0, k - 9) / FPS * video.fps))     # plays, then holds
        step = timeline[i]
        key = (step["disp"], step["letter"])
        if key not in strips:
            strips[key] = strip(segments[k_seg]["chips"], *key)
        x, y, w, h = STRIP_BOX
        canvas[y:y + h, x:x + w] = strips[key]
        x, y, w, h = AVATAR_BOX
        avatar = cv2.imread(str(work / "avatar" / f"f{i + 1:05d}.jpg"))
        canvas[y:y + h, x:x + w] = avatar
        cv2.rectangle(canvas, (0, 76), (int(W * (i + 1) / total), 79), (59, 96, 217), -1)    # lesson progress
        return canvas

    start, end = ranges[n]
    before = frame(start - 1) if start > 0 else None
    for i in range(start, end):
        canvas = frame(i)
        k = i - start
        if before is not None and k < FADE:
            a = (k + 1) / (FADE + 1)
            if segments[n].get("card") or segments[n - 1].get("card"):
                # to or from a title card: the left side fades out to plain paper, then the new page fades in
                new = a > 0.5
                part = (canvas if new else before)[80:H, 0:AVATAR_BOX[0]]
                paper = np.full_like(part, (230, 239, 243))
                s = abs(a - 0.5) * 2
                canvas[80:H, 0:AVATAR_BOX[0]] = cv2.addWeighted(part, s, paper, 1 - s, 0)
            else:                       # between two sentences only the picture cross fades, so text never overlaps
                x, y, w, h = VIDEO_BOX
                canvas[y:y + h, x:x + w] = cv2.addWeighted(canvas[y:y + h, x:x + w], a, before[y:y + h, x:x + w], 1 - a, 0)
        cv2.imwrite(str(work / "pages" / f"c{i + 1:05d}.jpg"), canvas, [cv2.IMWRITE_JPEG_QUALITY, 93])
    return n


def blender(args, log):
    cmd = [paths.blender_program(), "-b", str(paths.AVATAR), "--python-exit-code", "1", "--python", str(SCRIPTS / "animate_aj.py"),
           "--", *args]
    return subprocess.Popen(cmd, stdout=log, stderr=subprocess.STDOUT)


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--only", nargs="*", help="segment ids, for a short test")
    ap.add_argument("--name", help="file name of the video; default is file_name in Lesson.json")
    ap.add_argument("--out", type=Path, help="save somewhere else than the output folder of the video")
    paths.add_video_option(ap)
    ap.add_argument("--parallel", type=int, default=2, help="Blender processes used for rendering")
    ap.add_argument("--work", type=Path, help="keep temporary files in this folder")
    args = ap.parse_args()
    sys.dont_write_bytecode = True

    video = paths.Video(args.video)
    lesson = read(video.script / "Lesson.json")
    name = args.name or lesson.get("file_name", video.name) + ("_test" if args.only else "")   # a test never replaces the lesson
    out = args.out or video.output
    source = video.source / "Source.mp4"
    segments = build_plan(lesson, read(video.script / "Glosses.json"), read(paths.SIGNS / "Rules.json"), args.only)
    if not source.exists():
        raise SystemExit(f"{source} is missing: download the lesson video named in the README of {video.name} to that name")
    missing = [s for s in needed_signs(segments) if not (paths.MOTION / f"{s}.json").exists()]
    if missing:
        subprocess.run([sys.executable, str(SCRIPTS / "read_motion.py"), *missing], check=True)

    work = args.work or Path(tempfile.mkdtemp(prefix="lesson_"))
    for sub in ("avatar", "pages"):
        (work / sub).mkdir(parents=True, exist_ok=True)
    try:
        (work / "plan.json").write_text(json.dumps({"segments": segments}, ensure_ascii=False), encoding="utf-8")
        print("drawing caption pages", flush=True)
        draw_pages(lesson, segments, work)
        print("rendering AJ", flush=True)
        logs = [open(work / f"blender{k}.log", "w", encoding="utf-8", errors="replace") for k in range(args.parallel)]
        runs = [blender(["--plan", str(work / "plan.json"), "--frames", str(work / "avatar"), "--size",
                         str(AVATAR_BOX[2]), str(AVATAR_BOX[3]), "--part", str(k), str(args.parallel)], logs[k])
                for k in range(args.parallel)]
        codes = [r.wait() for r in runs]
        for f in logs:
            f.close()
        if any(codes):
            print((work / f"blender{codes.index(next(c for c in codes if c))}.log").read_text(errors="replace")[-3000:])
            return 1
        timeline = read(work / "avatar" / "timeline.json")
        absent = [i for i in range(len(timeline)) if not (work / "avatar" / f"f{i + 1:05d}.jpg").exists()]
        if absent:
            print(f"{len(absent)} avatar frames are missing")
            return 1
        ranges = {}
        for i, step in enumerate(timeline):
            s = ranges.setdefault(step["seg"], [i, i + 1])
            s[1] = i + 1
        print(f"composing {len(timeline)} frames ({len(timeline) / FPS / 60:.1f} minutes)", flush=True)
        jobs = [(str(work), str(source), n, segments, timeline, ranges) for n in ranges]
        with Pool(min(3, os.cpu_count() or 2)) as pool:
            for _ in pool.imap_unordered(compose_segment, jobs):
                pass
        print("encoding the video", flush=True)
        out.mkdir(parents=True, exist_ok=True)
        subprocess.run([paths.blender_program(), "-b", "--factory-startup", "--python-exit-code", "1", "--python",
                        str(SCRIPTS / "compress.py"), "--", str(work / "pages"), str(out / f"{name}.mp4"), "LOW"],
                       check=True, capture_output=True)
        starts = [{"segment": segments[n]["id"], "start_seconds": round(r[0] / FPS, 1),
                   "seconds": round((r[1] - r[0]) / FPS, 1)} for n, r in sorted(ranges.items())]
        (out / f"{name}_timing.json").write_text(json.dumps(starts, indent=1), encoding="utf-8")
    finally:
        if not args.work:
            shutil.rmtree(work, ignore_errors=True)
    print(f"made {out / (name + '.mp4')}  ({len(timeline) / FPS / 60:.1f} minutes)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
