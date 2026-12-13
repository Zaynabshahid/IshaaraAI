"""
Collage prototype: the complete YouTube lesson video and the finished PSL lesson, side by side.

  Left:  the whole YouTube video (source/Source.mp4) from start to end, with its sound.
  Right: the PSL lesson (Earth_Lesson.mp4) exactly as it was made, with AJ, captions and sign strip.

The two are kept together sentence by sentence:
  * a sentence that AJ signs: both play; the YouTube side plays the sentence with its narration, then
    waits on its last picture until AJ has finished
  * a title card of the lesson: AJ signs it, the YouTube side waits
  * a part of the YouTube video the lesson does not sign (the story at the start, short pauses, the end):
    the YouTube side plays, AJ waits, and a note says that the part is not signed yet

This is a prototype for comparing the two ways of showing a lesson. It does not change the lesson
or the pipeline; it only reads the lesson video and the files of video 1.

Usage (from this folder, with the Python of Platform/.venv):
  python make_collage.py                                   # saves Earth_Lesson_Collage.mp4 in this folder
  python make_collage.py --lesson PATH/Earth_Lesson.mp4    # a lesson video kept somewhere else
  python make_collage.py --minutes 3                       # only the first minutes, for a quick look
Needs ffmpeg (and ffprobe) on the PATH, or --ffmpeg PATH.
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

HERE = Path(__file__).resolve().parent
VIDEO = HERE.parent                                    # Platform/videos/01_earth_in_the_solar_system
PROJECT = VIDEO.parents[2]

FPS = 30
RATE = 44100
W, H = 1920, 1080
PANEL_W, PANEL_H = 944, 531                            # both videos keep their 16:9 shape
LEFT_X, RIGHT_X, PANEL_Y = 16, 960, 290
STORY_MP4 = HERE / "Story.mp4"                        # made by make_story.py
LEAD = 9                                               # the lesson shows a sentence's pictures 9 frames after it starts
BACKGROUND, HEADER = "0xf3efe6", "0x0f5257"
VIDEO_BOX = (24, 92, 1040, 585)                        # where the lesson's screen shows the picture (make_lesson.py)
STRIP_Y, STRIP_W, STRIP_H = 936, 1072, 116            # the sign strip of the lesson's screen, covered in "focus"
FOOT_NOTE = ("YouTube video, Eclipses and Movements of the Earth for kids - Solar and Lunar Eclipses - "
             "Rotation and Revolution.  Not checked by a PSL signer.")
FOOT_Y = 1052                                          # the lesson's credit line, under the sign strip
CAPTION_BOX = (34, 699, 1020, 223)                    # inside the white caption box of the lesson's screen
PAPER = "0xf0ede4"                                     # the colour of the lesson's screen around the picture
FONTS = {
    False: ["C:/Windows/Fonts/segoeui.ttf", "/System/Library/Fonts/Supplemental/Arial.ttf",
            "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"],
    True: ["C:/Windows/Fonts/segoeuib.ttf", "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
           "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"],
}


def font(bold=False):
    for f in FONTS[bold]:
        if Path(f).exists():
            return f.replace(":", "\\:")               # drawtext reads ':' as a separator
    raise SystemExit("no font found: add one to FONTS in make_collage.py")


def seek(frame):
    """A time a quarter frame before the frame, so that ffmpeg never lands on the frame after it."""
    return f"{max(0.0, (frame - 0.25) / FPS):.4f}"


def run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode:
        raise SystemExit(f"ffmpeg failed:\n{r.stderr[-3000:]}")
    return r.stdout


# ---------------------------------------------------------------- where every segment of the lesson starts
def segment_starts(video_mp4, timing, cards, cache_name):
    """The timing file gives the starts rounded to 0.1 s. The exact first frame of a segment is the frame where
    the caption area changes at once, so it is looked for near the rounded start."""
    cache = HERE / cache_name
    stamp = [2, video_mp4.stat().st_size, [t["segment"] for t in timing]]
    if cache.exists():
        saved = json.loads(cache.read_text())
        if saved["stamp"] == stamp:
            return saved["starts"], saved["frames"]
    print(f"finding the exact start of every segment of {video_mp4.name} (once)", flush=True)
    cap = cv2.VideoCapture(str(video_mp4))
    jump, before = [], None
    while True:
        ok, f = cap.read()
        if not ok:
            break
        g = cv2.cvtColor(f[700:930:4, 40:1050:4], cv2.COLOR_BGR2GRAY).astype(np.int16)
        jump.append(0.0 if before is None else float(np.abs(g - before).mean()))
        before = g
    total = len(jump)
    starts = []
    for n, t in enumerate(timing):
        guess = round(t["start_seconds"] * FPS)
        if n == 0 or cards[n] or cards[n - 1]:
            starts.append(guess)                       # a title card fades in or out slowly: the rounded start is used
            continue
        near = range(max(1, guess - 5), min(total - 1, guess + 5) + 1)
        starts.append(max(near, key=lambda i: jump[i]))
    cache.write_text(json.dumps({"stamp": stamp, "starts": starts, "frames": total}))
    return starts, total


# ---------------------------------------------------------------- word by word: the narration follows AJ's signs
PRE_ROLL = 3                                           # frames of sound kept before a word, so its start is not cut


def narration_words(source_url):
    """Every spoken word of the YouTube video with the second it starts, from YouTube's own captions.
    Fetched once with yt-dlp (it needs Node.js to read YouTube's pages) and kept in narration_words.json."""
    path = HERE / "narration_words.json"
    if not path.exists():
        ytdlp = shutil.which("yt-dlp") or str(Path(sys.executable).with_name("yt-dlp"))
        node = shutil.which("node")
        with tempfile.TemporaryDirectory() as tmp:
            cmd = [ytdlp, "-q", "--skip-download", "--write-auto-subs", "--sub-langs", "en-orig,en",
                   "--sub-format", "json3", "-o", str(Path(tmp) / "captions"), source_url]
            if node:
                cmd[1:1] = ["--js-runtimes", f"node:{node}"]
            subprocess.run(cmd, capture_output=True)
            found = sorted(Path(tmp).glob("captions*.json3"))
            if not found:
                print("YouTube's captions could not be read (yt-dlp and Node.js are needed): sentences play whole")
                return []
            events = json.loads(found[0].read_text(encoding="utf-8"))["events"]
        words = [[round((e["tStartMs"] + g.get("tOffsetMs", 0)) / 1000, 3), g["utf8"].strip().lower()]
                 for e in events if "segs" in e for g in e["segs"] if g["utf8"].strip()]
        path.write_text(json.dumps(words), encoding="utf-8")
    return json.loads(path.read_text(encoding="utf-8"))


def sign_starts(video_mp4, chip_counts, starts, ends, cache_name):
    """The frame (counted from the start of its segment) at which AJ starts each sign. The sign strip of the
    lesson shows the sign being made in orange, so every move of the orange box is the start of the next sign.
    A box counts only once it has stayed in place for STEADY frames (a page of the strip changing shows it
    for a frame or two in between). A segment where the moves do not match its number of signs gets None."""
    cache = HERE / cache_name
    stamp = [2, video_mp4.stat().st_size, chip_counts]
    if cache.exists():
        saved = json.loads(cache.read_text())
        if saved["stamp"] == stamp:
            return saved["signs"]
    print(f"reading when AJ starts each sign in {video_mp4.name} (once)", flush=True)
    x, y, w, h = 24, 940, 1040, 108                    # STRIP_BOX of make_lesson.py
    steady = 3
    cap = cv2.VideoCapture(str(video_mp4))
    result, frame = [], 0
    for n, count in enumerate(chip_counts):
        moves, before, seen, since = [], None, None, 0
        while frame < ends[n]:
            ok, f = cap.read()
            if not ok:
                break
            if frame >= starts[n] and count:
                s = f[y:y + h, x:x + w].astype(np.int16)
                orange = (np.abs(s[:, :, 2] - 217) < 30) & (np.abs(s[:, :, 1] - 96) < 30) & (np.abs(s[:, :, 0] - 59) < 30)
                box = None
                if orange.sum() >= 200:
                    ys, xs = np.nonzero(orange)
                    box = (int(xs.min()) // 6, int(ys.mean()) // 52)          # left edge, and row 0 or 1
                if box != seen:
                    seen, since = box, frame
                if box is not None and box != before and frame - since + 1 == steady:
                    moves.append(since - starts[n])
                    before = box
            frame += 1
        result.append(moves if count and len(moves) == count else None)
    cache.write_text(json.dumps({"stamp": stamp, "signs": result}))
    return result


# Spoken words that mean a sign although they are spelt differently ("spinning" is ROTATE). A stem ending in *
# matches any word that starts with it; any other stem matches the word itself and its plural.
SAME = {
    "ROTATE": ["spin*", "rotat*"], "REVOLVE": ["revolution*"], "MOVE": ["mov*"], "SOLAR SYSTEM": ["solar"],
    "TILT": ["inclin*"], "CAREFUL": ["closely"], "FINISH": ["complete"], "SAME": ["equivalent", "similar"],
    "DAY": ["day*"], "NIGHT": ["night*"], "TOWARD": ["toward*", "faces"], "NAME": ["called", "known"],
    "CORRECT": ["exactly", "right"], "WRONG": ["weren't"], "CIRCLE": ["cyclical"], "OVAL": ["elliptical"],
    "SUN": ["sun*"], "LIGHT": ["sunlight", "light"], "STRAIGHT": ["direct*"], "HEAT": ["warm*"], "COLD": ["cold*"],
    "SUMMER": ["summer*"], "WINTER": ["winter*"], "NORTH": ["north*"], "SOUTH": ["south*"],
    "NOT": ["not", "doesn't", "without"], "LINE": ["align", "line"], "HAPPEN": ["happen*", "occur*", "produced"],
    "CATEGORY": ["types"], "SEE": ["see", "observe"], "LOOK": ["look", "see"], "EXPLAIN": ["explain", "tell"],
    "MIDDLE": ["between", "middle", "front"], "COME": ["come*", "positions"], "COVER": ["cover*", "blocking"],
    "SOME": ["part"], "ALL": ["entire", "all"], "MUST": ["necessary", "have"], "PROTECT": ["cover"],
    "GLASSES": ["eyewear"], "WEAR": ["using"], "FALL": ["covers"], "COLOUR": ["colo*"], "CHANGE": ["chang*", "becomes"],
    "LUNAR ECLIPSE": ["lunar"], "EYE": ["eye*"], "EARTH": ["earth*"], "UNDERSTAND": ["understand*"],
    "YES": ["sure", "yes"], "HELP": ["help"], "HURRY": ["lose", "time"], "SCORE": ["scored"], "MARK": ["marks"],
    "TOP": ["top"], "IMPACT": ["impact", "hit*"], "SAVE": ["save", "safe"], "STUDY": ["study", "studying"],
    "LEARN": ["learn*"], "CLASS": ["class"], "NEED": ["need"], "WAIT": ["wait"], "SORRY": ["apologies"],
    "EMERGENCY": ["emergency"], "EXAM": ["exam"], "TOMORROW": ["tomorrow"], "READ": ["read"], "WRITE": ["wrote"],
    "INTERESTING": ["interesting"], "AMAZING": ["amazing"], "PASS": ["pass"], "GO": ["go", "going"],
    "WELCOME": ["welcome"], "NEW": ["new"], "READY": ["ready"], "MISSION": ["mission"], "BIG": ["gigantic"],
    "NORTH POLE": ["pole*"], "SOUTH POLE": ["pole*"], "SO": ["so", "that's"], "FAR PASS": ["pass", "distance"],
    "HIT": ["impact", "hit*"], "DANGER": ["doomed"], "REMEMBER": ["account"], "NEAR": ["close"],
    "HELLO": ["greetings", "hello"], "WOW": ["wow", "incredible", "amazing"], "CHECK": ["sure"],
}
VALUES = {"ONE": 1, "TWO": 2, "THREE": 3, "FOUR": 4, "FIVE": 5, "SIX": 6, "SEVEN": 7, "EIGHT": 8, "NINE": 9,
          "TEN": 10, "TWENTY": 20}


def matches(chip, word):
    """Whether a spoken word says what the sign shows (the first sign of a number matches the number)."""
    word = word.strip(".,!?\"")
    first = chip.split()[0]
    if word.isdigit():
        n, v = int(word), VALUES.get(first)
        return v is not None and (n == v or (v < 10 and n >= 100 and str(n)[0] == str(v)) or (v >= 20 and n // 10 * 10 == v))
    if first in VALUES:
        return word == first.lower()
    for stem in SAME.get(chip, SAME.get(first, [])):
        if word.startswith(stem[:-1]) if stem.endswith("*") else word in (stem, stem + "s"):
            return True
    key = first.lower()
    if len(key) <= 3:
        return word in (key, key + "s")
    return len(word) >= 4 and word.startswith(key[:4])


def pair_words(chips, anchors, said, from_f):
    """Which spoken words are heard exactly when AJ makes their sign. The narration can wait for AJ but never
    hurry, so a word can follow the paired word before it only if AJ takes at least as long between the two signs
    as the narration takes between the two words. Among such chains of (sign, word) the best is taken: each pair
    scores 1 (a number 1.5), less a little when the sign and the word are far apart in the sentence, and less when the first
    pair would leave AJ waiting long at the start."""
    words_f = [round(t * FPS) - from_f for t, _ in said]
    first_w, last_w = words_f[0], max(1, words_f[-1] - words_f[0])
    candidates = []
    for i, chip in enumerate(chips):
        for j, (_, wd) in enumerate(said):
            if matches(chip["text"], wd):
                place = abs(anchors[i] / max(1, anchors[-1]) - (words_f[j] - first_w) / last_w)
                number = 0.5 if wd.strip(".").isdigit() else 0.0          # a number heard with its sign matters most
                candidates.append((i, j, 1.0 + number - 0.8 * place))
    best, back = [], []
    for k, (i, j, sc) in enumerate(candidates):
        wait = abs(words_f[j] - anchors[i])            # frames that AJ, or the narration, waits at the start
        top, link = sc - wait / 90, None
        for q in range(k):
            i0, j0, _ = candidates[q]
            if i0 < i and j0 < j and anchors[i] - anchors[i0] >= words_f[j] - words_f[j0] and best[q] + sc > top:
                top, link = best[q] + sc, q
        best.append(top)
        back.append(link)
    if not candidates:
        return []
    k = max(range(len(candidates)), key=lambda q: best[q])
    chain = []
    while k is not None:
        chain.append(candidates[k][:2])
        k = back[k]
    return chain[::-1]


def narration_span(span, words):
    """The frames of the YouTube video that hold a sentence's narration: span gives roughly where its first and
    last word are said (narration.json); the edges are put just before the first word and after the last one."""
    said = [t for t, _ in words if span[0] <= t <= span[1]]
    if not said:
        return round(span[0] * FPS), round(span[1] * FPS)
    after = next((t for t, _ in words if t > said[-1]), said[-1] + 1)
    return round((said[0] - 0.12) * FPS), round(min(after - 0.05, said[-1] + 0.9) * FPS)


def narration_pieces(span, chips, anchors, words):
    """The sentence's narration cut into pieces, so that every spoken word that is paired with a sign is heard
    when AJ's hands reach that sign (anchors: the frame of each sign, counted from the start of the part).
    Returns ([(from frame, to frame, frame in the part where the piece starts), ...], how late each paired word
    is heard in frames). A word can only be late where AJ signs faster than the narration speaks."""
    from_f, to_f = span
    said = [(t, wd) for t, wd in words if from_f <= t * FPS < to_f and not wd.startswith("[")]
    pairs = pair_words(chips, anchors, said, from_f) if anchors and said else []
    if not pairs:
        return [(from_f, to_f, anchors[0] if anchors else LEAD)], []
    pieces, late = [], []
    for i, j in pairs:
        word_f = max(from_f, round(said[j][0] * FPS) - PRE_ROLL)
        target = anchors[i] - PRE_ROLL
        if not pieces:
            # the words before the first paired one are heard just before the part (AJ still waiting) if needed
            start = max(from_f, word_f - target)
            pieces.append([start, None, target - (word_f - start)])
            late.append(0)
            continue
        piece_from, _, piece_out = pieces[-1]
        on_its_own = piece_out + (word_f - piece_from)             # when the word is heard if nothing waits
        if target > on_its_own and word_f > piece_from:
            pieces[-1][1] = word_f
            pieces.append([word_f, None, target])
            late.append(0)
        else:
            late.append(on_its_own - target)
    pieces[-1][1] = to_f
    return [tuple(p) for p in pieces], late


def arrive(segment, i):
    """Frames from the moment the strip shows sign i to the moment AJ's hands reach it. The strip changes when AJ
    starts moving to the sign; the move takes GAP, CLAUSE_GAP or ENTER seconds (animate_aj.py)."""
    items = segment["items"]
    k = next((k for k, it in enumerate(items) if it.get("disp") == i), None)
    if k is None:                                      # NOT after a sign: the head shakes at once
        return 0
    seconds = 0.34 if k == 0 else (0.34 if items[k].get("clause") else 0.22)
    if items[k]["type"] == "point":
        seconds += 0.08
    return round(seconds * FPS)


# ---------------------------------------------------------------- the plan: what each side shows, part by part
def make_plan(lesson_mp4, segments, starts, total, source_frames, story, span, sync):
    """A list of parts. Each part: frames, right side (play: video file, first frame, frames to play, then the last
    one held; or hold: video file and frame), left side (YouTube: the pieces of a sentence's narration, a stretch
    played on, or a held frame).
    story: the story sentences AJ signs in Story.mp4, as (segment, first frame, end frame), or an empty list.
    span(segment): the frames of the YouTube video where the sentence is said.
    sync(segment, its video): the narration cut to follow AJ's signs (see narration_pieces)."""
    ends = starts[1:] + [total]
    plan, at = [], 0                                   # at: the YouTube frame reached so far
    last = (lesson_mp4, 0)                             # the right side's video and the frame after the last one shown

    def add(frames, right, youtube, note=False):
        nonlocal last
        plan.append({"frames": frames, "right": right, "youtube": youtube, "note": note})
        if right[0] == "play":
            last = (right[1], right[2] + right[3])

    def sentence(seg, mp4, first, length):
        """AJ signs the sentence; the narration follows. If the narration needs longer, AJ waits at the end."""
        nonlocal at
        pieces, late = sync(seg, mp4)
        if pieces[0][0] - at >= 3:
            # the words said before the first sign: heard while AJ is still at rest, so that the first sign
            # comes with its word
            add(pieces[0][0] - at, ("hold", last[0], max(0, last[1] - 4)), ("play", at, pieces[0][0]))
        at = max(at, pieces[0][0])
        need = max(out + (b - a) for a, b, out in pieces) + 3
        add(max(length, need), ("play", mp4, first, length), ("pieces", pieces))
        plan[-1]["late"] = late
        at = max(at, span(seg)[1])

    def unsigned(until):
        """The YouTube video plays on up to the frame until. A story sentence in that stretch is signed by AJ
        (from Story.mp4); in the rest AJ waits, with the note that the part is not signed yet."""
        for seg, first, end in story:
            a, b = span(seg)
            if a < until and b > at:                   # not played yet (its first word may touch the last one's end)
                stretch(a)
                sentence(seg, STORY_MP4, first, end - first)
        stretch(until)

    def stretch(until):
        nonlocal at
        if until - at >= 3:
            hold = max(0, last[1] - 4)                 # a few frames before the next fade
            add(until - at, ("hold", last[0], hold), ("play", at, until), note=True)
        at = max(at, until)

    def next_clip(n):
        return next((s for s in segments[n:] if not s.get("card")), None)

    for n, seg in enumerate(segments):
        length = ends[n] - starts[n]
        clip = next_clip(n)
        if n > 0 and (seg.get("card") or not segments[n - 1].get("card")):
            # the parts of the YouTube video before this sentence (or before the title cards that lead to it);
            # after the last sentence: the rest of the YouTube video, before the closing card
            unsigned(span(clip)[0] if clip else source_frames)
        if seg.get("card"):
            add(length, ("play", lesson_mp4, starts[n], length), ("hold", min(at or 3 * FPS, source_frames - 1)))  # at the start: the logo
        else:
            sentence(seg, lesson_mp4, starts[n], length)
    unsigned(source_frames)                            # anything left of the YouTube video
    return plan


# ---------------------------------------------------------------- drawing one part
def render_part(ffmpeg, part, source, heading, grade, credit, out_video, out_audio, layout="focus", show_strip=True):
    """layout "focus": the lesson's own screen, with the YouTube video and its sound in place of the lesson's
    picture (one picture, AJ large, the captions and the sign strip under the picture). layout "side-by-side": the
    YouTube video and the whole lesson next to each other."""
    focus = layout == "focus"
    yw, yh = (VIDEO_BOX[2], VIDEO_BOX[3]) if focus else (PANEL_W, PANEL_H)
    size = "" if focus else f",scale={PANEL_W}:{PANEL_H}"
    n = part["frames"]
    seconds = n / FPS
    inputs, chains = [], []

    # right side: the lesson, or AJ signing the story
    kind, right_mp4, frame = part["right"][:3]
    if kind == "play":
        played = part["right"][3]
        inputs += ["-ss", f"{seek(frame)}", "-t", f"{played / FPS + 0.5:.4f}", "-i", str(right_mp4)]
        chains.append(f"[0:v]setpts=PTS-STARTPTS,fps={FPS},trim=end_frame={played}{size},"
                      f"tpad=stop_mode=clone:stop_duration={seconds + 1:.3f},trim=end_frame={n}[psl]")
    else:
        inputs += ["-ss", f"{seek(frame)}", "-t", "0.5", "-i", str(right_mp4)]
        note = ""
        if part["note"] and not focus:
            note = (f",drawbox=x=0:y={PANEL_H - 60}:w={PANEL_W}:h=60:color=0x0f5257@0.85:t=fill,"
                    f"drawtext=fontfile='{font(True)}':text='This part of the video is not signed yet':"
                    f"fontsize=28:fontcolor=white:x=(w-tw)/2:y={PANEL_H - 45}")
        chains.append(f"[0:v]trim=end_frame=1,setpts=PTS-STARTPTS,fps={FPS}{size}{note},"
                      f"tpad=stop_mode=clone:stop_duration={seconds + 1:.3f},trim=end_frame={n}[psl]")

    # left side: the YouTube video, and the sound
    yt = part["youtube"]
    if yt[0] == "hold":
        inputs += ["-ss", f"{seek(yt[1])}", "-t", "0.5", "-i", str(source)]
        chains.append(f"[1:v]trim=end_frame=1,setpts=PTS-STARTPTS,fps={FPS},scale={yw}:{yh},"
                      f"tpad=stop_mode=clone:stop_duration={seconds + 1:.3f},trim=end_frame={n}[yt]")
        audio = f"aevalsrc=0|0:s={RATE}:d={seconds + 1:.3f}"
    elif yt[0] == "pieces":
        # the sentence in pieces: each piece starts when AJ signs its first word, then the picture waits
        pieces = yt[1]
        bounds = [p[2] for p in pieces] + [n]
        videos, sounds = [], []
        for k, (start, end, out) in enumerate(pieces):
            slot = bounds[k + 1] - (0 if k == 0 else out)                  # the first slot also holds the wait before it
            before = out if k == 0 else 0
            length = (end - start) / FPS
            inputs += ["-ss", f"{seek(start)}", "-t", f"{length:.4f}", "-i", str(source)]
            chains.append(f"[{k + 1}:v]setpts=PTS-STARTPTS,fps={FPS},scale={yw}:{yh},"
                          f"tpad=start_mode=clone:start_duration={before / FPS:.4f}:stop_mode=clone:stop_duration={seconds + 1:.3f},"
                          f"trim=end_frame={slot},setpts=PTS-STARTPTS[y{k}]")
            chains.append(f"[{k + 1}:a]asetpts=PTS-STARTPTS,aresample={RATE},aformat=sample_fmts=s16:channel_layouts=stereo,"
                          f"afade=t=in:d=0.02,afade=t=out:st={max(0.0, length - 0.03):.4f}:d=0.03,"
                          f"adelay={round(before / FPS * 1000)}:all=1,apad,atrim=end_sample={slot * RATE // FPS},"
                          f"asetpts=PTS-STARTPTS[s{k}]")
            videos.append(f"[y{k}]")
            sounds.append(f"[s{k}]")
        chains.append(f"{''.join(videos)}concat=n={len(pieces)}:v=1:a=0[yt]")
        chains.append(f"{''.join(sounds)}concat=n={len(pieces)}:v=0:a=1[ytsound]")
        audio = "[ytsound]asetpts=PTS-STARTPTS,apad"
    else:
        start, end = yt[1], yt[2]
        lead = 0
        inputs += ["-ss", f"{seek(start)}", "-t", f"{(end - start) / FPS:.4f}", "-i", str(source)]
        chains.append(f"[1:v]setpts=PTS-STARTPTS,fps={FPS},scale={yw}:{yh},"
                      f"tpad=start_mode=clone:start_duration={lead / FPS:.4f}:stop_mode=clone:stop_duration={seconds + 1:.3f},"
                      f"trim=end_frame={n}[yt]")
        audio = (f"[1:a]asetpts=PTS-STARTPTS,aresample={RATE},aformat=sample_fmts=s16:channel_layouts=stereo,"
                 f"adelay={round(lead / FPS * 1000)}:all=1,apad")
    chains.append(f"{audio},aformat=sample_fmts=s16:sample_rates={RATE}:channel_layouts=stereo,"
                  f"atrim=end_sample={n * RATE // FPS}[a]")

    if focus:
        # the lesson's screen: the strip is covered with the paper colour; the YouTube video takes the place of
        # the lesson's picture, except on a title card, which the lesson shows itself
        strip = "null"                                 # the sign strip stays (with --no-strip it is covered)
        if part["note"] or not show_strip:
            strip = f"drawbox=x=0:y={STRIP_Y}:w={STRIP_W}:h={STRIP_H}:color={PAPER}:t=fill"
        if part["note"]:                               # AJ waits: the caption box is emptied and says so
            x, y, w, h = CAPTION_BOX
            strip += (f",drawbox=x={x}:y={y}:w={w}:h={h}:color=white:t=fill,"
                      f"drawtext=fontfile='{font()}':text='This part of the video is not signed yet':"
                      f"fontsize=32:fontcolor=0x69767e:x={x}+({w}-tw)/2:y={y}+({h}-th)/2")
        # the lesson's credit line at the bottom is replaced by the YouTube video's full title (so that it can be
        # found on YouTube) and a note that the signs are not checked yet
        strip += (f",drawbox=x=0:y={FOOT_Y}:w={STRIP_W}:h={H - FOOT_Y}:color={PAPER}:t=fill,"
                  f"drawtext=fontfile='{font()}':text='{FOOT_NOTE}':fontsize=16:"
                  f"fontcolor=0x5d6a72:x=24:y={FOOT_Y + 5}")
        if part["youtube"][0] == "hold" and part["right"][0] == "play":
            chains.append(f"[psl]{strip}[v];[yt]nullsink")
        else:
            tag = (f"drawbox=x=0:y=0:w=470:h=38:color=black@0.55:t=fill,"
                   f"drawtext=fontfile='{font()}':text='Original YouTube video, Smile and Learn English':fontsize=21:"
                   f"fontcolor=white:x=12:y=9")
            chains.append(f"[yt]{tag}[ytt];[psl]{strip}[pslc];[pslc][ytt]overlay=x={VIDEO_BOX[0]}:y={VIDEO_BOX[1]}[v]")
    else:
        label = f"fontfile='{font(True)}':fontsize=34:fontcolor={HEADER}:y={PANEL_Y - 52}"
        chains.append(
            f"color=c={BACKGROUND}:s={W}x{H}:r={FPS},trim=end_frame={n},"
            f"drawbox=x=0:y=0:w={W}:h=76:color={HEADER}:t=fill,"
            f"drawtext=fontfile='{font(True)}':text='{heading}':fontsize=34:fontcolor=white:x=28:y=20,"
            f"drawtext=fontfile='{font()}':text='{grade}  -  collage prototype':fontsize=26:fontcolor=white:x=w-tw-28:y=24,"
            f"drawtext={label}:text='Original YouTube video':x={LEFT_X}+({PANEL_W}-tw)/2,"
            f"drawtext={label}:text='The same lesson in Pakistan Sign Language':x={RIGHT_X}+({PANEL_W}-tw)/2,"
            f"drawtext=fontfile='{font()}':text='{credit}':fontsize=18:fontcolor=0x5d6a72:x=28:y={H - 40}[bg];"
            f"[bg][yt]overlay=x={LEFT_X}:y={PANEL_Y}[l];[l][psl]overlay=x={RIGHT_X}:y={PANEL_Y}[v]")

    run([ffmpeg, "-v", "error", "-y", *inputs, "-filter_complex", ";".join(chains),
         "-map", "[v]", "-frames:v", str(n), "-c:v", "libx264", "-preset", "medium", "-crf", "20",
         "-pix_fmt", "yuv420p", "-r", str(FPS), "-video_track_timescale", "15360", "-an", str(out_video),
         "-map", "[a]", "-c:a", "pcm_s16le", str(out_audio)])


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--lesson", type=Path, help="the PSL lesson video (default: output/Earth_Lesson.mp4 of video 1, "
                                                "or Earth_Lesson.mp4 in the project folder)")
    ap.add_argument("--out", type=Path, default=HERE / "Earth_Lesson_Collage.mp4")
    ap.add_argument("--minutes", type=float, help="only the first minutes, for a quick look")
    ap.add_argument("--layout", choices=["focus", "side-by-side"], default="focus",
                    help="focus (default): the lesson's screen with the YouTube video and its sound in place of its "
                         "picture; side-by-side: the YouTube video next to the whole lesson")
    ap.add_argument("--no-strip", action="store_true", help="focus layout without the sign strip")
    ap.add_argument("--word-by-word", action="store_true",
                    help="cut the narration so that each spoken word is heard with its sign (it then pauses often, "
                         "because AJ signs about 3 times slower than the narrator speaks)")
    ap.add_argument("--ffmpeg", default=shutil.which("ffmpeg") or "ffmpeg")
    args = ap.parse_args()

    lesson = json.loads((VIDEO / "script" / "Lesson.json").read_text(encoding="utf-8"))
    name = lesson.get("file_name", "Earth_Lesson")
    timing = json.loads((VIDEO / "output" / f"{name}_timing.json").read_text(encoding="utf-8"))
    lesson_mp4 = args.lesson or next((p for p in (VIDEO / "output" / f"{name}.mp4", PROJECT / f"{name}.mp4") if p.exists()),
                                     VIDEO / "output" / f"{name}.mp4")
    source = VIDEO / "source" / "Source.mp4"
    for f in (lesson_mp4, source):
        if not f.exists():
            raise SystemExit(f"{f} is missing")
    segments = lesson["segments"]
    if [t["segment"] for t in timing] != [s["id"] for s in segments]:
        raise SystemExit(f"{name}_timing.json does not belong to Lesson.json")

    ffprobe = str(Path(args.ffmpeg).with_name("ffprobe" + Path(args.ffmpeg).suffix)) if Path(args.ffmpeg).parent != Path() else "ffprobe"
    source_seconds = float(run([ffprobe, "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(source)]))
    starts, total = segment_starts(lesson_mp4, timing, [bool(s.get("card")) for s in segments], "segment_starts.json")
    story = []
    if STORY_MP4.exists():                             # AJ signs the story too (made by make_story.py)
        story_lesson = json.loads((HERE / "story_script" / "Lesson.json").read_text(encoding="utf-8"))
        story_timing = json.loads((HERE / "Story_timing.json").read_text(encoding="utf-8"))
        s_starts, s_total = segment_starts(STORY_MP4, story_timing, [False] * len(story_timing), "story_starts.json")
        s_ends = s_starts[1:] + [s_total]
        story = list(zip(story_lesson["segments"], s_starts, s_ends))
    else:
        print("Story.mp4 is not there (make_story.py makes it): the story parts are shown with AJ waiting")
    # when AJ starts each sign, and which words the narration says when: the narration then follows the signs
    sys.path.insert(0, str(PROJECT / "Platform" / "pipeline"))
    sys.dont_write_bytecode = True
    import make_lesson as ml                           # only read: build_plan gives the signs of every sentence
    import paths
    rules = ml.read(paths.SIGNS / "Rules.json")
    words = narration_words(json.loads((VIDEO / "script" / "Glosses.json").read_text(encoding="utf-8"))["source_video"])
    narration = json.loads((HERE / "narration.json").read_text(encoding="utf-8"))
    chips, anchors = {}, {}
    for mp4, script, seg_list, seg_starts, seg_total, cache in (
            [(lesson_mp4, VIDEO / "script", segments, starts, total, "sign_starts.json")]
            + ([(STORY_MP4, HERE / "story_script", [s for s, _, _ in story], s_starts, s_total, "story_sign_starts.json")]
               if story else [])):
        built = ml.build_plan({"segments": seg_list}, ml.read(script / "Glosses.json"), rules, None)
        counts = [0 if s.get("card") else len(s["chips"]) for s in built]
        found = sign_starts(mp4, counts, seg_starts, seg_starts[1:] + [seg_total], cache)
        for s, f in zip(built, found):
            chips[(mp4, s["id"])] = s["chips"]
            anchors[(mp4, s["id"])] = [m + arrive(s, i) for i, m in enumerate(f)] if f else None

    def span(seg):
        return narration_span(narration.get(seg["id"], seg["video"]), words)

    def sync(seg, mp4):
        signs = anchors[(mp4, seg["id"])]
        if args.word_by_word:
            return narration_pieces(span(seg), chips[(mp4, seg["id"])], signs, words)
        # the whole sentence without pauses, starting as AJ's hands reach the first sign
        first, end = span(seg)
        return [(first, end, max(0, signs[0] - PRE_ROLL) if signs else LEAD)], []

    plan = make_plan(lesson_mp4, segments, starts, total, round(source_seconds * FPS), story, span, sync)
    sentences = [p for p in plan if p["youtube"][0] == "pieces"]
    late = [x for p in sentences for x in p["late"]]
    if args.word_by_word:
        print(f"{len(sentences)} sentences, {sum(len(p['youtube'][1]) for p in sentences)} pieces of narration; "
              f"{len(late)} spoken words fall on their sign, {sum(x <= 3 for x in late)} of them within 0.1 s", flush=True)
    else:
        print(f"{len(sentences)} sentences, each played whole as AJ starts it", flush=True)
    if args.minutes:
        keep, used = [], 0
        for p in plan:
            if used >= args.minutes * 60 * FPS:
                break
            keep.append(p)
            used += p["frames"]
        plan = keep

    heading = lesson["heading"]
    grade = lesson["grade"]
    credit = (f"Left, the YouTube video by {lesson.get('pictures_credit', '')}. Right, Ishaara AI, with signs from the "
              f"Pakistan Sign Language dictionary, psl.org.pk (FESF). Draft, not yet checked by a PSL signer.")
    frames = sum(p["frames"] for p in plan)
    print(f"{len(plan)} parts, {frames / FPS / 60:.1f} minutes", flush=True)

    work = Path(tempfile.mkdtemp(prefix="collage_"))
    try:
        videos, audios = [], []
        for k, part in enumerate(plan):
            v, a = work / f"p{k:03d}.mp4", work / f"p{k:03d}.wav"
            render_part(args.ffmpeg, part, source, heading, grade, credit, v, a, args.layout, not args.no_strip)
            videos.append(v)
            audios.append(a)
            print(f"  part {k + 1}/{len(plan)}", flush=True)
        (work / "v.txt").write_text("".join(f"file '{v}'\n" for v in videos))
        (work / "a.txt").write_text("".join(f"file '{a}'\n" for a in audios))
        args.out.parent.mkdir(parents=True, exist_ok=True)
        run([args.ffmpeg, "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(work / "v.txt"),
             "-f", "concat", "-safe", "0", "-i", str(work / "a.txt"), "-map", "0:v", "-map", "1:a",
             "-c:v", "copy", "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", str(args.out)])
    finally:
        shutil.rmtree(work, ignore_errors=True)
    print(f"made {args.out}  ({frames / FPS / 60:.1f} minutes)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
