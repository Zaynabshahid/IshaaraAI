"""
Step 1 - read hands, face and body from every sign clip (MediaPipe Tasks API).

For every frame we save: time, 33 body points (image + world), two hands
(21 points each, image + world), 52 face blendshape numbers and the head pose.

Hand detection is done in two passes so we can measure how much each helps:
  pass A: whole frame, low detection threshold, both hands
  pass B: for hands still missing, cut a box around the body-pose wrist,
          enlarge it, and search again

Hands are labelled left/right by which BODY wrist they are closest to (not by
MediaPipe's own Left/Right label, which assumes a mirrored image).

read_motion.py uses these functions for the lesson signs. Run on its own, this file
rebuilds the raw motion data of the States of Matter prototype.

Usage (from Platform/pipeline):
  python extract_motion.py                 # all clips in prototype/data/source/clips
  python extract_motion.py --clip 03_solid
"""
from __future__ import annotations

import argparse
import json
import sys
import time
from pathlib import Path

import cv2
import mediapipe as mp
import numpy as np
from mediapipe.tasks import python as mp_tasks
from mediapipe.tasks.python import vision

import paths

MODELS = paths.MODELS
CLIPS = paths.PLATFORM / "prototype" / "data" / "source" / "clips"
OUT = paths.PLATFORM / "prototype" / "data" / "motion"

L_WRIST, R_WRIST, L_ELBOW, R_ELBOW = 15, 16, 13, 14  # pose indices (person's left/right)


def r4(v):
    return round(float(v), 4)


def build_models():
    BaseOptions = mp_tasks.BaseOptions
    pose = vision.PoseLandmarker.create_from_options(
        vision.PoseLandmarkerOptions(
            base_options=BaseOptions(model_asset_path=str(MODELS / "pose_landmarker_heavy.task")),
            running_mode=vision.RunningMode.IMAGE,
            min_pose_detection_confidence=0.3,
            min_pose_presence_confidence=0.3,
            min_tracking_confidence=0.3,
        )
    )
    hands = vision.HandLandmarker.create_from_options(
        vision.HandLandmarkerOptions(
            base_options=BaseOptions(model_asset_path=str(MODELS / "hand_landmarker.task")),
            running_mode=vision.RunningMode.IMAGE,
            num_hands=2,
            min_hand_detection_confidence=0.2,
            min_hand_presence_confidence=0.2,
            min_tracking_confidence=0.2,
        )
    )
    face = vision.FaceLandmarker.create_from_options(
        vision.FaceLandmarkerOptions(
            base_options=BaseOptions(model_asset_path=str(MODELS / "face_landmarker.task")),
            running_mode=vision.RunningMode.IMAGE,
            num_faces=1,
            min_face_detection_confidence=0.3,
            min_face_presence_confidence=0.3,
            output_face_blendshapes=True,
            output_facial_transformation_matrixes=True,
        )
    )
    return pose, hands, face


def mp_image(rgb):
    return mp.Image(image_format=mp.ImageFormat.SRGB, data=np.ascontiguousarray(rgb))


def hands_from_result(res, crop=None):
    """List of dicts {lm, w} from a HandLandmarker result.
    crop = (x0, y0, cw, ch, W, H) converts crop-relative points back to full frame."""
    out = []
    for lms, wl in zip(res.hand_landmarks, res.hand_world_landmarks):
        pts = []
        for p in lms:
            if crop:
                x0, y0, cw, ch, W, H = crop
                pts.append([r4((x0 + p.x * cw) / W), r4((y0 + p.y * ch) / H), r4(p.z)])
            else:
                pts.append([r4(p.x), r4(p.y), r4(p.z)])
        out.append({"lm": pts, "w": [[r4(p.x), r4(p.y), r4(p.z)] for p in wl]})
    return out


def assign(cands, wrist_xy, max_dist):
    """Pick the candidate whose wrist is nearest to the body wrist (None if too far)."""
    best, bd = None, max_dist
    for c in cands:
        d = float(np.hypot(c["lm"][0][0] - wrist_xy[0], c["lm"][0][1] - wrist_xy[1]))
        if d < bd:
            best, bd = c, d
    return best


