# 3D Avatar Pipeline — States of Matter (From Scratch)

## How 7 gloss clips become a full lesson

PSL lessons are **not word-for-word English translation**. They use **glosses** — key concept signs in sequence — plus on-screen text for full sentences.

| Order | Gloss | Sign clip | Caption explains (what students read) |
|-------|-------|-----------|--------------------------------------|
| 1 | MATTER | `01_matter.mp4` | Matter is anything that has mass and takes up space. |
| 2 | THREE | `02_three.mp4` | Matter exists in three main states. |
| 3 | SOLID | `03_solid.mp4` | Solid — ice, wood, stone. Fixed shape. |
| 4 | LIQUID | `04_liquid.mp4` | Liquid — water, milk. Takes shape of container. |
| 5 | GAS | `05_gas.mp4` | Gas — air, steam. Spreads everywhere. |
| 6 | HEAT | `06_heat.mp4` | Heat can change state — ice melts, water boils. |
| 7 | CHANGE | `07_change.mp4` | Solid, liquid, and gas can change from one to another. |

**Together** = full States of Matter lesson (~45 sec).  
The **signs** carry concepts; the **captions** carry complete explanation. This is standard practice in deaf education worldwide.

---

## End-to-end pipeline (what you are building)

```
7 gloss clips  →  merge  →  MediaPipe  →  Rokoko  →  Blender  →  lesson MP4  →  web app
```

### Step 0 — Tools (install once)

| Tool | Link |
|------|------|
| Python 3.11+ | https://www.python.org/downloads/ |
| Blender 4.x | https://www.blender.org/download/ |
| FFmpeg | `winget install ffmpeg` |
| Mixamo account | https://www.mixamo.com |
| Rokoko Vision | https://www.rokoko.com/products/vision |

```powershell
cd D:\IshaaraAI\prototype\scripts
pip install -r requirements.txt
```

---

### Step 1 — Sign library (DONE)

Your clips in `prototype/data/source/clips/`:

```
01_matter.mp4  02_three.mp4  03_solid.mp4  04_liquid.mp4
05_gas.mp4     06_heat.mp4    07_change.mp4
```

Merged video: `prototype/data/source/states_of_matter_source.mp4`

---

### Step 2 — Extract motion (DONE)

```powershell
cd D:\IshaaraAI\prototype\scripts
python extract_pose.py `
  --input ../data/source/states_of_matter_source.mp4 `
  --output ../data/keyframes/states_of_matter.json `
  --preview ../output/pose_preview.mp4
```

Result: 621 frames of pose + hand data. This is the avatar's "muscle memory."

---

### Step 3 — Get ONE rigged 3D character (Mixamo only)

**Rule: use only Mixamo. Do not mix custom Blender characters (Newton, etc.).**

1. Go to https://www.mixamo.com
2. Pick a friendly, modest character (e.g. "Amy", "James")
3. Download as **FBX · T-Pose · Without Skin** → save to:
   ```
   D:\IshaaraAI\assets\imports\character.fbx
   ```
4. Open Blender → File → Import → FBX → import `character.fbx`
5. Confirm: select Armature, move a bone → mesh moves with it
6. File → Save As → `D:\IshaaraAI\assets\avatar\lesson_avatar.blend`

---

### Step 4 — Retarget signing motion (Rokoko)

1. Open **Rokoko Vision** (free tier works for prototype)
2. Upload `states_of_matter_source.mp4`
3. Wait for processing → preview skeleton on your video
4. Export animation for Blender (FBX with animation)
5. In Blender, open `lesson_avatar.blend`
6. File → Import → FBX → import Rokoko export
7. Play timeline → **Mixamo character should sign**

**If hands look wrong:** acceptable for prototype — upper body + clear hand motion matters most.

**If import fails:** delete extra armatures; keep only Mixamo rig + one mesh.

---

### Step 5 — Render avatar lesson video

In Blender:

1. Delete any extra objects / duplicate rigs in the scene
2. Frame camera on upper body (shoulders + hands visible)
3. Plain light background (white or soft blue)
4. Output:
   - Path: `D:\IshaaraAI\prototype\output\states_of_matter.mp4`
   - Resolution: 1280×720, 30 fps
   - Engine: **EEVEE** (faster than Cycles)
5. Render → Render Animation

---

### Step 6 — Add captions (synced to each gloss)

Captions must match **clip boundaries**, not equal time splits.

Use gloss timing from clip durations, or add timestamps manually to `states_of_matter.json`:

```json
"gloss_sequence": [
  { "gloss": "MATTER", "start_sec": 0.0, "end_sec": 3.2, "spoken_en": "..." }
]
```

Burn captions in Blender (VSE text strips) or with ffmpeg after render.

---

### Step 7 — Demo web app

```powershell
cd D:\IshaaraAI\prototype
python -m http.server 8080
```

Open: http://localhost:8080/web/index.html

---

## Folder structure

```
IshaaraAI/
├── docs/
│   ├── IshaaraAI_FYP_Project_Proposal.html    ← print to PDF for submission
│   └── avatar_pipeline.md       ← this guide
├── assets/
│   ├── imports/character.fbx    ← Mixamo character
│   └── avatar/lesson_avatar.blend
├── prototype/
│   ├── data/
│   │   ├── gloss/states_of_matter.json
│   │   ├── keyframes/states_of_matter.json
│   │   └── source/
│   │       ├── states_of_matter_source.mp4
│   │       └── clips/ (7 gloss MP4s)
│   ├── output/
│   │   ├── pose_preview.mp4
│   │   └── states_of_matter.mp4   ← final avatar lesson
│   ├── scripts/
│   │   ├── extract_pose.py
│   │   └── requirements.txt
│   └── web/index.html
```
