"""
Step 2 - clean the raw motion data and write one file per sign.

  * Short gaps (<= MAX_FILL frames) in a hand are filled by joining the points on
    either side. Longer gaps are left MISSING (null) - we never invent data.
  * Light smoothing (Savitzky-Golay, window 5) inside each continuous run, so quick
    sharp hand changes are not blurred away.
  * Head pose (4x4 matrix) is turned into a quaternion.
  * Output: prototype/data/library/<GLOSS>.json (+ lesson.json, cleaning_report.json)

read_motion.py uses the cleaning functions for the lesson signs. Run on its own, this
file rebuilds the data of the States of Matter prototype.

Usage (from Platform/pipeline):  python postprocess.py
"""
from __future__ import annotations

import json
from pathlib import Path

import numpy as np
from scipy.ndimage import gaussian_filter1d
from scipy.signal import savgol_filter
from scipy.spatial.transform import Rotation

import paths

ROOT = paths.PLATFORM / "prototype"
MOTION = ROOT / "data" / "motion"
GLOSS = ROOT / "data" / "gloss" / "states_of_matter.json"
LIB = ROOT / "data" / "library"

MAX_FILL = 5          # frames
TORSO_SIGMA = 7        # frames: shoulders/hips get heavy smoothing so the avatar's body stays calm
ACTIVE_RISE = 0.08     # a sign is 'active' while a wrist is this many metres above hip level
ACTIVE_PAD = (0.18, 0.08)  # seconds kept before / after the active part
FLIP_DEG = 105          # a hand whose direction/palm turns more than this away from its neighbours is a tracking flip
MIN_RUN = 3           # hand detections shorter than this are treated as false detections
SG_WINDOW, SG_ORDER = 5, 2
FACE_KEYS = [
    "eyeBlinkLeft", "eyeBlinkRight", "jawOpen", "mouthFunnel", "mouthPucker",
    "mouthSmileLeft", "mouthSmileRight", "mouthFrownLeft", "mouthFrownRight",
    "mouthStretchLeft", "mouthStretchRight", "mouthLowerDownLeft", "mouthLowerDownRight",
    "browInnerUp", "browDownLeft", "browDownRight", "browOuterUpLeft", "browOuterUpRight",
    "cheekPuff", "eyeWideLeft", "eyeWideRight", "eyeSquintLeft", "eyeSquintRight",
]


def runs(valid: np.ndarray):
    """(start, end_exclusive) of consecutive True runs."""
    out, i, n = [], 0, len(valid)
    while i < n:
        if valid[i]:
            j = i
            while j < n and valid[j]:
                j += 1
            out.append((i, j))
            i = j
        else:
            i += 1
    return out


def fill_and_smooth(arr: np.ndarray, valid: np.ndarray, min_run: int = 1):
    """arr: (n, k) floats, valid: (n,) bool. Returns (arr, valid, n_filled, gaps_left)."""
    arr, valid = arr.copy(), valid.copy()
    n = len(valid)
    filled = 0
    idx = np.where(valid)[0]
    for a, b in zip(idx[:-1], idx[1:]):
        gap = b - a - 1
        if 0 < gap <= MAX_FILL:
            for g in range(1, gap + 1):
                w = g / (gap + 1)
                arr[a + g] = (1 - w) * arr[a] + w * arr[b]
                valid[a + g] = True
            filled += gap
    for s_, e_ in runs(valid):            # drop isolated 1-2 frame blips (false detections)
        if e_ - s_ < min_run:
            valid[s_:e_] = False
    for s, e in runs(valid):
        if e - s >= SG_WINDOW:
            arr[s:e] = savgol_filter(arr[s:e], SG_WINDOW, SG_ORDER, axis=0)
    gaps_left = sum(1 for s, e in runs(~valid))
    return arr, valid, filled, gaps_left



