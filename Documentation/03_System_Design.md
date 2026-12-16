# System design

## Overall idea

We separate two jobs. The production side (the pipeline) turns a lecture video into a PSL lesson. The delivery side (the website) is where students find and watch the finished lessons. Because lessons are rendered in advance, students only need to play a video.

A signed lesson does not translate every English word. The signs carry the key ideas in sign language order, and the captions carry the full sentences.

## Planned architecture (proposal)

1. Pick a syllabus topic.
2. Find and score candidate lecture videos.
3. Transcribe the chosen video (Whisper) and translate it if needed.
4. Convert sentences into PSL glosses with a language model, limited to signs in the sign library.
5. Look up each gloss in the sign library (motion captured signs).
6. Move a 3D avatar with that motion and render the lesson.
7. Add captions and publish to a curated library.

## What the MVS implements

```mermaid
flowchart LR
  A[Syllabus topic] --> B[Video search and scoring]
  B --> C[Transcript and gloss sequence]
  C --> D[Sign videos from PSL.org.pk]
  D --> E[Trim to one performance]
  E --> F[Read hands, face and body]
  F --> G[Animate AJ in Blender]
  G --> H[Compose captions, pictures and sign strip]
  H --> I[Lesson video]
```

How this pipeline grew out of our earlier attempts is described in [06_Progress_and_Roadmap.md](06_Progress_and_Roadmap.md).

## Project folders

```
Documentation/                      project documents (this folder)
Platform/
    frontend/                       website for learners and admins (Next.js), with its own README
    backend/                        the shared database: supabase/schema.sql
    pipeline/                       scripts used for every lesson video
    library/                        shared by all videos
        signs/                      sign videos, dictionary list, sources, rules, trims
        motion/                     motion data of each sign
        avatars/                    AJ/ and Earlier_Avatars/
        models/                     MediaPipe model files
    videos/                         one folder for each lesson video
        01_earth_in_the_solar_system/
            source/                 source video, transcript, video scores, syllabus
            script/                 gloss sequence, lesson file with captions, sign order
            tests/                  five sign avatar test
            output/                 finished video and the start time of every part
        02_characteristics_of_living_things/   the same folders for lesson 2
    prototype/                      earlier States of Matter demo and its start file
Research/                           Literature_Review/ and Curriculum/
Submissions/                        Proposal_Defense/ (with the report charts) and Drafts/
README.md                           short map of the project
LICENSE
```

Anything used by more than one video is kept in `pipeline` or `library`. Anything that belongs to one video stays in the folder of that video.

## Modules

All scripts are in `Platform/pipeline`. The folder locations they use are set in one file, `paths.py`, and the scripts that work on a lesson take the video folder with `--video`. In the table, `script/`, `source/`, `tests/` and `output/` are folders of one video.

| Module | Script | Input | Output |
|---|---|---|---|
| Sign download | `download_signs.py` | `script/Glosses.json`, `library/signs/Rules.json` | `library/signs/videos/`, `library/signs/Sources.*`, `script/Order.json` |
| Sign trimming | `trim_signs.py` | `library/signs/videos/` | One performance per video, `library/signs/Trims.json` |
| Motion reading | `read_motion.py` (uses `extract_motion.py` and `postprocess.py`) | Sign videos, `library/models/` | `library/motion/<SIGN>.json` |
| Avatar animation | `animate_aj.py` (runs in Blender) | `library/avatars/AJ/AJ.blend`, `library/motion/`, lesson plan | Rendered avatar frames |
| Lesson builder | `make_lesson.py` | `script/Lesson.json`, `source/Source.mp4` and the above | `output/Earth_Lesson.mp4` |
| Video compression | `compress.py` (runs in Blender) | Frames or a video | Compact H.264 video |
| Sign check | `make_video.py` | A few signs | Side by side video of the real signer and AJ in `tests/` |

