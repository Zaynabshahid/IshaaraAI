"""
Step 2: make AJ sign. This file runs inside Blender.

For every bone we know which way it points in AJ's T pose and which way it should point,
taken from the signer's landmarks. We turn the bone to match, parents before children.
The arms use two bone inverse kinematics so the wrist lands where the signer's wrist is,
with extra rules so the hands do not sink into AJ's large head or his hoodie.
The face uses the drawn eyes, mouths and eyebrows in AJ's texture sheet.

The script follows a plan (a list of lesson segments). Besides dictionary signs it can
fingerspell words, point to a place, shake the head for NOT and raise the eyebrows for
questions.

Usage (normally started by make_lesson.py or make_video.py):
  blender -b ../library/avatars/AJ/AJ.blend --python animate_aj.py -- --plan plan.json --frames DIR
  blender -b ../library/avatars/AJ/AJ.blend --python animate_aj.py -- --signs SUN MOON --blend OUT.blend --frames DIR
"""
import argparse
import json
import math
import sys
from pathlib import Path

import bpy
from mathutils import Matrix, Quaternion, Vector

MOTION = Path(__file__).resolve().parents[1] / "library" / "motion"
FPS = 30
PRE = "mixamorig:"
SIDES = (("Left", 11, 13, 15, 17, 19, "lh"), ("Right", 12, 14, 16, 18, 20, "rh"))
FINGERS = {"Thumb": (1, 2, 3, 4), "Index": (5, 6, 7, 8), "Middle": (9, 10, 11, 12),
           "Ring": (13, 14, 15, 16), "Pinky": (17, 18, 19, 20)}
SPEED = 1.15                      # dictionary signs are performed slowly, so we play them a little faster
GAP, CLAUSE_GAP, LETTER_GAP = 0.22, 0.34, 0.13        # seconds to move from one item to the next
ENTER, LEAVE = 0.34, 0.40                             # from rest into a sentence, and back to rest
POINTS = {"sun": (-0.42, -0.62, 1.46), "earth": (0.08, -0.65, 1.14), "moon": (0.36, -0.62, 1.22),
          "side": (-0.16, -0.62, 1.20), "otherside": (0.28, -0.62, 1.16)}

ap = argparse.ArgumentParser()
ap.add_argument("--plan", type=Path)
ap.add_argument("--signs", nargs="+")
ap.add_argument("--blend", type=Path)
ap.add_argument("--frames", type=Path)
ap.add_argument("--size", type=int, nargs=2, default=(720, 720))
ap.add_argument("--part", type=int, nargs=2, default=(0, 1), help="render only part K of N, to run in parallel")
ap.add_argument("--still", type=int, nargs="*", help="only render these frame numbers (for checking)")
args = ap.parse_args(sys.argv[sys.argv.index("--") + 1:])

# ------------------------------------------------------------------ the character
arm = next(o for o in bpy.data.objects if o.type == "ARMATURE")
arm.animation_data_clear()
for pb in arm.pose.bones:
    pb.matrix_basis.identity()
    pb.rotation_mode = "QUATERNION"
for o in list(bpy.data.objects):
    if o.type in ("CAMERA", "LIGHT") or o.name == "Cube":
        bpy.data.objects.remove(o, do_unlink=True)

A = arm.matrix_world.copy()
Ainv = A.inverted()
Rinv = Ainv.to_3x3().normalized()                   # world direction to armature direction
bones = arm.data.bones
head = {b.name.replace(PRE, ""): b.head_local.copy() for b in bones}
rest = {b.name.replace(PRE, ""): b.matrix_local.to_quaternion() for b in bones}
parent = {b.name.replace(PRE, ""): (b.parent.name.replace(PRE, "") if b.parent else None) for b in bones}
wpos = lambda n: A @ head[n]                        # rest position in world space


def mp(v):
    """MediaPipe world (x right, y down, z away from the camera) to Blender world (AJ faces -Y)."""
    return Vector((v[0], v[2], -v[1]))


def pt(arr, i):
    return mp(arr[3 * i:3 * i + 3])


def between(a, b):
    return a.normalized().rotation_difference(b.normalized())


def frame_of(d, across):
    x = d.normalized()
    y = (across - x * across.dot(x)).normalized()
    return Matrix((x, y, x.cross(y))).transposed()


def two_axis(rd, rs, td, ts):
    """Rotation taking the rest pair (direction, side) to the target pair."""
    return (frame_of(td, ts) @ frame_of(rd, rs).transposed()).to_quaternion()


HEAD_C = Vector((0.0, -0.01, 1.60))                  # AJ's head as an ellipsoid in world space
HEAD_R = Vector((0.205, 0.235, 0.215))
NOSE_AJ = Vector((0.0, -0.245, 1.545))