def reject_flips(w: np.ndarray, valid: np.ndarray, pose_dir=None, half: int = 4):
    """Single-camera hand tracking cannot tell "palm towards camera" from "palm away" (the 2D picture is the same,
    only the depth is reversed), so for a few frames the hand comes out flipped.
    A frame is a flip if its hand direction or palm normal is far from the median of its neighbours.
    Repair: mirror the depth (z) about the wrist - the 2D picture stays identical - and keep that version if it now
    agrees with the neighbours; otherwise drop the frame (it will be filled from its neighbours or left as a gap).
    Returns (valid, fixed_w, n_repaired, n_dropped)."""
    n = len(valid)
    w = w.copy()
    unit = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-9)
    def frame_axes(L):
        return unit(L[9] - L[0]), unit(np.cross(L[5] - L[0], L[17] - L[0]))
    L = w.reshape(n, 21, 3)
    D = np.zeros((n, 3)); N = np.zeros((n, 3))
    for i in np.where(valid)[0]:
        D[i], N[i] = frame_axes(L[i])
    cos_lim = np.cos(np.radians(FLIP_DEG))
    out = valid.copy(); repaired = dropped = 0
    flagged = []
    for i in np.where(valid)[0]:
        nb = [j for j in range(max(0, i - half), min(n, i + half + 1)) if j != i and valid[j]]
        if len(nb) < 3:
            continue
        md = unit(np.median(D[nb], axis=0)); mn = unit(np.median(N[nb], axis=0))
        if D[i] @ md < cos_lim or N[i] @ mn < cos_lim:
            flagged.append((i, md, mn))
    for i, md, mn in flagged:
        P = L[i].copy(); P[:, 2] = P[0, 2] - (P[:, 2] - P[0, 2])      # depth mirrored about the wrist
        d2, n2 = frame_axes(P)
        if d2 @ md >= cos_lim and n2 @ mn >= cos_lim:
            L[i] = P; repaired += 1
        else:
            out[i] = False; dropped += 1
    return out, L.reshape(n, 63), repaired, dropped

def stack(frames, key, sub, k):
    n = len(frames)
    arr = np.zeros((n, k))
    valid = np.zeros(n, bool)
    for i, f in enumerate(frames):
        h = f[key]
        if h is not None:
            arr[i] = np.asarray(h[sub]).reshape(-1)[:k]
            valid[i] = True
    return arr, valid


def head_quat(mat16):
    R = np.asarray(mat16).reshape(4, 4)[:3, :3]   # rotation * scale, camera space (x right, y up, z to viewer)
    R = R / np.linalg.norm(R, axis=0, keepdims=True)  # remove the scale
    return Rotation.from_matrix(R).as_quat()  # x y z w


