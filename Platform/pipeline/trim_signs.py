"""
Keep only ONE performance of each dictionary sign.

PSL.org.pk videos run: fade in, rest, sign, rest, same sign again, rest, fade out.
We compare every frame with the signer's resting picture. Stretches that differ are
"signing". The longest rest between two signing stretches separates the two
performances, and we keep the first one.

Results go to library/signs/Trims.json. With --cut and an ffmpeg program, the video
file is replaced by the single performance (this also saves disk space). To get an
original back, delete the file and run download_signs.py again; it also clears the old
trim record, so the new copy gets trimmed.

Usage (from Platform/pipeline):
  python trim_signs.py                          # only work out the ranges
  python trim_signs.py --cut --ffmpeg PATH      # also cut the files
  python trim_signs.py --sheet OUTDIR           # pictures for checking by eye
"""
from __future__ import annotations

import argparse
import json
import subprocess
import sys
from pathlib import Path

import cv2
import numpy as np

import paths

BANK = paths.SIGNS
VIDEOS = paths.SIGN_VIDEOS
TRIMS = BANK / "Trims.json"

PIX = 22            # grey-level change that counts as "different from rest"
MIN_SEG = 0.20      # s, shorter blips are ignored
JOIN = 0.16         # s, rests shorter than this are part of the same movement
PAD_BEFORE, PAD_AFTER = 0.20, 0.16


def read_small(path: Path):
    cap = cv2.VideoCapture(str(path))
    fps = cap.get(cv2.CAP_PROP_FPS) or 25.0
    step = max(1, int(round(fps / 30)))          # very high frame rates are thinned
    frames, i = [], 0
    while True:
        if not cap.grab():
            break
        if i % step == 0:
            ok, f = cap.retrieve()
            if not ok:
                break
            frames.append(cv2.GaussianBlur(cv2.cvtColor(cv2.resize(f, (320, 180)), cv2.COLOR_BGR2GRAY), (5, 5), 0))
        i += 1
    cap.release()
    return np.array(frames), fps / step, i / fps


def segments(mask, fps):
    segs, i, n = [], 0, len(mask)
    while i < n:
        if mask[i]:
            j = i
            while j < n and mask[j]:
                j += 1
            segs.append([i, j])
            i = j
        else:
            i += 1
    joined = []
    for s in segs:
        if joined and s[0] - joined[-1][1] <= JOIN * fps:
            joined[-1][1] = s[1]
        else:
            joined.append(s)
    return [s for s in joined if s[1] - s[0] >= MIN_SEG * fps]


def analyse(path: Path) -> dict:
    f, fps, duration = read_small(path)
    n = len(f)
    corner = f[:, 4:40, 4:40].reshape(n, -1).mean(1)            # plain background: shows the fades
    lit = np.where(np.abs(corner - np.median(corner)) < max(3.0, 0.04 * np.median(corner)))[0]
    a, b = int(lit[0]), int(lit[-1]) + 1
    region = f[a:b, 18:180, 0:196].astype(np.int16)             # signer side only; picture and words are on the right
    # resting picture: the calm frames just after the fade-in and just before the fade-out
    k = max(2, int(0.25 * fps))
    refs = [np.median(region[:k], axis=0), np.median(region[-k:], axis=0)]
    d = np.min([(np.abs(region - r) > PIX).mean(axis=(1, 2)) for r in refs], axis=0)
    d = np.convolve(d, np.ones(3) / 3, mode="same")
    floor = np.percentile(d, 8)
    thr = floor + max(0.006, 0.18 * (np.percentile(d, 92) - floor))
    segs = segments(d > thr, fps)
    flags = []
    if not segs:
        return dict(start=round(a / fps, 2), end=round(b / fps, 2), duration=round(duration, 2), flags=["no movement found"])
    first, last = segs[0][0], segs[-1][1]
    gaps = [(segs[i + 1][0] - segs[i][1], i) for i in range(len(segs) - 1)]
    span = last - first
    # the rest between the two performances is the longest gap near the middle
    mid = [(g, i) for g, i in gaps if 0.25 <= ((segs[i][1] + segs[i + 1][0]) / 2 - first) / span <= 0.75]
    if mid:
        _, i = max(mid)
        s1, e1, s2, e2 = first, segs[i][1], segs[i + 1][0], last
    else:   # no clear rest: cut at the calmest moment near the middle
        lo, hi = first + int(0.35 * span), first + int(0.65 * span)
        cut = lo + int(np.argmin(d[lo:hi])) if hi > lo else first + span // 2
        s1, e1, s2, e2 = first, cut, cut, last
        flags.append("no clear rest between the two performances")
    l1, l2 = (e1 - s1) / fps, (e2 - s2) / fps
    if not 0.65 <= l1 / max(l2, 1e-3) <= 1.55:
        flags.append(f"the two performances differ in length ({l1:.1f} s and {l2:.1f} s)")
    if l1 < 0.5:
        flags.append("very short performance")
    start = max(a + s1 - PAD_BEFORE * fps, a - 0.25 * fps, 0)    # may reach a little into the fade-in
    end = a + e1 + PAD_AFTER * fps
    if mid:
        end = min(end, a + (e1 + s2) / 2)
    return dict(start=round(float(start) / fps, 2), end=round(float(end) / fps, 2), duration=round(duration, 2),
                second_start=round((a + s2) / fps, 2), second_end=round((a + e2) / fps, 2), flags=flags)