def keep_outside(wrist, tip):
    """Move the wrist forwards until the wrist, palm and fingertips are all outside AJ."""
    push = 0.0
    for frac in (0.0, 0.55, 1.0):
        p = wrist.lerp(tip, frac)
        q = ((p.x - HEAD_C.x) / HEAD_R.x) ** 2 + ((p.z - HEAD_C.z) / HEAD_R.z) ** 2
        if q < 1:                                    # in front of the head outline
            front = HEAD_C.y - HEAD_R.y * math.sqrt(1 - q) - 0.015
            push = max(push, p.y - front)
        elif 0.88 < p.z < 1.32 and abs(p.x) < 0.17:  # chest and stomach
            push = max(push, p.y - (-0.185))
    return wrist + Vector((0, -min(push, 0.30), 0))


def arm_ik(D, side, target, bend_to):
    """Two bone inverse kinematics: put the wrist on the target with the elbow bending towards bend_to."""
    up, fo, ha = side + "Arm", side + "ForeArm", side + "Hand"
    S, E, W = wpos(up), wpos(fo), wpos(ha)
    Lu, Ll = (E - S).length, (W - E).length
    v = target - S
    d = max(abs(Lu - Ll) + 1e-3, min(v.length, Lu + Ll - 1e-3))
    u = v.normalized()
    target = S + u * d
    a = (Lu * Lu - Ll * Ll + d * d) / (2 * d)
    h = math.sqrt(max(0.0, Lu * Lu - a * a))
    pole = (bend_to - u * bend_to.dot(u)).normalized()
    elbow = S + u * a + pole * h
    du = Rinv @ (elbow - S)
    df = Rinv @ (target - elbow)
    rest_u, rest_f = head[fo] - head[up], head[ha] - head[fo]
    fwd = Rinv @ Vector((0, -1, 0))                  # in the T pose the elbow would bend forwards
    swing = between(rest_u, du)
    side_t = df - du.normalized() * df.dot(du.normalized())
    bend = min(1.0, side_t.length / (df.length * 0.5 + 1e-9))
    side_t = (swing @ fwd).lerp(side_t.normalized() if side_t.length > 1e-9 else swing @ fwd, bend)
    D[up] = two_axis(rest_u, fwd, du, side_t)
    D[fo] = between(D[up] @ rest_f, df) @ D[up]


def hand_axes(side):
    ha = side + "Hand"
    return (head[side + "HandMiddle1"] - head[ha], head[side + "HandIndex1"] - head[side + "HandPinky1"])


def share_twist(D, side):
    """Give part of the wrist twist to the forearm so the sleeve does not pinch."""
    fo, ha = side + "ForeArm", side + "Hand"
    rel = D[fo].inverted() @ D[ha]
    axis = (head[ha] - head[fo]).normalized()
    proj = axis * Vector((rel.x, rel.y, rel.z)).dot(axis)
    twist = Quaternion((rel.w, proj.x, proj.y, proj.z))
    if twist.magnitude > 1e-6:
        twist.normalize()
        if twist.w < 0:
            twist.negate()
        D[fo] = D[fo] @ Quaternion().slerp(twist, 0.55)


def curl_fingers(D, side, names, angles):
    for f in names:
        prev = D[side + "Hand"]
        for k in range(3):
            n = f"{side}Hand{f}{k + 1}"
            now = (prev @ (head[f"{side}Hand{f}{k + 2}"] - head[n])).normalized()
            palm = (prev @ (Rinv @ Vector((0, 0, -1)))).normalized()
            D[n] = Quaternion(now.cross(palm).normalized(), math.radians(angles[k])) @ prev
            prev = D[n]


def finger_joint(prev, now, target, k):
    """Turn one finger bone towards the target, only the way a real finger can bend."""
    along = now.normalized()
    palm = prev @ (Rinv @ Vector((0, 0, -1)))
    down = (palm - along * palm.dot(along)).normalized()
    side = along.cross(down).normalized()            # turning about this axis closes the finger
    t = target.normalized()
    bend = math.atan2(t.dot(down), t.dot(along))
    bend = max(math.radians(-25 if k == 0 else -10), min(math.radians(95 if k == 0 else 105), bend))
    q = Quaternion(side, bend)
    if k == 0:                                       # only the knuckle can also move sideways
        spread = max(-0.45, min(0.45, math.asin(max(-1.0, min(1.0, t.dot(side))))))
        q = Quaternion(down, -spread) @ q
    return q


