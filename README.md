# Ishaara AI

Science and Mathematics lessons in Pakistan Sign Language (PSL) for deaf and hard of hearing students in Grades 4 to 6. A 3D avatar signs each lesson, with captions in English and Urdu.

Final Year Design Project, BS Computer Science (Session 2023 to 2027), School of Electrical Engineering and Computer Science, National University of Sciences and Technology.

| Role | Name |
|---|---|
| Team | Zaynab Shahid and Laiba Riaz |
| Supervisor | Dr. Momina Moetesum |
| Co-supervisor | Dr. Neelma Naz |

## Lesson videos

| No. | Topic | Grade | Status |
|---|---|---|---|
| 01 | Earth in the Solar System | 4 | Video and collage built. Not yet checked by a PSL signer |
| 02 | Groups of Living Things | 4 | Video and collage built. Not yet checked by a PSL signer |

Each video is made in two forms: the PSL lesson, and a collage that shows the original YouTube video, with its sound, inside the lesson's screen while AJ signs each sentence (`Platform/pipeline/make_collage.py`).

## Folders

| Folder | What is inside |
|---|---|
| [Documentation](Documentation/README.md) | Project documents. Start here |
| `Platform/frontend` | Website for students, in Next.js (React): a first page, a login, the grades, the subjects, a playlist for each subject, a watch page for every lesson, About us, FAQs, Contact us, Profile and Settings (with a dark mode), and admin pages to upload, hide and see the lessons ([how to open it](Platform/frontend/README.md)) |
| `Platform/backend` | The shared database (Supabase): accounts, uploaded videos (files in Cloudflare R2), and which lessons are hidden or deleted |
| `Platform/pipeline` | Scripts used for every lesson video |
| `Platform/library` | Signs, motion data, avatars and models shared by all videos |
| `Platform/videos` | One folder for each lesson video |
| `Platform/prototype` | Our earlier States of Matter demo |
| `Research` | Literature papers and the curriculum document |
| `Submissions` | Proposal, report, presentations, drafts and forms |

## Team contributions

### Done by both members

| Area | Details |
|---|---|
| Project idea | The problem, the users and the aim of the project |
| Documentation | Proposal, report, presentations and project documents |
| Overall pipeline | Deciding how a lecture video becomes a signed lesson |
| Prototype avatar | The avatar work of the States of Matter prototype |
| Project Avatars | Deciding the avatars for the project |

### Zaynab Shahid

| Part | Work |
|---|---|
| Prototype: MediaPipe pipeline | Worked individually on the prototype up to the MediaPipe pipeline: the lesson script, the sign clips and reading body, hand and face movement from them |
| Video 1: avatar | Set up the AJ avatar, read motion from the sign videos and animated AJ in Blender, starting with a five sign test |
| Video 1: lesson video | Prepared the English and Urdu captions and the screen layout, built the complete lesson video and checked it |
| Website: liquid glass design | Proposed the liquid glass look of the website and set its design direction: frosted, see-through glass panels, so the site feels light, calm and welcoming for young learners. It became the shared visual style of the whole website, from the first page and the login to the lessons and the admin pages |
| Website: grades, subjects and playlist | Designed and built the pages a learner sees after the login: the home page with the grades as a sliding deck of glass cards, the grade page with Science and Maths, and the playlist of each subject with the lesson to watch next, the progress and every lesson of the subject |
| Website: watch page | Built the watch page: one video for every lesson in a large player with its own controls and full screen, the parts of the lesson to jump to, the link to the original YouTube video, and the playlist at the side. Made the site find each lesson video in the video folders |
| Website: look and clean up | Added light gradient borders to every page, removed the extra lines from the website (sentence counts, draft notes, the sentence list and the long footer), and connected the new pages to the lessons an admin hides, deletes or uploads |
| Website: navigation bar and pages | Built the navigation bar of the learners' pages (Home, Grades, About us, FAQs, Contact us, and the learner's menu with Profile, Settings and Log out) and a page for each: About us with the team and supervisors, FAQs with search, Contact us with a form, Profile with progress, Settings and Log out |
| Website: dark mode and effects | Added the dark theme and the settings for theme, text size and animations, and the effects of the whole site: the sliding pill of the bar, the light that follows the pointer, ripples, parts that rise into view and the change of theme spreading from the switch |
| Website: one look for every page | Gave the admin pages the same navigation bar, dark mode, borders and effects as the learners' pages, and put the light and dark switch and the drifting lights on the first page and the login |
| Website: faster pages | Reduced the rendering time of the website: every page now shows the lessons at once from the list it last received and checks for changes in the background; the parts of a page share one lesson request instead of asking twice; the pictures were made two to three times smaller (WebP); the background lights stay still behind the grade cards so they slide without stutter; and the production build was measured to send over five times less code to the browser than the development server (710 KB against 3,995 KB) |