def crop_around(rgb, centre_xy, size_px):
    H, W = rgb.shape[:2]
    cx, cy = centre_xy[0] * W, centre_xy[1] * H
    half = size_px / 2
    x0, y0 = int(max(0, cx - half)), int(max(0, cy - half))
    x1, y1 = int(min(W, cx + half)), int(min(H, cy + half))
    if x1 - x0 < 32 or y1 - y0 < 32:
        return None
    crop = rgb[y0:y1, x0:x1]
    scale = max(1.0, 640 / max(crop.shape[:2]))
    if scale > 1:
        crop = cv2.resize(crop, None, fx=scale, fy=scale, interpolation=cv2.INTER_CUBIC)
    return crop, (x0, y0, x1 - x0, y1 - y0, W, H)


def process_clip(path: Path, models) -> dict:
    pose_m, hand_m, face_m = models
    cap = cv2.VideoCapture(str(path))
    fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
    W = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    H = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    frames = []
    stats = dict(body=0, face=0, face_a=0, left_a=0, right_a=0, left_final=0, right_final=0,
                 left_in=0, right_in=0, left_in_det=0, right_in_det=0)
    i = 0
    while True:
        ok, bgr = cap.read()
        if not ok:
            break
        rgb = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)
        img = mp_image(rgb)
        fr = {"t": r4(i / fps), "pose": None, "pose_w": None, "lh": None, "rh": None, "face": None}

        pr = pose_m.detect(img)
        pose_xy = None
        in_frame = {"l": False, "r": False}
        if pr.pose_landmarks:
            stats["body"] += 1
            lm, wl = pr.pose_landmarks[0], pr.pose_world_landmarks[0]
            fr["pose"] = [[r4(p.x), r4(p.y), r4(p.z), r4(p.visibility)] for p in lm]
            fr["pose_w"] = [[r4(p.x), r4(p.y), r4(p.z), r4(p.visibility)] for p in wl]
            pose_xy = [(p.x, p.y) for p in lm]
            for side, wi in (("l", L_WRIST), ("r", R_WRIST)):   # hand is 'in frame' if its wrist is clearly visible
                in_frame[side] = lm[wi].visibility > 0.5 and 0 < lm[wi].x < 1 and 0 < lm[wi].y < 0.97

        # ---- hands, pass A: whole frame ----
        cands = hands_from_result(hand_m.detect(img))
        lh = rh = None
        if pose_xy:
            lh = assign(cands, pose_xy[L_WRIST], 0.15)
            rest = [c for c in cands if c is not lh]
            rh = assign(rest, pose_xy[R_WRIST], 0.15)
        elif cands:  # no body: fall back to image side (person's left = image right)
            cands.sort(key=lambda c: c["lm"][0][0])
            if len(cands) == 2:
                rh, lh = cands
        stats["left_a"] += lh is not None
        stats["right_a"] += rh is not None
        if lh:
            lh["src"] = "full"
        if rh:
            rh["src"] = "full"

        # ---- hands, pass B: crop around the body wrist ----
        if pose_xy:
            for side, wi, ei in (("l", L_WRIST, L_ELBOW), ("r", R_WRIST, R_ELBOW)):
                have = lh if side == "l" else rh
                if have is not None:
                    continue
                wxy, exy = pose_xy[wi], pose_xy[ei]
                fore = np.hypot((wxy[0] - exy[0]) * W, (wxy[1] - exy[1]) * H)
                size = float(np.clip(fore * 2.2, 220, 0.6 * H))
                got = crop_around(rgb, wxy, size)
                if got is None:
                    continue
                crop, meta = got
                cc = hands_from_result(hand_m.detect(mp_image(crop)), crop=meta)
                found = assign(cc, wxy, 0.12)
                if found:
                    found["src"] = "crop"
                    if side == "l":
                        lh = found
                    else:
                        rh = found
        fr["lh"], fr["rh"] = lh, rh
        stats["left_in"] += in_frame["l"]; stats["right_in"] += in_frame["r"]
        stats["left_in_det"] += in_frame["l"] and lh is not None
        stats["right_in_det"] += in_frame["r"] and rh is not None
        stats["left_final"] += lh is not None
        stats["right_final"] += rh is not None

        # ---- face: pass A whole frame, pass B zoomed crop around the nose ----
        fres = face_m.detect(img)
        if fres.face_blendshapes:
            stats["face_a"] += 1
        elif pose_xy:
            sh = np.hypot((pose_xy[11][0] - pose_xy[12][0]) * W, (pose_xy[11][1] - pose_xy[12][1]) * H)
            got = crop_around(rgb, pose_xy[0], float(np.clip(sh * 1.3, 160, 0.7 * H)))
            if got is not None:
                fres = face_m.detect(mp_image(got[0]))
        if fres.face_blendshapes:
            stats["face"] += 1
            fr["face"] = {
                "bs": {b.category_name: r4(b.score) for b in fres.face_blendshapes[0]},
                "mat": [r4(v) for v in np.asarray(fres.facial_transformation_matrixes[0]).flatten()],
            }
        frames.append(fr)
        i += 1
    cap.release()
    n = max(len(frames), 1)
    rates = {
        "body": stats["body"] / n,
        "face": stats["face"] / n,
        "face_passA": stats["face_a"] / n,
        "left_in_frame": stats["left_in"] / n,
        "right_in_frame": stats["right_in"] / n,
        "left_hand_when_in_frame": stats["left_in_det"] / max(stats["left_in"], 1),
        "right_hand_when_in_frame": stats["right_in_det"] / max(stats["right_in"], 1),
        "left_hand_passA": stats["left_a"] / n,
        "right_hand_passA": stats["right_a"] / n,
        "left_hand": stats["left_final"] / n,
        "right_hand": stats["right_final"] / n,
    }
    return {"clip": path.stem, "fps": fps, "width": W, "height": H,
            "frame_count": len(frames), "rates": {k: round(v, 4) for k, v in rates.items()},
            "frames": frames}


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--clip", help="only this clip stem, e.g. 03_solid")
    args = ap.parse_args()
    clips = sorted(CLIPS.glob("*.mp4"))
    if args.clip:
        clips = [c for c in clips if c.stem == args.clip]
    if not clips:
        print("no clips found", file=sys.stderr)
        return 1
    OUT.mkdir(parents=True, exist_ok=True)
    models = build_models()
    summary = []
    cols = [("clip", None), ("frames", None), ("body", "body"), ("face A", "face_passA"), ("face A+B", "face"),
            ("L in-frame", "left_in_frame"), ("L found", "left_hand_when_in_frame"),
            ("R in-frame", "right_in_frame"), ("R found", "right_hand_when_in_frame"),
            ("L all", "left_hand"), ("R all", "right_hand")]
    print("".join(f"{c:>11}" if i else f"{c:<12}" for i, (c, _) in enumerate(cols)))
    def row(name, n, r):
        return f"{name:<12}{n:>11}" + "".join(f"{r[k]*100:>10.0f}%" for _, k in cols[2:])
    summary = []
    for c in clips:
        t0 = time.time()
        data = process_clip(c, models)
        (OUT / f"{c.stem}.json").write_text(json.dumps(data, separators=(",", ":")), encoding="utf-8")
        print(row(c.stem, data["frame_count"], data["rates"]) + f"   ({time.time()-t0:.0f}s)", flush=True)
        summary.append({k: v for k, v in data.items() if k != "frames"})
    tot = sum(s_["frame_count"] for s_ in summary)
    overall = {k: round(sum(s_["rates"][k] * s_["frame_count"] for s_ in summary) / tot, 4) for k in summary[0]["rates"]}
    # 'found when in frame' must be weighted by in-frame frames, not all frames
    for side in ("left", "right"):
        inn = sum(s_["rates"][f"{side}_in_frame"] * s_["frame_count"] for s_ in summary)
        det = sum(s_["rates"][f"{side}_hand_when_in_frame"] * s_["rates"][f"{side}_in_frame"] * s_["frame_count"] for s_ in summary)
        overall[f"{side}_hand_when_in_frame"] = round(det / max(inn, 1), 4)
    print(row("OVERALL", tot, overall))
    print("columns: 'in-frame' = wrist clearly visible in the picture; 'found' = hand detected in those frames;")
    print("         'all' = hand detected / all frames (the number the old script reported).")
    print("OLD (Holistic, whole video):  body 100%   left hand 28%   right hand 60%   face not measured")
    if not args.clip:
        (OUT / "_detection_report.json").write_text(
            json.dumps({"per_clip": summary, "overall": overall,
                        "baseline_old": {"body": 1.0, "left_hand": 0.28, "right_hand": 0.60}}, indent=2),
            encoding="utf-8")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