# ------------------------------------------------------------------ the relaxed standing pose
rest_D = {}
for side, sx in (("Left", 1), ("Right", -1)):
    up, fo, ha = side + "Arm", side + "ForeArm", side + "Hand"
    fwd = Rinv @ Vector((0, -1, 0))
    rest_D[up] = two_axis(head[fo] - head[up], fwd, Rinv @ Vector((sx * 0.22, 0.02, -1)), fwd)
    rest_D[fo] = between(rest_D[up] @ (head[ha] - head[fo]), Rinv @ Vector((sx * 0.10, -0.08, -1))) @ rest_D[up]
    rest_D[ha] = rest_D[fo].copy()
    curl_fingers(rest_D, side, FINGERS, (11, 11, 11))
rest_D["Neck"] = Quaternion()
rest_D["Head"] = Quaternion()


# ------------------------------------------------------------------ one source frame to a pose
def solve(m, i, scale, neutral_head, rest_y):
    D = {}                                           # bone to rotation from rest, in armature space
    pose, img = m["pose"][i], m["img"][i]
    nose_s = pt(pose, 0)
    for side, sh_i, el_i, wr_i, pk_i, ix_i, key in SIDES:
        up, fo, ha = side + "Arm", side + "ForeArm", side + "Hand"
        S = wpos(up)
        sh, el, wr = pt(pose, sh_i), pt(pose, el_i), pt(pose, wr_i)
        hand = m[key][i]
        if hand:
            hp = lambda j: mp(hand[3 * j:3 * j + 3])
            hdir, hacross = hp(9) - hp(0), hp(5) - hp(17)
            reach = hp(12) - hp(0)
        else:
            hdir = (pt(pose, pk_i) + pt(pose, ix_i)) / 2 - wr
            reach = hdir
        # Heights and sideways positions are taken from the picture, which is more accurate than the 3D estimate;
        # only the distance towards the camera comes from 3D
        from_shoulder = lambda j, p: Vector((img[2 * j] - img[2 * sh_i], (p - sh).y, img[2 * sh_i + 1] - img[2 * j + 1]))
        reach_w, reach_e = from_shoulder(wr_i, wr), from_shoulder(el_i, el)
        # Wrist target: from the shoulder, scaled to AJ's arm. Near the face the palm is placed relative to the
        # nose instead, with the distances enlarged because AJ's cartoon head is much bigger than a real one
        T = S + reach_w * scale
        flat = Vector((img[2 * wr_i] - img[0], 0, img[1] - img[2 * wr_i + 1]))       # measured in the picture
        off = Vector((flat.x, (wr - nose_s).y, flat.z)) + hdir.normalized() * 0.07
        w_face = max(0.0, min(1.0, (0.34 - off.length) / 0.14))
        if w_face > 0:
            tall = 1.62 if off.z < 0 else 1.35
            palm_aj = NOSE_AJ + Vector((off.x * 1.55, off.y, off.z * tall))
            T = T.lerp(palm_aj - hdir.normalized() * 0.085, w_face)
        T = keep_outside(T, T + reach.normalized() * 0.13)
        sign_x = 1 if side == "Left" else -1
        u = (T - S).normalized()
        pole = reach_e - u * reach_e.dot(u)
        if pole.length < 1e-4:
            pole = Vector((sign_x * 0.4, 0.3, -1))
        arm_ik(D, side, T, pole + Vector((sign_x * 0.015, 0.0, -0.05)))   # keep the elbows a little lower

        rd, rs = hand_axes(side)
        if hand:
            D[ha] = two_axis(rd, rs, Rinv @ hdir, Rinv @ hacross)
            share_twist(D, side)
        else:
            want = between(D[fo] @ rd, Rinv @ hdir) @ D[fo]
            D[ha] = D[fo].slerp(want, 0.5)
        for f, ids in FINGERS.items():
            prev = D[ha]
            for k in range(3):
                name = f"{side}Hand{f}{k + 1}"
                now = prev @ (head[f"{side}Hand{f}{k + 2}"] - head[name])
                if not hand:
                    palm = prev @ (Rinv @ Vector((0, 0, -1)))
                    q = between(now, now.normalized() + palm * 0.22)
                elif f == "Thumb":
                    q = between(now, Rinv @ (hp(ids[k + 1]) - hp(ids[k])))
                    ang = 2 * math.acos(max(-1, min(1, abs(q.w))))
                    if ang > math.radians(70):
                        q = Quaternion().slerp(q, math.radians(70) / ang)
                else:
                    q = finger_joint(prev, now, Rinv @ (hp(ids[k + 1]) - hp(ids[k])), k)
                D[name] = q @ prev
                prev = D[name]
    # an arm that is not raised hangs naturally (the camera cannot see resting hands well)
    for side, _, _, wr_i, *_ in SIDES:
        raise_ = rest_y[wr_i] - img[2 * wr_i + 1]
        k = max(0.0, min(1.0, (raise_ - 0.05) / 0.12))
        k = k * k * (3 - 2 * k)
        if k < 1:
            for n in D:
                if n.startswith(side):
                    D[n] = rest_D[n].slerp(D[n], k)
    if m["head"][i]:
        x, y, z, w = m["head"][i]
        rel = Quaternion((w, x, y, z)) @ neutral_head.inverted()
        C = Matrix(((1, 0, 0), (0, 0, -1), (0, 1, 0)))
        W = (C @ rel.to_matrix() @ C.transposed()).to_quaternion()
        Q = (Rinv @ W.to_matrix() @ Rinv.transposed()).to_quaternion()
    else:
        Q = Quaternion()
    D["Neck"] = Quaternion().slerp(Q, 0.15)
    D["Head"] = Quaternion().slerp(Q, 0.42)
    return D