`extract_motion.py` and `postprocess.py` were first written for our browser prototype. They are now in the pipeline folder because the lesson videos use them too. Run on their own, they still rebuild the data of the prototype.

## Website and database

```mermaid
flowchart LR
  P[Pipeline: lesson videos on the computer] --> W[Website: Next.js]
  W --> L[Learners: grade, subject, playlist, watch]
  W --> A[Admins: upload, hide, delete, people]
  W <--> S[(Supabase: accounts and data)]
  W <--> R[(Cloudflare R2: uploaded video files)]
```

The website is in `Platform/frontend` (how to run it is in its README).

* **Learners** open the first page and the login, then Home with the grades, a grade with its subjects, a subject with its playlist, and the watch page with the player, the parts of the lesson and the playlist at the side. About us, FAQs, Contact us, Profile, Settings and Log out are reached from the navigation bar. Settings has light and dark themes, larger text and a switch for animations.
* **Admins** have a dashboard and pages to upload a video, remove a video, see the lesson library, and (for managers) approve new admins.
* **Lessons** come from two places: the signed lessons made by the pipeline, which stay on the computer, and the videos admins upload. The page `api/lessons` joins both and leaves out what is hidden or deleted. Each lesson is filed under its grade and subject from its "grade" tag, for example "Grade 4 Science".

The shared database (`Platform/backend/supabase/schema.sql`) has three tables:

| Table | What it holds |
|---|---|
| `profiles` | Every account: name, email and role (learner, admin or manager), and whether a learner asked to be an admin. Passwords are kept by Supabase Auth, never in these tables |
| `videos` | The details of each uploaded video (title, grade, subject, chapter, source link, parts); the file itself is in Cloudflare R2 |
| `lesson_settings` | Which signed lessons are hidden or deleted |

Who may do what is decided in the database itself (row level security): anyone reads the lessons on the site, a signed in user reads their own profile, an admin uploads, hides and deletes, and only a manager approves admins and changes roles. The video files are private and are played through signed links that the website's server makes. The keys are kept in `Platform/frontend/.env.local`, which is never put on GitHub.

## Data

### Sign library and recordings

We keep two things apart.

| Term | What it means | Size |
|---|---|---|
| Sign library | Every sign our lessons can use, taken from the PSL.org.pk dictionary or recorded by us. It is shared by all videos | No fixed size. It grows with every video. Today it holds 169 dictionary videos |
| Signs to record | Curriculum signs that the web does not provide properly: no entry, only a substitute with another meaning, or a classifier movement. They are to be recorded with a fluent PSL signer | A first set of about 100. None recorded yet |

The figure of about 100 therefore does not limit the library, and dictionary signs do not count towards it. The proposal planned a sign bank of 100 curriculum glosses that would all be recorded by a fluent signer. We changed this when we began to take existing signs from the dictionary. The submitted proposal and presentations still describe the earlier plan.

The library is shared, so each sign is downloaded and read only once.

| Item | Where in `Platform/library` |
|---|---|
| Sign video, cut to one performance | `signs/videos/<SIGN>.mp4` |
| Source dictionary entry, Urdu label, match status | `signs/Sources.csv` and `Sources.json` |
| Motion data (body, hands, face, head) | `motion/<SIGN>.json` |
| Substitutes and replacements | `signs/Rules.json` |

The library follows the sign bank data model of the proposal (gloss ID, source video, motion data, captions, curriculum tag, review status). The review status is still open for every sign, because no PSL signer has reviewed them.

A gloss name always means one dictionary entry. If a later video needs a different meaning of a word, it gets its own gloss name. The download script does not replace an existing entry unless it is told to.

### Motion file

Each file stores, for every video frame: 33 body points (3D estimate and picture position), 21 points for each hand, 52 face values, the head turn, and the range of frames in which the sign happens.

### Lesson files

These are kept in the `script` folder of each video.

