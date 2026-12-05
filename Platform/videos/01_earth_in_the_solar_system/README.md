# Video 1: Earth in the Solar System (Grade 4 Science)

The finished lesson is `output/Earth_Lesson.mp4`. Its full description is in `Documentation/04_Video_01_Earth_in_the_Solar_System.md`.

| File | What it is |
|---|---|
| source/Source.mp4 | The lesson video from YouTube (ON7242bxwP8, Smile and Learn English). Not shared; needed to build the lesson again |
| source/Transcript.txt | Automatic transcript |
| source/Scores.xlsx | Score sheet of the candidate videos |
| source/Syllabus.png | Syllabus points for the topic |
| script/Glosses.json | Gloss sequence with source video times |
| script/Lesson.json | Lesson order, captions in English and Urdu, seconds of the source video shown and picture credit |
| script/Order.json | Signs of every part |
| tests/Test5.mp4, Test5.blend | Five sign avatar test, real signer beside AJ |
| output/Earth_Lesson.mp4 | The complete lesson |
| output/Earth_Lesson_timing.json | Start time of every part |

The signs, motion data and the avatar AJ are shared by all videos and are in `Platform/library`. This video uses 129 signs and letters from the library.

## Building the lesson again

```powershell
cd Platform\pipeline
python make_lesson.py
```

## Copyright

| Copyright owner | What belongs to them in this video | Where | Licence or permission |
|---|---|---|---|
| Smile and Learn English | "Eclipses and Movements of the Earth for kids" (YouTube ON7242bxwP8): the lesson pictures and the narration | `source/Source.mp4`, `source/Transcript.txt`, pictures in `output/` | Standard YouTube licence. Permission needed, not yet received |
| Family Educational Services Foundation (FESF), psl.org.pk | 129 dictionary signs used in the lesson, and the signer shown in the test video | Shared sign library, `tests/`, the movements of AJ | Permission needed, not yet received (info@fesf.org.pk) |
| Adobe (Mixamo) | The avatar AJ | `tests/` and `output/` | May be used in projects. The character files should not be shared outside the team |
| National Curriculum Council, Government of Pakistan | Syllabus points of Grade IV, Chapter 9 | `source/Syllabus.png` | Used for reference |
| Owners of the other candidate videos | The videos we scored | `source/Scores.xlsx` | Only linked and rated. Nothing from them is in the lesson |
| Ishaara AI team | Gloss sequence, English and Urdu captions and screen layout | `script/` | Our own writing. The captions follow the narration of the source video |

The lesson is not to be published before both permissions are received. No PSL signer has reviewed the signing yet.