### Laiba Riaz

| Part | Work |
|---|---|
| Video 1: collage | Made the collage of the lesson: the original YouTube video with its sound inside the lesson's screen, so that the source can be seen and followed. Kept each sentence of the narration together with AJ's signing (whole sentences, without pauses), labelled the YouTube channel and the full video title, and reduced the cognitive load after feedback (one picture, AJ large, the gloss strip under the captions) |
| Video 1: story part | Signed the story part of the YouTube video that the lesson had left out (40 more signs from the PSL dictionary), so that AJ also signs it in the collage |
| Collage in the pipeline | Turned the collage into a pipeline step for every video (`make_collage.py --video`), taking the channels and titles of the YouTube videos from the lesson file |
| Video 2: choosing the videos | Scored 16 candidate YouTube videos for Grade 4, Chapter 1 (section 1) against the syllabus with the same criteria as video 1, and chose one video for animals and one for plants (`source/Scores.xlsx`) |
| Video 2: glosses and signs | Wrote the PSL gloss sequence and the English and Urdu captions for all 47 sentences and 7 title cards; took all 106 signs from the PSL dictionary (psl.org.pk), with fingerspelling where no sign exists, and listed the substitutes a PSL signer should check |
| Website | Built the website in `Platform/frontend` with Next.js (React): a glass first page with the drawn ISHAARA AI logo, a glass login page, and the admin pages (dashboard, upload a video, remove a video, lesson library, people), with the parts of an uploaded video for learners to jump to |
| Database and video storage | Set up the shared database in Supabase (PostgreSQL): real accounts for learners and admins, the uploaded videos and which lessons are hidden or deleted, so every computer shows the same site; the rules of who may do what in the database itself (`Platform/backend/supabase/schema.sql`), with managers who approve new admins; and Cloudflare R2 for the video files, kept private and played through signed links |
| Video 2: lesson video | Built the lesson video (15.6 minutes) and its collage (17.3 minutes), checked them, and signed every part the narrators speak after review |

## Copyright

### Owners that apply to the whole project

| Copyright owner | What belongs to them | Licence or permission |
|---|---|---|
| Family Educational Services Foundation (FESF), psl.org.pk | Pakistan Sign Language dictionary videos, and the motion data we read from them | Permission needed, not yet received (info@fesf.org.pk) |
| Adobe (Mixamo) | The avatar AJ and the character of our first pilot | May be used in projects. The character files themselves should not be shared outside the team |
| National Curriculum Council, Government of Pakistan | Single National Curriculum, General Science, Grades IV and V (2020) | Used for reference |
| M. Raza, M. Kazmi and F. Yasir; IGI Global Scientific Publishing | Book chapter in `Research/Literature_Review` | Not to be copied or shared without the publisher's written permission |
| H. M. Hamza and A. Wali; Springer Nature | Journal article in `Research/Literature_Review` | All rights reserved, under exclusive licence to Springer |
| Zaynab Shahid, as named in [LICENSE](LICENSE) | Our own program code | MIT licence |

### Software

| Software | Copyright owner | Licence |
|---|---|---|
| Blender | Blender Foundation | GNU GPL |
| MediaPipe | The MediaPipe Authors (Google) | Apache 2.0 |
| OpenCV | OpenCV contributors | Apache 2.0 |
| NumPy | NumPy Developers | BSD |
| SciPy | Enthought, Inc. and SciPy Developers | BSD |
| Pillow | Jeffrey A. Clark and contributors | MIT-CMU |
| Whisper | OpenAI | MIT |
| three.js | Three.js Authors | MIT |
| three-vrm | pixiv Inc. | MIT |

### Copyright of each video

| Video | Copyright owners | Full list |
|---|---|---|
| 01 Earth in the Solar System | Smile and Learn English, FESF, Adobe (Mixamo), National Curriculum Council | [Video 1](Platform/videos/01_earth_in_the_solar_system/README.md#copyright) |
| 02 Groups of Living Things | Happy Learning English, learning junction, FESF, Adobe (Mixamo), National Curriculum Council | [Video 2](Platform/videos/02_characteristics_of_living_things/README.md#copyright) |
| Prototype: States of Matter | FESF, Adobe (Mixamo), pixiv Inc., Three.js Authors, VRM sample avatars (CC0) | [Prototype](Platform/prototype/README.md#copyright) |
