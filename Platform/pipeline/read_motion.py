"""
Step 1 - read hands, face and body from sign videos and clean the data.

Uses the MediaPipe reader and cleaning functions in extract_motion.py and
postprocess.py (first written for the prototype), with the models in library/models.
Writes one file per sign: library/motion/<SIGN>.json

Usage (from Platform/pipeline):
  python read_motion.py SUN MOON EARTH      # only these signs
  python read_motion.py --lesson 5          # the first 5 different signs of video 1 (or --video NAME)
  python read_motion.py --all               # every sign video
Signs already done are skipped.
"""
from __future__ import annotations

import argparse
import json
import sys
import time
from pathlib import Path

import numpy as np

import extract_motion as ex
import paths
import postprocess as pp

VIDEOS = paths.SIGN_VIDEOS
OUT = paths.MOTION
ACTIVE_RISE = 0.10                   # sign is 'active' while a wrist is this many metres above its resting height


def lesson_signs(video: str) -> list[str]:
    order = json.loads((paths.Video(video).script / "Order.json").read_text(encoding="utf-8"))
    core = [u for u in order if u["tier"] == "CORE"]
    return list(dict.fromkeys(k for u in core for k in u["clips"]))


def clean(d: dict, name: str) -> dict:
    frames, n = d["frames"], d["frame_count"]
    pose_w, pv = pp.stack(frames, "pose_w", slice(None), 33 * 4)
    pose_w = pose_w.reshape(n, 33, 4)[:, :, :3].reshape(n, 99)
    pose_w, pv2, _, _ = pp.fill_and_smooth(pose_w, pv)
    pw = pose_w.reshape(n, 33, 3)
    for k in (11, 12, 23, 24):                                    # calm shoulders and hips
        pw[:, k] = pp.gaussian_filter1d(pw[:, k], pp.TORSO_SIGMA, axis=0, mode="nearest")

    # where each body point appears in the picture, converted to metres using the shoulder width. These are more
    # accurate than the 3D estimate for heights and sideways positions, especially around the face
    pose_i, _ = pp.stack(frames, "pose", slice(None), 33 * 4)
    xy = pose_i.reshape(n, 33, 4)[:, :, :2] * [d["width"], d["height"]]
    px = np.linalg.norm(xy[:, 11] - xy[:, 12], axis=1)[pv]
    metres = np.linalg.norm(pw[:, 11] - pw[:, 12], axis=1)[pv]
    img = (xy * np.median(metres / px)).reshape(n, 66)
    img, _, _, _ = pp.fill_and_smooth(img, pv)

    # when is the signer signing? a wrist clearly above where it rests (start and end of each clip are rest)
    up = np.stack([-pw[:, 15, 1], -pw[:, 16, 1]], axis=1)         # height of left and right wrist
    k = min(4, n)
    rest = np.minimum(np.median(up[:k], axis=0), np.median(up[-k:], axis=0))
    act = np.where((up - rest).max(axis=1) > ACTIVE_RISE)[0]
    fps = d["fps"]
    a0, a1 = (max(0, act[0] - 3), min(n - 1, act[-1] + 3)) if len(act) else (0, n - 1)

    hands, report = {}, {}
    for side, key in (("l", "lh"), ("r", "rh")):
        w, v = pp.stack([{key: f[key]} for f in frames], key, "w", 63)
        found = int(v[a0:a1 + 1].sum())
        v, w, repaired, dropped = pp.reject_flips(w, v)
        w, v, filled, _ = pp.fill_and_smooth(w, v, min_run=3)
        hands[side] = (w, v)
        raised = (up[a0:a1 + 1, 0 if side == "l" else 1] - rest[0 if side == "l" else 1]) > ACTIVE_RISE
        report[side] = dict(raised_frames=int(raised.sum()), raised_with_hand=int((raised & v[a0:a1 + 1]).sum()),
                            found=found, flips_repaired=repaired, flips_removed=dropped, filled=int(filled))

    fv = np.array([f["face"] is not None for f in frames])
    bs = np.zeros((n, len(pp.FACE_KEYS)))
    hq = np.tile([0.0, 0.0, 0.0, 1.0], (n, 1))
    for i, f in enumerate(frames):
        if f["face"]:
            bs[i] = [f["face"]["bs"].get(x, 0.0) for x in pp.FACE_KEYS]
            hq[i] = pp.head_quat(f["face"]["mat"])
    for i in range(1, n):
        if np.dot(hq[i], hq[i - 1]) < 0:
            hq[i] = -hq[i]
    bs, fv2, _, _ = pp.fill_and_smooth(bs, fv)
    hq, _, _, _ = pp.fill_and_smooth(hq, fv)
    hq /= np.linalg.norm(hq, axis=1, keepdims=True)

    rnd = lambda a: [[round(float(x), 4) for x in row] for row in a]
    return dict(
        sign=name, fps=fps, n=n, active=[int(a0), int(a1)], report=report,
        face_found=int(fv.sum()), rates=d["rates"],
        pose=rnd(pose_w), pose_ok=[bool(x) for x in pv2], img=rnd(img),
        lh=[r if ok else None for r, ok in zip(rnd(hands["l"][0]), hands["l"][1])],
        rh=[r if ok else None for r, ok in zip(rnd(hands["r"][0]), hands["r"][1])],
        face_keys=pp.FACE_KEYS,
        face=[r if ok else None for r, ok in zip(rnd(bs), fv2)],
        head=[r if ok else None for r, ok in zip(rnd(hq), fv2)],
    )


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("signs", nargs="*")
    ap.add_argument("--lesson", type=int, help="first N different signs of the lesson")
    ap.add_argument("--all", action="store_true")
    paths.add_video_option(ap)
    args = ap.parse_args()
    names = list(args.signs)
    if args.lesson:
        names += lesson_signs(args.video)[: args.lesson]
    if args.all:
        names = sorted(p.stem for p in VIDEOS.glob("*.mp4"))
    if not names:
        ap.error("give sign names, --lesson N or --all")
    OUT.mkdir(exist_ok=True)
    todo = [s for s in names if not (OUT / f"{s}.json").exists()]
    models = ex.build_models() if todo else None
    for name in todo:
        t0 = time.time()
        data = clean(ex.process_clip(VIDEOS / f"{name}.mp4", models), name)
        (OUT / f"{name}.json").write_text(json.dumps(data, separators=(",", ":")), encoding="utf-8")
        r = data["report"]
        print(f"{name:14} frames {data['n']:4}  left hand {r['l']['raised_with_hand']}/{r['l']['raised_frames']}"
              f"  right hand {r['r']['raised_with_hand']}/{r['r']['raised_frames']} (while raised)"
              f"  face {data['face_found']}/{data['n']}  ({time.time() - t0:.0f} s)", flush=True)
    return 0


if __name__ == "__main__":
    sys.exit(main())
