"""
Extract MediaPipe Holistic pose keyframes from a PSL signer video.

Usage:
  python extract_pose.py --input ../data/source/states_of_matter_source.mp4 --output ../data/keyframes/states_of_matter.json
  python extract_pose.py --input ../data/source/states_of_matter_source.mp4 --preview ../output/pose_preview.mp4
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

import cv2
import mediapipe as mp
import numpy as np


def landmark_to_dict(landmark, visibility: float | None = None) -> dict:
    data = {"x": landmark.x, "y": landmark.y, "z": landmark.z}
    if visibility is not None:
        data["visibility"] = visibility
    return data


def extract_landmarks(landmark_list, include_visibility: bool = False) -> list[dict] | None:
    if landmark_list is None:
        return None
    if include_visibility:
        return [
            landmark_to_dict(lm, getattr(lm, "visibility", None))
            for lm in landmark_list.landmark
        ]
    return [landmark_to_dict(lm) for lm in landmark_list.landmark]


def draw_pose_overlay(frame, results) -> None:
    mp_draw = mp.solutions.drawing_utils
    mp_styles = mp.solutions.drawing_styles
    if results.pose_landmarks:
        mp_draw.draw_landmarks(
            frame,
            results.pose_landmarks,
            mp.solutions.holistic.POSE_CONNECTIONS,
            landmark_drawing_spec=mp_styles.get_default_pose_landmarks_style(),
        )
    if results.left_hand_landmarks:
        mp_draw.draw_landmarks(
            frame,
            results.left_hand_landmarks,
            mp.solutions.holistic.HAND_CONNECTIONS,
            landmark_drawing_spec=mp_styles.get_default_hand_landmarks_style(),
        )
    if results.right_hand_landmarks:
        mp_draw.draw_landmarks(
            frame,
            results.right_hand_landmarks,
            mp.solutions.holistic.HAND_CONNECTIONS,
            landmark_drawing_spec=mp_styles.get_default_hand_landmarks_style(),
        )


def process_video(input_path: Path, output_path: Path, preview_path: Path | None) -> dict:
    cap = cv2.VideoCapture(str(input_path))
    if not cap.isOpened():
        raise RuntimeError(f"Could not open video: {input_path}")

    fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
    width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    frame_count = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))

    writer = None
    if preview_path:
        preview_path.parent.mkdir(parents=True, exist_ok=True)
        fourcc = cv2.VideoWriter_fourcc(*"mp4v")
        writer = cv2.VideoWriter(str(preview_path), fourcc, fps, (width, height))

    holistic = mp.solutions.holistic.Holistic(
        static_image_mode=False,
        model_complexity=1,
        smooth_landmarks=True,
        enable_segmentation=False,
        refine_face_landmarks=True,
    )

    frames: list[dict] = []
    frame_index = 0
    detected_pose_frames = 0

    while True:
        ok, frame = cap.read()
        if not ok:
            break

        rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        results = holistic.process(rgb)

        frame_data = {
            "frame": frame_index,
            "time_sec": round(frame_index / fps, 4),
            "pose": extract_landmarks(results.pose_landmarks, include_visibility=True),
            "left_hand": extract_landmarks(results.left_hand_landmarks),
            "right_hand": extract_landmarks(results.right_hand_landmarks),
            "face": extract_landmarks(results.face_landmarks),
        }
        frames.append(frame_data)

        if results.pose_landmarks:
            detected_pose_frames += 1

        if writer is not None:
            overlay = frame.copy()
            draw_pose_overlay(overlay, results)
            writer.write(overlay)

        frame_index += 1
        if frame_index % 30 == 0:
            print(f"  processed {frame_index}/{frame_count or '?'} frames...", end="\r")

    cap.release()
    if writer is not None:
        writer.release()
    holistic.close()

    payload = {
        "source_video": input_path.name,
        "fps": fps,
        "width": width,
        "height": height,
        "frame_count": len(frames),
        "pose_detection_rate": round(detected_pose_frames / max(len(frames), 1), 4),
        "landmark_schema": {
            "pose": 33,
            "hand": 21,
            "face": 478,
        },
        "frames": frames,
    }

    output_path.parent.mkdir(parents=True, exist_ok=True)
    with output_path.open("w", encoding="utf-8") as f:
        json.dump(payload, f)

    print(f"\nSaved keyframes -> {output_path}")
    print(f"Frames: {len(frames)} | Pose detected in: {detected_pose_frames} ({payload['pose_detection_rate']*100:.1f}%)")
    if preview_path:
        print(f"Preview overlay -> {preview_path}")

    return payload


def main() -> int:
    parser = argparse.ArgumentParser(description="Extract MediaPipe Holistic keyframes from video")
    parser.add_argument("--input", "-i", required=True, help="Input video path")
    parser.add_argument("--output", "-o", required=True, help="Output JSON path")
    parser.add_argument("--preview", "-p", default=None, help="Optional pose-overlay preview MP4")
    args = parser.parse_args()

    input_path = Path(args.input).resolve()
    output_path = Path(args.output).resolve()
    preview_path = Path(args.preview).resolve() if args.preview else None

    if not input_path.exists():
        print(f"ERROR: Input video not found: {input_path}", file=sys.stderr)
        return 1

    process_video(input_path, output_path, preview_path)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
