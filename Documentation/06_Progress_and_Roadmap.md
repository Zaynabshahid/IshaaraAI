# Progress and roadmap

## How the work started

The project began with a problem: deaf students in Pakistan have very few curriculum lessons in their own language (see [01_Project_Overview.md](01_Project_Overview.md)).

Our practical work started in June 2026 with a small pilot on one Grade 5 Science topic, States of Matter. We wrote the lesson as seven signs (MATTER, THREE, SOLID, LIQUID, GAS, HEAT, CHANGE) with English and Urdu captions, collected a clip for each sign and joined the clips into one video of 621 frames. We then read the signer's movement from it with MediaPipe Holistic, tried a first Mixamo character in Blender and made a simple web page for the lesson.

MediaPipe Holistic found the body in all 621 frames, but the left hand in only 28 percent and the right hand in 60 percent. The character had no face controls and its fingers moved poorly. These two results shaped the later work.

Our first proposal draft followed in July 2026. During the proposal stage we visited an Army Public School and a UNICEF supported rural education centre, reviewed related work, and wrote the proposal report and defense presentations. These are in the `Submissions` folder.

## How the pipeline changed

| Stage | When | Signs | Reading the signs | Avatar | Result |
|---|---|---|---|---|---|
| 1. First pilot | June 2026 | 7 clips for States of Matter | MediaPipe Holistic | Mixamo character in Blender | Lesson script, movement data and a web page |
| 2. Proposal | July to October 2026 | Our own sign bank, recorded with a signer (planned) | MediaPipe Holistic (planned) | Blender with Rokoko Vision, and Three.js (planned) | Full design from lecture video to lesson library |
| 3. Browser prototype | November 2026 | The same 7 clips | MediaPipe Pose, Hand and Face Landmarkers | VRM sample avatar in the browser | Web demo and demo video |
| 4. Lesson video 1 | December 2026 | PSL.org.pk dictionary videos | The same three landmarkers | AJ from Mixamo in Blender, with our own movement code | 12 minute lesson with captions |
| 5. Platform folders | December 2026 | One sign library shared by all videos | One set of scripts shared by all videos | AJ | A separate folder for every lesson video |
| 6. Lesson video 2 | December 2026 | 106 dictionary signs, 9 words fingerspelled | The same scripts | AJ | 15.6 minute lesson and its collage |
| 7. Website and database | December 2026 | | | | Learners' pages, admin pages, accounts and shared storage |

What changed, and why:

* **From the first draft to the final proposal.** The July draft described a web platform that converts uploaded lecture videos, with a bank of 400 to 500 signs. After the visits we moved to a curated library of lessons made in advance, which also works on poor connections, and to a first sign bank of 100 curriculum signs, all to be recorded by a fluent signer.
* **From Holistic to separate landmarkers.** Holistic missed the hands too often. Reading body, hands and face separately, with a second search on a zoomed part of the picture, found them far more often.
* **From the first Mixamo character to a VRM avatar.** We needed fingers that move properly and a face that can show expressions. We also wrote our own movement code instead of using Rokoko Vision.
* **From the VRM avatar to AJ.** For the first full lesson we moved to AJ, whose hands have full finger bones, and rendered the lesson in Blender. AJ's face works through the drawn mouths, eyes and eyebrows in the texture.
* **From recording every sign to recording only the gaps.** With two members and no signer we could not record the signs ourselves, so the first lesson uses the PSL.org.pk dictionary. The signs that exist on the web are now taken from there, and the target of about 100 recordings is kept for curriculum signs the web does not provide.
* **From one lesson to a platform.** Everything shared was separated from everything that belongs to one video, so that further videos can be added.

## Browser prototype (15 to 17 November 2026)

We moved to a VRM avatar in the web browser (three.js and three-vrm). The new reading methods found the face in 100 percent of frames and the hands in 86 percent (left) and 92 percent (right) of the frames where the wrist was in the picture. We fixed a shaky upper body and pauses between signs, and made a side by side demo video (`Platform/prototype/output/ishaara_demo.mp4`). The signs were not checked by a PSL signer.

| Sign | Hands | Face | Movement |
|---|---|---|---|
| MATTER | partly | partly | pass |
| THREE | partly | partly | pass |
| SOLID | pass | partly | pass |
| LIQUID | partly | partly | pass |
| GAS | partly | pass | pass |
| HEAT | partly | pass | partly |
| CHANGE | pass | pass | pass |

Measurements of the browser prototype over 595 frames of the seven clips:

| Measure | Before | After |
|---|---|---|
| Face found | 52 percent (whole frame) | 100 percent (zoomed crop) |
| Left hand found while in the picture | | 86 percent |
| Right hand found while in the picture | | 92 percent |
| Largest hand jump between frames | 156 degrees | 32 degrees |
| Hand jitter per frame | 9.1 degrees | 2.5 degrees |
| Torso movement over the lesson | shaky | spine 1.2 degrees, chest 2.7 degrees |

Known problems of that prototype: it used a sample VRM avatar rather than our own; finger bending was only as good as the tracked points, with thumbs and tightly curled fingers the weakest; hands in front of the face were found least often; the eyes always looked straight ahead; the avatar's puffy sleeves hid the wrists; and eyebrow movement was subtle.

It runs with Python 3.11, MediaPipe 0.10.14, OpenCV 4.10, NumPy 1.26.4, SciPy 1.16, three.js 0.169.0 and three-vrm 3.3.3 (both stored in `Platform/prototype/web/lib/`, so it works offline). A test page for the avatar is at `Platform/prototype/web/avatar.html`, and another VRM sample can be chosen by adding `?avatar=Vivi` to the demo page address.