def cut_file(path: Path, t: dict, ffmpeg: str) -> None:
    cap = cv2.VideoCapture(str(path))
    fps = cap.get(cv2.CAP_PROP_FPS)
    cap.release()
    vf = "scale=-2:'min(720,ih)'" + (",fps=30" if fps > 31 else "")
    tmp = path.with_name(path.stem + ".cut.mp4")
    subprocess.run([ffmpeg, "-y", "-loglevel", "error", "-ss", str(t["start"]), "-i", str(path),
                    "-t", str(round(t["end"] - t["start"], 2)), "-vf", vf, "-an",
                    "-c:v", "libx264", "-crf", "21", "-preset", "medium", "-pix_fmt", "yuv420p",
                    "-movflags", "+faststart", str(tmp)], check=True)
    c = cv2.VideoCapture(str(tmp))
    ok = c.read()[0]
    c.release()
    if not ok:
        raise RuntimeError("cut file cannot be read")
    tmp.replace(path)


def sheets(trims: dict, out: Path) -> None:
    """One row per sign: 9 frames spread over the kept range."""
    out.mkdir(parents=True, exist_ok=True)
    rows, page = [], 1
    names = sorted(trims)
    for n, name in enumerate(names, 1):
        t = trims[name]
        cap = cv2.VideoCapture(str(VIDEOS / f"{name}.mp4"))
        a, b = (0.0, t["end"] - t["start"]) if t.get("cut") else (t["start"], t["end"])
        tiles = []
        for i in range(9):
            cap.set(cv2.CAP_PROP_POS_MSEC, 1000 * (a + (b - a) * (i + 0.4) / 9))
            ok, fr = cap.read()
            tiles.append(cv2.resize(fr, (213, 120)) if ok else np.zeros((120, 213, 3), np.uint8))
        lab = np.zeros((120, 150, 3), np.uint8)
        cv2.putText(lab, name[:17], (3, 50), 0, 0.42, (255, 255, 255), 1)
        cv2.putText(lab, f"{b - a:.1f}s" + (" CHECK" if t["flags"] else ""), (3, 75), 0, 0.42,
                    (0, 165, 255) if t["flags"] else (160, 160, 160), 1)
        rows.append(np.hstack([lab] + tiles))
        if len(rows) == 12 or n == len(names):
            cv2.imwrite(str(out / f"sheet_{page:02d}.jpg"), np.vstack([np.vstack([r, np.full((2, r.shape[1], 3), 255, np.uint8)]) for r in rows]))
            rows, page = [], page + 1


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--cut", action="store_true")
    ap.add_argument("--ffmpeg", default="ffmpeg")
    ap.add_argument("--sheet", type=Path)
    args = ap.parse_args()
    trims = json.loads(TRIMS.read_text(encoding="utf-8")) if TRIMS.exists() else {}
    overrides_file = BANK / "Trim_Fixes.json"       # hand corrections: {"SIGN": [start, end]}
    overrides = json.loads(overrides_file.read_text(encoding="utf-8")) if overrides_file.exists() else {}
    for path in sorted(VIDEOS.glob("*.mp4")):
        name = path.stem
        if name.endswith(".cut") or trims.get(name, {}).get("cut"):
            continue
        t = analyse(path)
        if name in overrides:
            t.update(start=overrides[name][0], end=overrides[name][1], flags=[], hand_set=True)
        if args.cut:
            cut_file(path, t, args.ffmpeg)
            t["cut"] = True
        trims[name] = t
        TRIMS.write_text(json.dumps(trims, indent=1), encoding="utf-8")
        print(f"{name:20} keep {t['start']:5.2f} to {t['end']:5.2f} of {t['duration']:5.2f} s  {'; '.join(t['flags'])}", flush=True)
    TRIMS.write_text(json.dumps(trims, indent=1), encoding="utf-8")
    flagged = [k for k, v in trims.items() if v["flags"]]
    print(f"\n{len(trims)} signs; {len(flagged)} to check: {' '.join(flagged)}")
    if args.sheet:
        sheets(trims, args.sheet)
    return 0


if __name__ == "__main__":
    sys.exit(main())