def to_basis(D):
    """Turn 'rotation from rest' into the local rotation Blender stores on each bone."""
    full = {}

    def delta(n):
        if n is None:
            return Quaternion()
        if n not in full:
            full[n] = D[n] if n in D else delta(parent[n])
        return full[n]

    return {n: rest[n].inverted() @ delta(parent[n]).inverted() @ D[n] @ rest[n] for n in D}


REST = to_basis(rest_D)
NEUTRAL_FACE = ((0, 0), (0, 0), (0, 0))              # (mouth, eyes, eyebrows) cells in the face sheet


def point_pose(target):
    """AJ points with the index finger at a place in front of him."""
    D = dict(rest_D)
    P = Vector(POINTS[target])
    side = "Right" if P.x < 0.15 else "Left"
    sx = 1 if side == "Left" else -1
    S = wpos(side + "Arm")
    length = (wpos(side + "ForeArm") - S).length + (wpos(side + "Hand") - wpos(side + "ForeArm")).length
    T = S + (P - S).normalized() * length * 0.66
    T = keep_outside(T, T + (P - T).normalized() * 0.14)
    arm_ik(D, side, T, Vector((sx * 0.5, 0.15, -1.0)))
    rd, rs = hand_axes(side)
    D[side + "Hand"] = two_axis(rd, rs, Rinv @ (P - T), Rinv @ Vector((0, 0, 1)))
    share_twist(D, side)
    for k in range(3):
        D[f"{side}HandIndex{k + 1}"] = D[side + "Hand"]
    curl_fingers(D, side, ("Middle", "Ring", "Pinky"), (72, 80, 60))
    curl_fingers(D, side, ("Thumb",), (28, 25, 20))
    D["Head"] = Quaternion(Rinv @ Vector((0, 0, 1)), math.radians(7 * (1 if P.x > 0 else -1)))
    return to_basis(D)


# ------------------------------------------------------------------ face
def face_state(vals, keys, base):
    g = lambda n: vals[keys.index(n)]
    d = lambda n: max(0.0, vals[keys.index(n)] - base[keys.index(n)])
    jaw, funnel, pucker = d("jawOpen"), d("mouthFunnel"), d("mouthPucker")
    smile = (g("mouthSmileLeft") + g("mouthSmileRight")) / 2
    frown = (d("mouthFrownLeft") + d("mouthFrownRight")) / 2
    if jaw > 0.30 and funnel > 0.20:
        mouth = (1, 2)
    elif jaw > 0.08 and (funnel > 0.20 or pucker > 0.45):
        mouth = (1, 3)
    elif pucker > 0.55:
        mouth = (1, 4)
    elif jaw > 0.24:
        mouth = (0, 3) if smile > 0.4 else (1, 5)
    elif jaw > 0.09:
        mouth = (0, 2) if smile > 0.4 else (1, 5)
    elif smile > 0.40:
        mouth = (0, 1)
    elif frown > 0.20:
        mouth = (0, 6)
    else:
        mouth = (0, 0)
    blink = (g("eyeBlinkLeft") + g("eyeBlinkRight")) / 2
    wide = (d("eyeWideLeft") + d("eyeWideRight")) / 2
    squint = (d("eyeSquintLeft") + d("eyeSquintRight")) / 2
    eyes = (2, 2) if blink > 0.68 else (2, 4) if wide > 0.25 else (0, 9) if blink > 0.50 or squint > 0.30 else (0, 0)
    up = max(d("browInnerUp"), (d("browOuterUpLeft") + d("browOuterUpRight")) / 2)
    down = (d("browDownLeft") + d("browDownRight")) / 2
    brows = (0, 2) if up > 0.22 else (0, 3) if down > 0.18 else (0, 0)
    return mouth, eyes, brows