The goals we set for the avatar then still apply: recognisable hands, a face that moves, measured detection rates, a lesson that is easy to watch with captions, honest reporting of failures, and a check by real signers before we call any sign correct.

## Lesson video 1: mid defense Minimum Viable Solution (December 2026)

* Chose the topic "Earth in the Solar System" from the Grade 4 curriculum.
* Searched YouTube, scored twelve candidate videos and chose one.
* Transcribed it, corrected an error in its narration and wrote the gloss sequence.
* Built a sign library from the PSL.org.pk dictionary, since recording every sign ourselves was not possible.
* Moved to the Mixamo character AJ and wrote the animation pipeline in Blender.
* Produced the complete lesson video, 12 minutes long, with captions in English and Urdu.
* Rearranged the project folders so that further videos share one sign library and one set of scripts.

Details are in [04_Video_01_Earth_in_the_Solar_System.md](04_Video_01_Earth_in_the_Solar_System.md) and the test results in [05_Test_Plan_and_Results.md](05_Test_Plan_and_Results.md).

## Lesson video 2 and the collage (December 2026)

* Chose "Groups of Living Things" (Grade 4 Science, chapter 1, section 1) and scored 16 candidate videos with the same seven criteria; one video was chosen for animals and one for plants.
* Wrote the gloss sequence and the English and Urdu captions for 47 sentences and 7 title cards, with 106 signs from the dictionary and 9 fingerspelled words.
* Built the lesson (15.6 minutes) with the same scripts and the shared sign library, which showed that a new lesson needs no redesign.
* Added the collage to the pipeline (`make_collage.py --video`): the original YouTube video with its sound inside the lesson's screen. Both lessons have a collage version.

Details are in `Platform/videos/02_characteristics_of_living_things/README.md`.

## Website and database (December 2026)

* Learners' pages: the first page and the login, Home with the grades, a page for each grade and subject, a playlist, and a watch page with the player, the parts of the lesson and the playlist. A navigation bar leads to About us, FAQs, Contact us, Profile, Settings and Log out. Settings has light and dark themes, larger text and a switch for animations.
* Admin pages: a dashboard, upload a video, remove a video, the lesson library, and People, where managers approve new admins.
* A shared database in Supabase for accounts and data, and Cloudflare R2 for uploaded video files, so every computer that runs the website shows the same lessons.

How it is built is in [03_System_Design.md](03_System_Design.md#website-and-database).

## Proposal compared with the MVS

| Proposal | MVS today |
|---|---|
| Sign bank of 100 curriculum signs, all recorded by a fluent signer | 252 dictionary signs with motion data. About 100 recordings, now meant for signs the web does not provide, are still to be made |
| LLM text to gloss module with validation | Gloss sequence drafted with model help and checked by us |
| TF-IDF and sentence embedding video matching | Keyword counts and a weighted scoring matrix |
| Rokoko Vision retargeting | Our own retargeting code |
| Searchable lesson library | A website that lists two finished lessons by grade and subject, with accounts and admin pages; no search box yet |

## What is still open

* A PSL fluent signer has not reviewed the signs, their order or the Urdu captions.
* Permission from Family Educational Services Foundation (info@fesf.org.pk) for the dictionary videos.
* Permission from Smile and Learn for using their lesson pictures.
* The syllabus points on the Moon's phases and on shadows are not covered by the chosen video.
* Automatic text to gloss and video matching modules.
* A search box in the lesson library, putting the website online for others to use, and the admin access check (TC-15).

## Mid defense checklist (Gate G2)

The FYP policy asks for the following at G2, in the templates given by the university.

| Item | Status | Source |
|---|---|---|
| Software Requirements Specification and literature review | To be moved into the SRS template | `02_Requirements.md`, `01_Project_Overview.md` |
| System design or architecture document | Draft ready | `03_System_Design.md` |
| Test plan | Ready: test levels, 15 test cases, 3 user tests, a traceability matrix and the defects fixed | `05_Test_Plan_and_Results.md` |
| Technical documentation of the MVS | Draft ready | `03_System_Design.md`, `04_Video_01_Earth_in_the_Solar_System.md` |
| Working MVS | Ready | Two lesson videos in `Platform/videos`, the pipeline in `Platform/pipeline` and the website in `Platform/frontend` |
| Source code repository | Up to date | GitHub |
| Execution roadmap | This file | |
| Plagiarism report | To be generated | |
| AI usage declaration | To be completed truthfully, since AI tools were used | |
| Advisor health check report | To be requested from the supervisor | |

## Roadmap

| Gate | Timing | Weight | Focus |
|---|---|---|---|
| G1 Proposal defense | Semester 7, weeks 3 to 4 | 20 percent | Problem, baseline and feasibility (done) |
| G2 Mid defense | Semester 8, weeks 2 to 3 | 30 percent | Working MVS, SRS, design, test plan |
| G3 Industrial evaluation | Semester 8, week 12 | 10 percent | Real world value |
| G4 Final defense | Semester 8, week 16 | 40 percent | Complete, tested system with measured improvement |

Next steps, in order:

1. Show the lesson to a PSL signer and teachers; record their corrections in `Platform/library/signs/Rules.json` and in `script/Glosses.json` of the video.
2. Run the survey and interview forms (`Submissions/Drafts/Ishaara_AI_Data_Collection_Instruments.docx`).
3. Complete the SRS and design documents in the university templates.
4. Automate text to gloss, limited to the sign library, and measure its precision and recall.
5. Automate video matching with TF-IDF or sentence embeddings and compare it with our manual scores.
6. Record the signs the web does not provide with a fluent signer (first target about 100), starting with the substitutes and classifier movements of video 1.
7. Cover the Moon's phases and shadows, then add more lesson videos.
8. Finish the lesson library: a search box, run TC-15, and put the website online for the user tests.
