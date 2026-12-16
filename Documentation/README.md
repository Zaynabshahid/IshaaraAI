# Ishaara AI documentation

An AI powered, avatar based Pakistan Sign Language education platform.

Final Year Design Project, BS Computer Science (Session 2023 to 2027), School of Electrical Engineering and Computer Science, National University of Sciences and Technology.

| Role | Name |
|---|---|
| Team | Zaynab Shahid and Laiba Riaz |
| Supervisor | Dr. Momina Moetesum |
| Co-supervisor | Dr. Neelma Naz |

## Where we are

Two lesson videos are complete, both Grade 4 Science: "Earth in the Solar System" and "Groups of Living Things". Our avatar AJ signs them next to the lesson pictures, with captions in English and Urdu, and each has a collage version that shows the original video inside the lesson. The website lets learners choose a grade, a subject and a lesson and watch it, and lets admins upload, hide and delete lessons, with accounts in a shared database. Together they are the Minimum Viable Solution for the mid defense. The signing has not yet been reviewed by a PSL signer.

The videos are in the `output` folder of each lesson in `Platform/videos`. How to open the website is in `Platform/frontend/README.md`.

## Documents

| File | What you will find in it |
|---|---|
| [01_Project_Overview.md](01_Project_Overview.md) | Problem, users, scope, market research, related work, objectives, ethics, cost and references |
| [02_Requirements.md](02_Requirements.md) | Functional and non-functional requirements and how far the MVS meets them |
| [03_System_Design.md](03_System_Design.md) | Architecture, folders, modules, data, avatar method, technology and design decisions |
| [04_Video_01_Earth_in_the_Solar_System.md](04_Video_01_Earth_in_the_Solar_System.md) | Topic, video scoring, transcription, gloss sequence, signs used and the lesson script of video 1 |
| [05_Test_Plan_and_Results.md](05_Test_Plan_and_Results.md) | Test cases, results, problems fixed, planned user tests and risks |
| [06_Progress_and_Roadmap.md](06_Progress_and_Roadmap.md) | How the work started, how the pipeline changed, where we are, the mid defense checklist and next steps |

The folder map of the project is in [03_System_Design.md](03_System_Design.md#project-folders).

## Files that are not in the repository

Some files belong to other owners or hold personal details, so Git leaves them out. A team member who needs them gets them directly from the team and puts them in the same places.

| Files | Where they belong |
|---|---|
| Sign videos and motion data | `Platform/library/signs/videos`, `Platform/library/motion` |
| AJ and the earlier Mixamo character | `Platform/library/avatars` |
| MediaPipe model files | `Platform/library/models` (can also be downloaded from MediaPipe) |
| Source lesson video, its transcript, test files and finished lesson | the folder of the video |
| Dictionary clips, data and videos of the earlier demo | `Platform/prototype/data`, `Platform/prototype/output` |
| Published papers | `Research/Literature_Review` |
| Submitted proposal, report and most presentations | `Submissions` |

## Making a lesson video

The scripts run on Windows and on a Mac. You need:

* Python 3.11 or 3.12 with the packages in `Platform/pipeline/requirements.txt` (Python 3.13 and newer do not work with these MediaPipe and NumPy versions)
* Blender 5.1
* Chrome or Edge
* ffmpeg, only for cutting new sign videos
* the MediaPipe model files in `Platform/library/models`
* the sign videos in `Platform/library/signs/videos`
* the source lesson video saved as `source/Source.mp4` in the folder of the video

The scripts find Blender and Chrome in their usual places. If they cannot, set the `BLENDER` or `BROWSER` environment variable to the full path of the program (on a Mac, for example `/Applications/Blender.app/Contents/MacOS/Blender`).

### Setting up on Windows (PowerShell)

```powershell
cd Platform
py -3.11 -m venv .venv
.venv\Scripts\pip install -r pipeline\requirements.txt
cd pipeline
..\.venv\Scripts\python make_lesson.py                         # video 1, the whole lesson, about an hour
..\.venv\Scripts\python make_lesson.py --only C23 C26          # chosen parts only, saved as Earth_Lesson_test.mp4
..\.venv\Scripts\python make_video.py --name Check SUN MOON    # compare single signs with the real signer
```

### Setting up on a Mac (Terminal)

```bash
brew install python@3.12 ffmpeg        # Blender and Chrome are installed from their websites
cd Platform
python3.12 -m venv .venv
.venv/bin/pip install -r pipeline/requirements.txt
cd pipeline
../.venv/bin/python make_lesson.py
../.venv/bin/python make_lesson.py --only C23 C26
../.venv/bin/python make_video.py --name Check SUN MOON
```

Differences on a Mac:

* MediaPipe 0.10.14 has no Mac build, so the Mac uses 0.10.15 (`requirements.txt` chooses the version itself). Motion files read on a Mac may differ very slightly from those read on Windows. The motion files of video 1 were read on Windows and are used as they are.
* Segoe UI is a Windows font, so the sign strip uses Arial and the Urdu captions use Geeza Pro. The lesson looks the same apart from the letter shapes. Build a final lesson on one system only, so that all parts share the same fonts.

If sign videos are missing, run `download_signs.py` and then `trim_signs.py --cut --ffmpeg PATH_TO_FFMPEG` (on a Mac, `--ffmpeg ffmpeg` is enough once ffmpeg is installed). Motion for new signs is read automatically.

## Adding a new lesson video

1. Create a folder such as `Platform/videos/02_topic_name` with the folders `source`, `script`, `tests` and `output` inside it.
2. Save the lesson video as `source/Source.mp4`. Write a short README in the new folder with a Copyright table like that of video 1, and add the video to the tables in the main README.
3. Write `script/Glosses.json` (the gloss sequence) and `script/Lesson.json` (order, captions, seconds of the source video and picture credit), following those of video 1.
4. If a word needs a substitute sign, add it to `Platform/library/signs/Rules.json`.
5. If the avatar must point to a new place, add the place to `POINTS` near the top of `animate_aj.py`.
6. Run the scripts with the name of the folder:

```powershell
cd Platform\pipeline                    # on a Mac: cd Platform/pipeline, and ../.venv/bin/python instead of python
python download_signs.py --video 02_topic_name
python trim_signs.py --cut --ffmpeg PATH_TO_FFMPEG
python make_lesson.py --video 02_topic_name
```

Signs that are already in the shared library are not downloaded or read again.

## The earlier browser prototype

Our first prototype (Grade 5 "States of Matter", VRM avatar) still runs. Double click `Platform/prototype/Start_Demo.bat` on Windows or `Platform/prototype/Start_Demo.command` on a Mac, or:

```powershell
cd Platform
python prototype\serve.py
```

Then open http://localhost:8000/prototype/web/index.html.

## Copyright

* [Owners that apply to the whole project](../README.md#copyright)
* [Video 1: Earth in the Solar System](../Platform/videos/01_earth_in_the_solar_system/README.md#copyright)
* [Prototype: States of Matter](../Platform/prototype/README.md#copyright)