def median(values):
    return sorted(values)[len(values) // 2]


# ------------------------------------------------------------------ dictionary signs
CACHE = {}


def load(name):
    if name not in CACHE:
        m = json.loads((MOTION / f"{name}.json").read_text(encoding="utf-8"))
        a0, a1 = m["active"]
        ratios = []
        for i in range(a0, a1 + 1):
            p = m["pose"][i]
            for _, sh_i, el_i, wr_i, *_ in SIDES:
                ratios.append((pt(p, el_i) - pt(p, sh_i)).length + (pt(p, wr_i) - pt(p, el_i)).length)
        ours = (wpos("LeftForeArm") - wpos("LeftArm")).length + (wpos("LeftHand") - wpos("LeftForeArm")).length
        calm = [i for i in list(range(0, 5)) + list(range(m["n"] - 5, m["n"])) if 0 <= i < m["n"]]
        hq = [m["head"][i] for i in calm if m["head"][i]] or [[0, 0, 0, 1]]
        x, y, z, w = [median(c) for c in zip(*hq)]
        fr = [m["face"][i] for i in calm if m["face"][i]]
        half = len(calm) // 2
        rest_y = {w_i: max(median([m["img"][i][2 * w_i + 1] for i in calm[:half]]),
                           median([m["img"][i][2 * w_i + 1] for i in calm[half:]])) for w_i in (15, 16)}
        height = [max(rest_y[w_i] - m["img"][i][2 * w_i + 1] for w_i in (15, 16)) for i in range(m["n"])]
        CACHE[name] = dict(m=m, scale=ours / median(ratios), neutral=Quaternion((w, x, y, z)).normalized(),
                           base=[median(c) for c in zip(*fr)] if fr else [0.0] * len(m["face_keys"]),
                           rest_y=rest_y, height=height, poses={})
    return CACHE[name]


def source_frame(name, i):
    c = load(name)
    m = c["m"]
    if i not in c["poses"]:
        face = face_state(m["face"][i], m["face_keys"], c["base"]) if m["face"][i] else NEUTRAL_FACE
        c["poses"][i] = (to_basis(solve(m, i, c["scale"], c["neutral"], c["rest_y"])), face)
    return c["poses"][i]


def resample(name, first, last, speed):
    """Source frames first..last of a sign video, turned into 30 fps animation frames."""
    fps = load(name)["m"]["fps"]
    length = (last - first) / fps / speed
    out = []
    for k in range(max(2, int(round(length * FPS)) + 1)):
        x = min(last - first, k / FPS * fps * speed)
        lo, hi = int(x), min(last - first, int(x) + 1)
        a, face = source_frame(name, first + lo)
        b = source_frame(name, first + hi)[0]
        pose = {n: a[n].slerp(b[n], x - lo) for n in a}
        out.append((pose, face, (first + x) / fps))
    return out


def sign_frames(name):
    """The sign itself: most of the raising of the hands at the start and the lowering at the end is cut."""
    c = load(name)
    a0, a1 = c["m"]["active"]
    fps = c["m"]["fps"]
    h = c["height"]
    peak = sorted(h[a0:a1 + 1])[int(0.8 * (a1 - a0))]
    first, last = a0, a1
    while first < a1 and first - a0 < 0.50 * fps and h[first] < 0.6 * peak:
        first += 1
    while last > first + 4 and a1 - last < 0.55 * fps and h[last] < 0.6 * peak:
        last -= 1
    return resample(name, first, last, SPEED)


def letter_frames(letter):
    """For fingerspelling only the moment where the hand holds the letter is used."""
    name = f"LETTER-{letter}"
    c = load(name)
    a0, a1 = c["m"]["active"]
    fps = c["m"]["fps"]
    h = c["height"]
    top = max(h[a0:a1 + 1])
    runs, i = [], a0
    while i <= a1:
        if h[i] >= 0.82 * top:
            j = i
            while j < a1 and h[j + 1] >= 0.82 * top:
                j += 1
            runs.append((i, j))
            i = j + 1
        else:
            i += 1
    s, e = max(runs, key=lambda r: r[1] - r[0])
    mid, half = (s + e) // 2, int(0.22 * fps)
    return name, resample(name, max(a0, mid - half), min(a1, mid + half), 1.0)


# ------------------------------------------------------------------ timeline from the plan
if args.plan:
    plan = json.loads(args.plan.read_text(encoding="utf-8"))
else:
    plan = {"segments": [{"id": "test", "items": [{"type": "sign", "sign": s, "disp": i}
                                                   for i, s in enumerate(args.signs)]}]}

poses, faces, meta, shake = [], [], [], []


def add(pose, face, info, amount=0.0):
    poses.append(pose)
    faces.append(face)
    meta.append(info)
    shake.append(amount)


def glide(a, b, seconds, face, info):
    n = max(1, int(round(seconds * FPS)))
    for k in range(1, n + 1):
        t = k / (n + 1)
        t = t * t * (3 - 2 * t)
        add({x: a[x].slerp(b[x], t) for x in a}, face, dict(info))


for seg_no, seg in enumerate(plan["segments"]):
    begin = len(poses)
    info = {"seg": seg_no, "disp": -1, "letter": -1, "sign": "", "clip": "", "t": 0.0}
    for _ in range(int(0.2 * FPS)):
        add(REST, NEUTRAL_FACE, dict(info))
    current, current_face = REST, NEUTRAL_FACE
    previous = None
    for item in seg["items"]:
        lead = ENTER if previous is None else (CLAUSE_GAP if item.get("clause") else GAP)
        if item["type"] == "point":
            target = point_pose(item["target"])
            info = {"seg": seg_no, "disp": item["disp"], "letter": -1, "sign": "POINT", "clip": "", "t": 0.0}
            glide(current, target, lead + 0.08, current_face, info)
            for _ in range(int(0.45 * FPS)):
                add(target, NEUTRAL_FACE, dict(info))
            current, current_face = target, NEUTRAL_FACE
        elif item["type"] == "spell":
            for n, letter in enumerate(item["word"]):
                name, run = letter_frames(letter)
                info = {"seg": seg_no, "disp": item["disp"], "letter": n, "sign": name, "clip": name, "t": run[0][2]}
                glide(current, run[0][0], lead if n == 0 else LETTER_GAP, run[0][1], info)
                for pose, face, t in run:
                    add(pose, face, dict(info, t=t))
                current, current_face = run[-1][0], run[-1][1]
        else:
            name = item["sign"]
            run = sign_frames(name)
            if item.get("question"):                  # the eyebrows go up for a question
                run = [(p, (f[0], f[1], (0, 2)), t) for p, f, t in run]
            info = {"seg": seg_no, "disp": item["disp"], "letter": -1, "sign": name, "clip": name, "t": run[0][2]}
            glide(current, run[0][0], lead, run[0][1], info)
            mark = len(poses)
            for pose, face, t in run:
                add(pose, face, dict(info, t=t))
            current, current_face = run[-1][0], run[-1][1]
            if item.get("negate"):                    # NOT: hold the hands still and shake the head
                no_face = ((0, 6), (0, 0), (0, 3))
                for _ in range(int(0.75 * FPS)):
                    add(current, no_face, dict(info, disp=item["not_disp"], t=run[-1][2]))
                start = max(mark, len(poses) - int(1.05 * FPS))
                for k in range(start, len(poses)):
                    x = (k - start) / max(1, len(poses) - 1 - start)
                    shake[k] = math.sin(math.pi * x) ** 0.6 * math.sin(2 * math.pi * 2.2 * (k - start) / FPS)
                    faces[k] = no_face
                current_face = no_face
        previous = item
    done = {"seg": seg_no, "disp": len(seg.get("chips", seg["items"])), "letter": -1, "sign": "", "clip": "", "t": 0.0}
    if previous is not None:
        glide(current, REST, LEAVE, NEUTRAL_FACE, done)
    for _ in range(int(0.3 * FPS)):
        add(REST, NEUTRAL_FACE, dict(done))
    while len(poses) - begin < seg.get("min_seconds", 0) * FPS:
        add(REST, NEUTRAL_FACE, dict(done))


# ------------------------------------------------------------------ smoothing (centred, so nothing lags behind)
def settings(n):
    """Smoothing width in frames and the fastest allowed turn in degrees per frame."""
    if n in ("Neck", "Head"):
        return 2.4, 7
    if "Hand" in n and n[-1].isdigit():
        return 0.8, 32
    return (0.9, 26) if n.endswith("Hand") else (1.25, 17)


def without_glitches(seq):
    """A pose that disagrees with its neighbours for only a frame or two is a tracking glitch: take the most
    central rotation of every five frames instead."""
    n_ = len(seq)
    out = []
    for i in range(n_):
        window = seq[max(0, i - 2):min(n_, i + 3)]
        out.append(max(window, key=lambda a: sum(abs(a.dot(b)) for b in window)).copy())
    return out


N = len(poses)
final = [dict() for _ in range(N)]
for n in REST:
    sig, cap = settings(n)
    r = int(2 * sig) + 1
    weights = [math.exp(-0.5 * (k / sig) ** 2) for k in range(r + 1)]
    raw = [poses[i][n] for i in range(N)]
    if "Hand" in n:
        raw = without_glitches(raw)
    seq = []
    for i in range(N):
        ref, acc = raw[i], [0.0, 0.0, 0.0, 0.0]
        for j in range(max(0, i - r), min(N, i + r + 1)):
            q = raw[j]
            w = weights[abs(j - i)] * (1 if q.dot(ref) >= 0 else -1)
            acc[0] += w * q.w
            acc[1] += w * q.x
            acc[2] += w * q.y
            acc[3] += w * q.z
        seq.append(Quaternion(acc).normalized())
    for i in range(1, N):
        if seq[i].dot(seq[i - 1]) < 0:
            seq[i].negate()
    cap = math.radians(cap)
    both = []
    for order in (range(N), range(N - 1, -1, -1)):   # limit sudden turns, once forwards and once backwards
        out, last = [None] * N, None
        for i in order:
            q = seq[i]
            if last is not None:
                ang = 2 * math.acos(max(-1.0, min(1.0, abs(last.dot(q)))))
                if ang > cap:
                    q = last.slerp(q, cap / ang)
            out[i] = last = q
        both.append(out)
    last = None
    for i in range(N):
        q = both[0][i].slerp(both[1][i], 0.5)
        if last is not None:                          # a last pass so the limit always holds
            if q.dot(last) < 0:
                q.negate()
            ang = 2 * math.acos(max(-1.0, min(1.0, abs(last.dot(q)))))
            if ang > cap:
                q = last.slerp(q, cap / ang)
        final[i][n] = last = q
fastest = {}
for n in REST:                                        # largest turn of any bone between two frames, for the test report
    group = "head" if n in ("Neck", "Head") else "fingers" if n[-1].isdigit() and "Hand" in n else \
            "hands" if n.endswith("Hand") else "arms"
    step = max((2 * math.acos(min(1.0, abs(final[i][n].dot(final[i - 1][n])))) for i in range(1, N)), default=0)
    fastest[group] = max(fastest.get(group, 0), math.degrees(step))
print("SMOOTHNESS largest turn in degrees per frame:", {k: round(v, 1) for k, v in fastest.items()})
for i in range(N):                                    # the head shake is added after smoothing so it stays clear
    if shake[i]:
        turn = Quaternion(Rinv @ Vector((0, 0, 1)), math.radians(17) * shake[i])
        final[i]["Head"] = rest["Head"].inverted() @ turn @ rest["Head"] @ final[i]["Head"]


def steady(states, hold):
    """A face picture must stay a few frames, otherwise the face flickers."""
    out, cur, count, cand = [], states[0], 0, states[0]
    for s in states:
        if s == cur:
            count = 0
        else:
            count = count + 1 if s == cand else 1
            cand = s
            if count >= hold:
                cur, count = s, 0
        out.append(cur)
    return out


mouth = steady([f[0] for f in faces], 3)
eyes = steady([f[1] for f in faces], 2)
brows = steady([f[2] for f in faces], 4)
start = 0                     # eyes shut for long mean the signer was looking down at the hands, not blinking
for i in range(N + 1):
    if i == N or eyes[i] != (2, 2):
        if i - start > 7:
            eyes[start:i] = [(0, 7)] * (i - start)
        start = i + 1
FACE_OBJECTS = (("h_Geo", mouth), ("Boy01_Eyes_Geo", eyes), ("Boy01_Brows_Geo", brows))

# the fringe and cap hide the eyebrows, which matter in sign language: bring them just in front of the hair
bro = bpy.data.objects["Boy01_Brows_Geo"]
shift = bro.matrix_world.inverted().to_3x3() @ Vector((0, -0.022, -0.006))
for v in bro.data.vertices:
    v.co += shift

# ------------------------------------------------------------------ camera and rendering
sc = bpy.context.scene
sc.render.fps = FPS
sc.frame_start, sc.frame_end = 1, N
cam = bpy.data.objects.new("Camera", bpy.data.cameras.new("Camera"))
sc.collection.objects.link(cam)
cam.data.lens = 80
cam.location = (0.0, -2.75, 1.375)
cam.rotation_euler = (math.radians(89.0), 0.0, 0.0)
sc.camera = cam
arm.hide_render = True
world = sc.world or bpy.data.worlds.new("World")
sc.world = world

sc.render.resolution_x, sc.render.resolution_y = args.size
sc.render.resolution_percentage = 100
sc.render.image_settings.file_format = "JPEG"
sc.render.image_settings.quality = 94
sc.render.engine = "BLENDER_WORKBENCH"               # fast, and its outlines make the fingers easy to read
shading = sc.display.shading
shading.light, shading.color_type = "STUDIO", "TEXTURE"
shading.show_object_outline, shading.object_outline_color = True, (0.10, 0.06, 0.04)
shading.show_cavity, shading.cavity_type = True, "BOTH"
shading.curvature_ridge_factor, shading.curvature_valley_factor = 0.3, 0.9
shading.show_shadows = shading.show_specular_highlight = False
shading.background_type = "WORLD"
world.use_nodes = False
world.color = (0.27, 0.37, 0.52)
sc.display.render_aa = "11"
sc.view_settings.view_transform = "Standard"
sc.view_settings.exposure, sc.view_settings.gamma = 0.8, 1.05

base_uv = {}
for name, _ in FACE_OBJECTS:
    layer = bpy.data.objects[name].data.uv_layers.active.data
    flat = [0.0] * (2 * len(layer))
    layer.foreach_get("uv", flat)
    base_uv[name] = flat


def show(i):
    for n, q in final[i].items():
        arm.pose.bones[PRE + n].rotation_quaternion = q
    for name, states in FACE_OBJECTS:
        dc, dr = states[i]
        mesh = bpy.data.objects[name].data
        flat = [v + (0.1 * dc if k % 2 == 0 else -0.1 * dr) for k, v in enumerate(base_uv[name])]
        mesh.uv_layers.active.data.foreach_set("uv", flat)
        mesh.update()


if args.frames:
    args.frames.mkdir(parents=True, exist_ok=True)
    timeline = [dict(m, t=round(m["t"], 3)) for m in meta]
    part, parts = args.part
    if part == 0:
        (args.frames / "timeline.json").write_text(json.dumps(timeline), encoding="utf-8")
    wanted = args.still if args.still is not None else range(1, N + 1)
    for fnum in wanted:
        if args.still is None and (fnum - 1) * parts // N != part:
            continue
        show(fnum - 1)
        sc.render.filepath = str(args.frames / f"f{fnum:05d}.jpg")
        bpy.ops.render.render(write_still=True)

# ------------------------------------------------------------------ optional: a .blend file to watch in Blender
if args.blend:
    for name, _ in FACE_OBJECTS:                      # back to the original mapping, then animate it in the material
        mesh = bpy.data.objects[name].data
        mesh.uv_layers.active.data.foreach_set("uv", base_uv[name])
    sockets = []
    for name, states in FACE_OBJECTS:
        nt = bpy.data.objects[name].material_slots[0].material.node_tree
        textures = [n for n in nt.nodes if n.type == "TEX_IMAGE"]
        coord, mapping = nt.nodes.new("ShaderNodeUVMap"), nt.nodes.new("ShaderNodeMapping")
        nt.links.new(coord.outputs["UV"], mapping.inputs["Vector"])
        for t in textures:
            nt.links.new(mapping.outputs["Vector"], t.inputs["Vector"])
        sockets.append((mapping.inputs["Location"], states))
    for i in range(N):
        for n, q in final[i].items():
            pb = arm.pose.bones[PRE + n]
            pb.rotation_quaternion = q
            pb.keyframe_insert("rotation_quaternion", frame=i + 1)
        for socket, states in sockets:
            dc, dr = states[i]
            socket.default_value = (0.1 * dc, -0.1 * dr, 0.0)
            socket.keyframe_insert("default_value", frame=i + 1)
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.62, 0.70, 0.80, 1)
    for lname, energy, rot in (("Key", 2.6, (50, 0, 28)), ("Fill", 1.5, (70, 0, -40))):
        light = bpy.data.objects.new(lname, bpy.data.lights.new(lname, "SUN"))
        light.data.energy = energy
        light.rotation_euler = tuple(math.radians(a) for a in rot)
        sc.collection.objects.link(light)
    sc.render.engine = "BLENDER_EEVEE"
    sc.view_settings.exposure, sc.view_settings.gamma = 0.0, 1.0
    sc.sync_mode = "FRAME_DROP"
    for screen in bpy.data.screens:                   # open ready to watch: textured, through the camera
        for area in screen.areas:
            if area.type == "VIEW_3D":
                space = area.spaces.active
                space.shading.type = "MATERIAL"
                space.overlay.show_overlays = False
                space.region_3d.view_perspective = "CAMERA"
    sc.frame_set(1)
    sc.render.filepath = "/" * 1000                   # overwrite the whole field, so that no folder names
    sc.render.filepath = "//"                         # of the computer used are kept in the saved file
    args.blend.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(args.blend), compress=True, relative_remap=False)
print("ANIMATED", N, "frames", round(N / FPS, 1), "seconds")