| File | What it holds |
|---|---|
| `Glosses.json` | The gloss sequence with the times of the source video |
| `Lesson.json` | Lesson order, title cards, simple English and Urdu captions, the seconds of the source video shown for each caption, and the picture credit |
| `Order.json` | The signs of every part, written by the download script |

## How the avatar signs

* **Retargeting.** Each bone of AJ is turned to point the way the matching part of the signer points. Parents are solved before children.
* **Arms.** Two bone inverse kinematics puts AJ's wrist where the signer's wrist is, scaled to AJ's arm length.
* **Face area.** AJ has a large cartoon head, so near the face we place the hand relative to the nose and enlarge the distances. Positions near the face are measured in the picture, because the 3D estimate places the face too low.
* **Safety rules.** Hands are pushed forward if they would pass into the head or chest. An arm that is not raised hangs at the side.
* **Hands and fingers.** All finger bones follow the 21 hand points, with limits on how far a joint can bend.
* **Face.** AJ has no face bones. His texture sheet contains drawn mouths, eyes and eyebrows, and we switch between them using the signer's face values.
* **Grammar markers.** Raised eyebrows for question words, a head shake for NOT, and pointing to fixed places for the Sun, Earth and Moon.
* **Flow.** Signs are trimmed, played slightly faster (1.15 times), joined with short transitions, and smoothed. A speed limit stops sudden jumps. Fingerspelled letters use only the moment the letter is held.

## Technology

| Area | MVS tool | Planned in proposal |
|---|---|---|
| Speech recognition | Whisper (small English model) and video captions | Whisper large-v3 |
| Text to gloss | Assisted by a language model, checked by us | spaCy and an LLM limited to the sign library |
| Motion | MediaPipe 0.10.14 (Pose, Hand and Face Landmarkers) | MediaPipe Holistic |
| Retargeting | Our own Python code in Blender | Blender with Rokoko Vision |
| Avatar | AJ from Mixamo, Blender 5.1.2 | Mixamo character, Three.js option |
| Captions and layout | Headless Chrome (for Urdu), Pillow, OpenCV 4.11 | To be decided |
| Languages | Python 3.11, NumPy 1.26.4, SciPy 1.16.2; JavaScript | Python, FastAPI, React or Next.js, PostgreSQL |
| Website | Next.js 16 and React 19 | React or Next.js |
| Database and accounts | Supabase (PostgreSQL, Supabase Auth) | PostgreSQL |
| Video storage | Cloudflare R2, private, with signed links | To be decided |
| Delivery | The website, with every lesson also a video file that plays offline | Library on web, mobile or download |

## Design decisions

* **Dictionary first, recordings for the gaps.** With two members and no signer, we take the signs that exist from PSL.org.pk. Recording with a fluent signer is kept for the signs the web does not provide.
* **One performance per sign.** Dictionary videos show each sign twice; keeping both would repeat every word.
* **AJ instead of the earlier VRM avatar.** AJ was chosen for the lesson. His hands have full finger bones, and his face works through the texture sheet.
* **Fast render engine.** We render with Blender Workbench, which is several times faster than EEVEE and draws outlines that keep fingers clear.
* **Classifiers replaced.** Classifier signs are not in the dictionary, so they are replaced by dictionary signs, pointing or fingerspelling (see `Platform/library/signs/Rules.json`). A signer should review these.
* **Shared library, separate videos.** Signs, motion data, avatars and scripts are shared, and every video has its own folder. A new lesson therefore adds only what is new.
* **A website over pre rendered videos.** The website only plays finished videos, so it stays light on slow connections, and every lesson can still be downloaded and played offline.
* **A hosted database instead of our own server.** Supabase gives accounts, passwords and access rules without a server of our own, and every computer that runs the website sees the same lessons. The access rules sit in the database, so they hold even if the website has a mistake.
* **Separate storage for video files.** Video files are large, so they are kept in Cloudflare R2 and only their details are in the database.
