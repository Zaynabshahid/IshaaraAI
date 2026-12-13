# Video 2: Groups of Living Things (Grade 4 Science)

Syllabus: Grade IV Science, Chapter 1 (Characteristics and life processes of organisms), section 1: Characteristics of major groups of living things. The lesson covers animals (vertebrates and invertebrates) and plants (flowering and non-flowering) in one video.

The finished lesson is `output/Living_Things_Lesson.mp4`. The collage, with the YouTube videos inside the lesson, is `output/Living_Things_Lesson_Collage.mp4`.

| File | What it is |
|---|---|
| source/Source.mp4 | The two YouTube videos joined: animals from 0:00 (LGxmZqQBOdU, Happy Learning English, cut to 6:53) and plants from 6:53 (FbrjnHm-CnI, learning junction). Not shared; needed to build the lesson again |
| source/Transcript.txt | Automatic transcript, with times of Source.mp4 |
| source/Scores.xlsx | Score sheet of the candidate videos, the gloss sequence and the sign list |
| source/Syllabus.png | Syllabus points for the topic |
| script/Glosses.json | Gloss sequence with source video times, and the dictionary entry of every sign |
| script/Lesson.json | Lesson order, captions in English and Urdu, seconds of the source video shown, and the two YouTube sources |
| script/Order.json | Signs of every part |
| script/build_script.py | Writes Glosses.json and Lesson.json: the sentences, glosses and dictionary choices in one place |
| output/Living_Things_Lesson.mp4 | The complete lesson |
| output/Living_Things_Lesson_timing.json | Start time of every part |
| output/Living_Things_Lesson_Collage.mp4 | The YouTube videos with their sound inside the lesson's screen |
| output/collage/ | What make_collage.py found once (YouTube captions, where every part and sign starts) |

## How the videos were chosen

The same seven criteria as video 1 (100 marks). Coverage is checked against 7 points for animals and 6 for plants (`source/Scores.xlsx`, sheet Coverage).

| | Chosen | Score | Next best |
|---|---|---|---|
| Animals | The Animal Kingdom. Vertebrates and Invertebrates (Happy Learning English) | 81.0 | Learn Easy Science, 74.0 |
| Plants | Flowering and non flowering plants (learning junction) | 75.7 | Next Generation Science, 71.6 (YouTube blocks its download) |

Both stay first when coverage counts for 50 marks and when all criteria count the same. The video suggested by the curriculum for animals (anOfA-R8qb8) is almost all music, with 52 spoken words, and scored 63.0. Neither chosen video compares plants with animals or says much about protecting nature, so AJ signs those points on the lesson's own title cards (compare, same, diversity).

## Signs

106 signs, all taken from the Pakistan Sign Language dictionary (psl.org.pk). Nine words have no fitting entry and are fingerspelled: AIR, ANIMAL, FERN, MOSS, SLUG, SOIL, SPONGE, SPORE, URCHIN. Every sentence the narrators say is signed (47 sentences); long scientific names (arthropods, cnidarians, sporangia, gametophyte) are in the captions only, and the fern's life cycle is simplified (a teacher should check it).

To check with a PSL signer (dictionary entries used for a nearby meaning):

| Gloss | Dictionary entry used | Why |
|---|---|---|
| PLANT | grow (plant) | No noun entry for a plant |
| HOUSE | House | For the "home" of an animal |
| WATER | water (drinks) | For "sea"; no entry for sea |
| CLEAN | tidy | No entry for clean |
| TINY | tiny | For "small"; no entry for small |
| DOWN | Down | For "under" (the leaves) |
| CONE | cone (nouns-general) | May mean the shape, not a pine cone |
| BABY | baby | For the baby plant inside a seed |
| CATEGORY | category | For "type"; the entries "type" and "kind" mean typing and kind-hearted |
| LOOK | See | |

The full list, with links, is on the sheet Sign list of `source/Scores.xlsx`.

## Building the lesson again

```bash
cd Platform/pipeline
python download_signs.py --video 02_characteristics_of_living_things
python trim_signs.py --cut          # only cuts signs that are not cut yet
python make_lesson.py --video 02_characteristics_of_living_things
python make_collage.py --video 02_characteristics_of_living_things
```

## Copyright

| Copyright owner | What belongs to them in this video | Where | Licence or permission |
|---|---|---|---|
| Happy Learning English | "THE ANIMAL KINGDOM. VERTEBRATES AND INVERTEBRATES" (YouTube LGxmZqQBOdU): pictures and narration | `source/`, pictures in `output/` | Standard YouTube licence. Permission needed, not yet asked |
| learning junction | "Flowering and non flowering plants" (YouTube FbrjnHm-CnI): pictures and narration | `source/`, pictures in `output/` | Standard YouTube licence. Permission needed, not yet asked |
| Family Educational Services Foundation (FESF), psl.org.pk | 106 dictionary signs used in the lesson | Shared sign library, the movements of AJ | Permission needed, not yet received (info@fesf.org.pk) |
| Adobe (Mixamo) | The avatar AJ | `output/` | May be used in projects. The character files should not be shared outside the team |
| National Curriculum Council, Government of Pakistan | Syllabus points of Grade IV, Chapter 1 | `source/Syllabus.png` | Used for reference |
| Owners of the other candidate videos | The videos we scored | `source/Scores.xlsx` | Only linked and rated. Nothing from them is in the lesson |
| Ishaara AI team | Gloss sequence, English and Urdu captions, title cards and screen layout | `script/` | Our own writing. The captions follow the narration of the source videos |

The lesson is not to be published before these permissions are received. No PSL signer has reviewed the signing yet.