def main():
    LIB.mkdir(parents=True, exist_ok=True)
    gloss = json.loads(GLOSS.read_text(encoding="utf-8"))["gloss_sequence"]
    clips = sorted(p for p in MOTION.glob("*.json") if not p.name.startswith("_"))
    report, lesson = [], []
    print(f"{'sign':<8}{'frames':>7}  {'L-hand valid':>14}  {'R-hand valid':>14}   filled(L/R)  gaps left(L/R)")
    for order, path in enumerate(clips, start=1):
        d = json.loads(path.read_text(encoding="utf-8"))
        frames, n = d["frames"], d["frame_count"]
        g = gloss[order - 1]
        name = g["gloss"]

        pose_w, pv = stack(frames, "pose_w", slice(None), 33 * 4)          # x y z vis
        pose_w = pose_w.reshape(n, 33, 4)[:, :, :3].reshape(n, 99)
        pose_i, _ = stack(frames, "pose", slice(None), 33 * 4)
        pose_i = pose_i.reshape(n, 33, 4)[:, :, :2].reshape(n, 66)
        pose_w, pv2, _, _ = fill_and_smooth(pose_w, pv)
        # keep the body calm: shoulders and hips (landmarks 11,12,23,24) are smoothed heavily
        pw = pose_w.reshape(n, 33, 3)
        for k in (11, 12, 23, 24):
            pw[:, k] = gaussian_filter1d(pw[:, k], TORSO_SIGMA, axis=0, mode="nearest")
        pose_w = pw.reshape(n, 99)
        # where is the signer actually signing? (wrist above hip level) -> trim idle lead-in / lead-out
        up = lambda i: -pw[:, i, 1]
        top = np.maximum(up(15), up(16)) - (up(23) + up(24)) / 2
        act = np.where(top > ACTIVE_RISE)[0]
        dur_ = n / d["fps"]
        if len(act):
            a0 = max(0.0, d["frames"][act[0]]["t"] - ACTIVE_PAD[0])
            a1 = min(dur_, d["frames"][act[-1]]["t"] + ACTIVE_PAD[1])
        else:
            a0, a1 = 0.0, dur_
        pose_i, _, _, _ = fill_and_smooth(pose_i, pv)

        hands, hrep = {}, {}
        for side, key in (("l", "lh"), ("r", "rh")):
            w, v = stack([{key: f[key]} for f in frames], key, "w", 63)
            im, _ = stack([{key: f[key]} for f in frames], key, "lm", 63)
            im = im.reshape(n, 21, 3)[:, :, :2].reshape(n, 42)
            before = int(v.sum())
            # body-pose hint of where the fingers point (pose indices: wrist 15/16, pinky 17/18, index 19/20)
            wi, pi_, ii = (15, 17, 19) if side == "l" else (16, 18, 20)
            pd = (pw[:, ii] + pw[:, pi_]) / 2 - pw[:, wi]
            pd = pd / (np.linalg.norm(pd, axis=1, keepdims=True) + 1e-9)
            v, w, repaired, dropped = reject_flips(w, v)
            flips = repaired + dropped
            w2, v2, filled, gaps = fill_and_smooth(w, v, min_run=3)
            im2, _, _, _ = fill_and_smooth(im, v, min_run=3)
            hands[side] = (w2, im2, v2)
            hrep[side] = {"valid_before": before, "valid_after": int(v2.sum()), "filled": int(filled), "gaps_left": int(gaps), "flips_found": flips, "flips_repaired": repaired, "flips_removed": dropped}

        # face
        fv = np.array([f["face"] is not None for f in frames])
        bs = np.zeros((n, len(FACE_KEYS)))
        hq = np.zeros((n, 4))
        hq[:, 3] = 1
        for i, f in enumerate(frames):
            if f["face"]:
                bs[i] = [f["face"]["bs"].get(k, 0.0) for k in FACE_KEYS]
                hq[i] = head_quat(f["face"]["mat"])
        # keep quaternions in one hemisphere before smoothing
        for i in range(1, n):
            if fv[i] and fv[i - 1] and np.dot(hq[i], hq[i - 1]) < 0:
                hq[i] = -hq[i]
        bs, fv2, _, _ = fill_and_smooth(bs, fv)
        hq, _, _, _ = fill_and_smooth(hq, fv)
        hq[fv2] /= np.linalg.norm(hq[fv2], axis=1, keepdims=True)

        t = [f["t"] for f in frames]
        duration = round(n / d["fps"], 3)
        out = {
            "gloss": name,
            "order": g["order"],
            "caption": g["spoken_en"],
            "clip": f"{path.stem}.mp4",
            "fps": d["fps"],
            "n": n,
            "duration": duration,
            "active": [round(a0, 3), round(a1, 3)],
            "t": t,
            "pose": [[round(x, 4) for x in row] for row in pose_w],
            "pose_img": [[round(x, 4) for x in row] for row in pose_i],
            "pose_ok": [bool(x) for x in pv2],
            "lh": [[round(x, 4) for x in row] if ok else None for row, ok in zip(hands["l"][0], hands["l"][2])],
            "rh": [[round(x, 4) for x in row] if ok else None for row, ok in zip(hands["r"][0], hands["r"][2])],
            "lh_img": [[round(x, 4) for x in row] if ok else None for row, ok in zip(hands["l"][1], hands["l"][2])],
            "rh_img": [[round(x, 4) for x in row] if ok else None for row, ok in zip(hands["r"][1], hands["r"][2])],
            "face_keys": FACE_KEYS,
            "face": [[round(x, 3) for x in row] if ok else None for row, ok in zip(bs, fv2)],
            "head": [[round(x, 4) for x in row] if ok else None for row, ok in zip(hq, fv2)],
        }
        (LIB / f"{name}.json").write_text(json.dumps(out, separators=(",", ":")), encoding="utf-8")
        lesson.append({"gloss": name, "order": g["order"], "caption": g["spoken_en"],
                       "clip": f"{path.stem}.mp4", "duration": duration, "active": [round(a0, 3), round(a1, 3)], "notes": g.get("notes", "")})
        L, R = hrep["l"], hrep["r"]
        report.append({"gloss": name, "frames": n, "left": L, "right": R,
                       "face_valid": int(fv2.sum()), "body_valid": int(pv2.sum())})
        print(f"{name:<8}{n:>7}  {L['valid_before']:>5} -> {L['valid_after']:<5} ({L['valid_after']/n*100:3.0f}%)"
              f"  {R['valid_before']:>5} -> {R['valid_after']:<5} ({R['valid_after']/n*100:3.0f}%)"
              f"   {L['filled']:>3}/{R['filled']:<3}      {L['gaps_left']}/{R['gaps_left']}   flips repaired/dropped L {L['flips_repaired']}/{L['flips_removed']}  R {R['flips_repaired']}/{R['flips_removed']}")

    (LIB / "lesson.json").write_text(json.dumps({"title": "States of Matter", "grade": 5,
                                                  "signs": lesson}, indent=2), encoding="utf-8")
    rep = MOTION / "_detection_report.json"
    if rep.exists():                       # keep a copy next to the library (the web page reads it)
        (LIB / "detection_report.json").write_text(rep.read_text(encoding="utf-8"), encoding="utf-8")
    (LIB / "cleaning_report.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    tot = sum(r["frames"] for r in report)
    for side, nm in (("left", "left"), ("right", "right")):
        b = sum(r[side]["valid_before"] for r in report)
        a = sum(r[side]["valid_after"] for r in report)
        f = sum(r[side]["filled"] for r in report)
        print(f"TOTAL {nm:<5} hand: {b}/{tot} ({b/tot*100:.0f}%) -> {a}/{tot} ({a/tot*100:.0f}%), {f} gap frames filled")


if __name__ == "__main__":
    main()
