# Ishaara AI documentation

An AI powered, avatar based Pakistan Sign Language education platform.

Final Year Design Project, BS Computer Science (Session 2023 to 2027), School of Electrical Engineering and Computer Science, National University of Sciences and Technology.

| Role | Name |
|---|---|
| Team | Zaynab Shahid and Laiba Riaz |
| Supervisor | Dr. Momina Moetesum |
| Co-supervisor | Dr. Neelma Naz |

## Where we are

Our first lesson video is complete: a Grade 4 Science lesson, "Earth in the Solar System", signed by our avatar AJ next to the lesson pictures, with captions in English and Urdu. It is the Minimum Viable Solution for the mid defense. The signing has not yet been reviewed by a PSL signer.

The video is at `Platform/videos/01_earth_in_the_solar_system/output/Earth_Lesson.mp4`.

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

You need:

* Python 3.11 with the packages in `Platform/pipeline/requirements.txt`
* Blender 5.1 (if the scripts cannot find it, set the `BLENDER` environment variable to the full path of `blender.exe`)
* Chrome or Edge
* the MediaPipe model files in `Platform/library/models`
* the sign videos in `Platform/library/signs/videos`
* the source lesson video saved as `source/Source.mp4` in the folder of the video

```powershell
cd Platform\pipeline
python make_lesson.py                         # video 1, the whole lesson, about an hour
python make_lesson.py --only C23 C26          # chosen parts only, saved as Earth_Lesson_test.mp4
python make_video.py --name Check SUN MOON    # compare single signs with the real signer
```

If sign videos are missing, run `python download_signs.py` and then `python trim_signs.py --cut --ffmpeg PATH_TO_FFMPEG`. Motion for new signs is read automatically.

## Adding a new lesson video

1. Create a folder such as `Platform/videos/02_topic_name` with the folders `source`, `script`, `tests` and `output` inside it.
2. Save the lesson video as `source/Source.mp4`. Write a short README in the new folder with a Copyright table like that of video 1, and add the video to the tables in the main README.
3. Write `script/Glosses.json` (the gloss sequence) and `script/Lesson.json` (order, captions, seconds of the source video and picture credit), following those of video 1.
4. If a word needs a substitute sign, add it to `Platform/library/signs/Rules.json`.
5. If the avatar must point to a new place, add the place to `POINTS` near the top of `animate_aj.py`.
6. Run the scripts with the name of the folder:

```powershell
cd Platform\pipeline
python download_signs.py --video 02_topic_name
python trim_signs.py --cut --ffmpeg PATH_TO_FFMPEG
python make_lesson.py --video 02_topic_name
```

Signs that are already in the shared library are not downloaded or read again.

## The earlier browser prototype

Our first prototype (Grade 5 "States of Matter", VRM avatar) still runs. Double click `Platform/prototype/Start_Demo.bat`, or:

```powershell
cd Platform
python prototype\serve.py
```

Then open http://localhost:8000/prototype/web/index.html.

## Copyright

* [Owners that apply to the whole project](../README.md#copyright)
* [Video 1: Earth in the Solar System](../Platform/videos/01_earth_in_the_solar_system/README.md#copyright)
* [Prototype: States of Matter](../Platform/prototype/README.md#copyright)
