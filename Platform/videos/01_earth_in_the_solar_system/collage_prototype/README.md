# Collage prototype

The collage is now a step of the pipeline, `Platform/pipeline/make_collage.py`, for every video. This folder keeps the trial it came from, and the story of video 1 (Story.mp4, made by make_story.py). The same collage of video 1 is made by the pipeline with:

```bash
cd Platform/pipeline
python make_collage.py --lesson ../../Earth_Lesson.mp4 \
    --narration ../videos/01_earth_in_the_solar_system/collage_prototype/narration.json \
    --story ../videos/01_earth_in_the_solar_system/collage_prototype
```

A trial of showing the complete YouTube lesson next to our PSL lesson, so that the two can be compared and the source of the lesson is visible. It does not change the lesson or the pipeline: it only reads them.

The default layout ("focus") is meant to be easy to follow. It is the lesson's own screen, with the YouTube video and its sound in place of the lesson's silent copy of the picture:

* One picture, not two: the YouTube video, marked "Original YouTube video, Smile and Learn English". On a title card the lesson's card is shown.
* AJ, large, on the right.
* The lesson's credit line at the bottom is replaced by the full title of the YouTube video ("Eclipses and Movements of the Earth for kids - Solar and Lunar Eclipses - Rotation and Revolution"), so that viewers can find it on YouTube, and "Not checked by a PSL signer."
* Under the video, the lesson's English and Urdu captions and the sign strip (the glosses, with the sign AJ is making in orange). `--no-strip` leaves the strip out. In parts AJ does not sign, the caption box is empty and says so, and the strip is hidden.

`--layout side-by-side` makes the first version instead: the YouTube video on the left and the whole lesson, small, on the right.

## How the two stay together

| What happens | Left (YouTube) | Right (PSL lesson) |
|---|---|---|
| AJ signs a sentence | Plays the sentence where it is said, without pauses, starting as AJ makes the first sign; then waits on its last picture until AJ finishes | Plays (and waits at the end if the narration needs longer) |
| A title card of the lesson | Waits | Plays |
| The cartoon story (the children and the alien, units S01 to S09 of `script/Glosses.json`) | As for a sentence of the lesson | AJ signs the story sentence, with English and Urdu captions |
| Short pauses, music and the subscribe message, which have no words to sign | Plays | AJ waits; a note says "This part of the video is not signed yet" |

The full collage is about 19 minutes long.

## Word by word

Each sentence plays whole, without pauses, starting as AJ's hands reach its first sign. AJ signs about 3 times slower than the narrator speaks, so following AJ word by word would need a pause between nearly every pair of words. That was tried and found to look odd. It is still available with `--word-by-word`, which works as follows.

* **Where each sentence is said.** `narration.json` gives, for every sentence, roughly where its narration starts and ends in the YouTube video. The edges are snapped to the words. The `video` ranges of `Lesson.json` choose the pictures of the lesson and are not used for the sound.
* **When each word is said.** This comes from YouTube's own captions (`narration_words.json`, fetched with yt-dlp, which needs Node.js).
* **When AJ makes each sign.** The orange box of the sign strip moves when AJ starts moving to a sign (a box counts once it stays for 3 frames). The hands arrive 0.22 s later, or 0.34 s at the start of a sentence or clause (`animate_aj.py`).
* **Pairing.** A sign and a word are paired when they mean the same. The spelling does not need to match: "spinning" is ROTATE, "365" is THREE, "sunlight" is LIGHT (`SAME` in `make_collage.py`). The narration can wait for AJ but never hurry. So only pairs that can all be on time are used, and the largest such set is chosen (numbers count most).
* **Cutting.** The narration is cut just before each paired word. Each piece starts as AJ's hands reach the sign, and the picture waits in between. Words said before the first paired one are heard just before the sentence, while AJ is still at rest. If the narration needs longer than AJ, AJ waits at the end.

224 of the 414 signs have their spoken word on time. The others have no word that says them, for example ALL SAME for "just like the rest". Some others are said in a different order: "gigantic asteroid" is signed ASTEROID BIG, so only one of the two can be on time.

## The story

The story was glossed in `script/Glosses.json` but never put into the lesson. `make_story.py` signs it without changing the lesson:

* `story_script/` holds a copy of the glosses and a lesson file with only the nine story sentences. The Urdu captions of the story were written for this prototype and need checking.
* In the copy, "There's no time to lose" (S05) is signed HURRY, because `Rules.json` drops TIME and WASTE and NOT then had no sign to go with.
* Signs of the story that had no motion are downloaded from PSL.org.pk into the shared sign library and cut and read with the pipeline's own code. Their cut points come from `Trims.json`; HURRY's were found the same way `trim_signs.py` finds them. `story_signs.json` lists them.
* The story is rendered by `make_lesson.py` as `Story.mp4`. It was rendered on a Mac, so its letters (Arial, Geeza Pro) differ slightly from the lesson's.

## Making it

From this folder, after `Platform/videos/01_earth_in_the_solar_system/source/Source.mp4` and the lesson video are in place:

```bash
../../../.venv/bin/python make_story.py                                    # AJ signs the story (about 15 minutes)
../../../.venv/bin/python make_collage.py                                  # Mac
../../../.venv/bin/python make_collage.py --lesson PATH/Earth_Lesson.mp4   # lesson video kept elsewhere
../../../.venv/bin/python make_collage.py --minutes 3 --out test.mp4       # a short look
../../../.venv/bin/python make_collage.py --layout side-by-side             # the YouTube video next to the whole lesson
../../../.venv/bin/python make_collage.py --word-by-word                   # each word with its sign (many pauses)
```

On Windows use `..\..\..\.venv\Scripts\python`. It needs ffmpeg and takes about 4 minutes. The video is saved as `Earth_Lesson_Collage.mp4` in this folder.

## Copyright

The collage shows the YouTube video of Smile and Learn English, so it is not committed (see `.gitignore`) and must not be shared before their permission is received.
