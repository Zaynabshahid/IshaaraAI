# Software requirements

This file lists the requirements of Ishaara AI and shows how far the Minimum Viable Solution (MVS) meets each one. It can be used as the source for the Software Requirements Specification (SRS) that the mid defense requires.

## Purpose

The system produces PSL lessons from existing lecture videos for deaf and hard of hearing students in Grades 4 to 6, with teachers and parents as secondary users.

## MVS scope

The MVS covers the core use case end to end with real inputs (YouTube lessons and the PSL.org.pk dictionary):

* Two complete lessons for Grade 4 Science, "Earth in the Solar System" and "Groups of Living Things": video selection, transcription, gloss sequence, sign motion from dictionary videos, avatar animation and a captioned lesson video, each with a collage version that shows the original video inside the lesson.
* A website (`Platform/frontend`) where learners choose a grade, a subject and a lesson from a playlist and watch it, and admins upload, hide and delete lessons.
* A shared database and video storage (`Platform/backend`): accounts with roles, uploaded videos and which lessons are hidden or deleted.

It does not include automatic gloss generation, automatic video matching or a search box in the library.

## Functional requirements

| ID | The system shall | Status in MVS | How the MVS meets it | Test |
|---|---|---|---|---|
| FR-1 | Break the Grade 4 to 6 syllabus into topics and key terms | Partly | The chapter was split into nine checkable outcomes by hand | TC-01 |
| FR-2 | Create search keywords for a topic and find candidate videos | Partly | Searches were run with a script using keywords we wrote; no language model step yet | TC-01 |
| FR-3 | Score candidate videos against the topic and support manual review | Partly | Keyword counts and a weighted scoring matrix with manual review; TF-IDF and sentence embeddings are not yet used | TC-01 |
| FR-4 | Transcribe an approved video | Done | Whisper speech recognition and available captions | TC-02 |
| FR-5 | Translate the transcript into English where needed | Partly | The chosen video is in English; Urdu captions were written and checked by hand | TC-11 |
| FR-6 | Convert sentences into PSL glosses limited to the sign library | Partly | The sequence was drafted with the help of a language model, checked against the dictionary and reviewed by us; not yet an automatic module | TC-03, UT-1 |
| FR-7 | Get the motion data of each gloss from the sign library | Done | Motion files per sign, made from the sign videos (252 signs so far) | TC-04 to TC-06 |
| FR-8 | Animate a 3D avatar and render a lesson with synchronised captions | Done | AJ avatar animated in Blender, composed with captions and a sign strip | TC-07 to TC-12, UT-1, UT-2 |
| FR-9 | Store finished lessons in a searchable, curriculum tagged library | Partly | The website lists every lesson under its grade and subject (from the lesson's "grade" tag), with a playlist and a watch page; admins upload, hide and delete lessons. There is no search box yet | TC-14, TC-15 |

## Requirements added for the MVS lesson

| ID | The system shall | Status | Test |
|---|---|---|---|
| MR-1 | Show negation, so that a sentence with NOT cannot be read as its opposite | Done (head shake and the word NOT highlighted) | TC-08 |
| MR-2 | Show captions in English and Urdu for every part of the lesson | Done | TC-11 |
| MR-3 | Fingerspell terms that need their English spelling | Done | TC-09 |
| MR-4 | Show the pictures of the lesson next to the signer | Done | TC-12 |
| MR-5 | Highlight the sign being performed | Done | TC-09 |
| MR-6 | Correct factual errors found in the source video | Done for the errors we found | TC-02 |
| MR-7 | Give credit to the sources and state that the signing is not yet reviewed | Done | TC-12 |

## Non-functional requirements

| ID | Requirement | Status in MVS | Test |
|---|---|---|---|
| NFR-1 Usability | Lessons can be watched on slow connections and basic devices | Each lesson is one ordinary H.264 video file that plays offline. The website has large controls, light and dark themes, larger text and a setting to turn animations off. Usability with teachers and parents is still to be measured | TC-10, TC-12, TC-14, UT-3 |
| NFR-2 Accuracy | Motion and gloss stages meet agreed thresholds before a lesson is published | Motion detection is measured (see test results). PSL review of the glosses is still pending | TC-06, TC-07, UT-1 |
| NFR-3 Extensibility | New topics and signs can be added without redesigning the system | A new lesson gets its own folder in `Platform/videos` with a lesson file and a gloss file. Signs that are not yet in the shared sign library are added to it and the same scripts are used. Lesson 2 was built this way | TC-13 |
| NFR-4 Data ethics | Login details are stored securely and signers give informed consent | Partly. Passwords are kept by Supabase Auth and never by the website; the database itself decides who may read or change what (row level security); the video files are private and played through signed links. Consent forms and permission requests for the sign videos and the lesson videos are pending | TC-15 |
| NFR-5 Performance | Playback uses pre made clips, with no live rendering | Met: each lesson is rendered once | TC-12 |

## Constraints and assumptions

* The PSL.org.pk dictionary is currently our only source of signs.
* Curriculum signs that the web does not provide will be recorded later with a fluent PSL signer.
* The team has two members and no PSL fluent signer yet, so the signing is a draft.
* The MVS was built on Windows with Blender 5.1 and Python 3.11. The pipeline also runs on macOS (Python 3.12, MediaPipe 0.10.15).
* The sign videos of the lessons and the source lesson video belong to their owners and are not shared in the repository.

## Out of scope for the MVS

Mobile app, automatic text to gloss generation, automatic video matching, live translation, and lessons beyond the two chosen topics.

## Changes since the proposal defense

| Change | Why |
|---|---|
| Signs are taken from the PSL.org.pk dictionary; only the signs the web does not provide are to be recorded (first target about 100) | With two members and no signer we could not record every sign. The proposal planned a bank of 100 signs, all recorded |
| Text to gloss is drafted with a language model and checked by us, not yet an automatic module | A wrong gloss changes the meaning, so every gloss is checked against the dictionary first (TC-03) |
| Video matching uses keyword counts and a weighted scoring matrix with manual review | Enough for two lessons; TF-IDF and sentence embeddings are planned |
| Motion is read with separate Pose, Hand and Face Landmarkers instead of MediaPipe Holistic | Holistic found the left hand in only 28 percent of the pilot frames |
| Our own retargeting code in Blender instead of Rokoko Vision | Full control over fingers, the face area and the speed of joints |
| MR-1 to MR-7 added | Needs found while building lesson 1 (negation, captions, fingerspelling, credits) |
| FR-9 started as a website with accounts and a shared database | Teachers and learners need one place to find the lessons; the delivery format is now the web, with every lesson still a video that plays offline |
| A second lesson, "Groups of Living Things" | To show that a new lesson needs no redesign (NFR-3) |
