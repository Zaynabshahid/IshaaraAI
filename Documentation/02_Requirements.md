# Software requirements

This file lists the requirements of Ishaara AI and shows how far the Minimum Viable Solution (MVS) meets each one. It can be used as the source for the Software Requirements Specification (SRS) that the mid defense requires.

## Purpose

The system produces PSL lessons from existing lecture videos for deaf and hard of hearing students in Grades 4 to 6, with teachers and parents as secondary users.

## MVS scope

The MVS covers one complete lesson, "Earth in the Solar System" (Grade 4 Science): video selection, transcription, gloss sequence, sign motion from dictionary videos, avatar animation and a captioned lesson video. It does not include a web library, logins or automatic gloss generation.

## Functional requirements

| ID | The system shall | Status in MVS | How the MVS meets it | Test |
|---|---|---|---|---|
| FR-1 | Break the Grade 4 to 6 syllabus into topics and key terms | Partly | The chapter was split into nine checkable outcomes by hand | TC-01 |
| FR-2 | Create search keywords for a topic and find candidate videos | Partly | Searches were run with a script using keywords we wrote; no language model step yet | TC-01 |
| FR-3 | Score candidate videos against the topic and support manual review | Partly | Keyword counts and a weighted scoring matrix with manual review; TF-IDF and sentence embeddings are not yet used | TC-01 |
| FR-4 | Transcribe an approved video | Done | Whisper speech recognition and available captions | TC-02 |
| FR-5 | Translate the transcript into English where needed | Partly | The chosen video is in English; Urdu captions were written and checked by hand | TC-11 |
| FR-6 | Convert sentences into PSL glosses limited to the sign library | Partly | The sequence was drafted with the help of a language model, checked against the dictionary and reviewed by us; not yet an automatic module | TC-03 |
| FR-7 | Get the motion data of each gloss from the sign library | Done | Motion files per sign, made from the sign videos | TC-04, TC-06 |
| FR-8 | Animate a 3D avatar and render a lesson with synchronised captions | Done | AJ avatar animated in Blender, composed with captions and a sign strip | TC-08 to TC-12 |
| FR-9 | Store finished lessons in a searchable, curriculum tagged library | Not started | Planned after the mid defense | |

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

| ID | Requirement | Status in MVS |
|---|---|---|
| NFR-1 Usability | Lessons can be watched on slow connections and basic devices | The lesson is one ordinary H.264 video file that plays offline |
| NFR-2 Accuracy | Motion and gloss stages meet agreed thresholds before a lesson is published | Motion detection is measured (see test results). PSL review of the glosses is still pending |
| NFR-3 Extensibility | New topics and signs can be added without redesigning the system | A new lesson gets its own folder in `Platform/videos` with a lesson file and a gloss file. Signs that are not yet in the shared sign library are added to it and the same scripts are used |
| NFR-4 Data ethics | Login details are stored securely and signers give informed consent | No user data is collected by the MVS. Permission requests for the sign videos and the lesson video are pending |
| NFR-5 Performance | Playback uses pre made clips, with no live rendering | Met: the lesson is rendered once |

## Constraints and assumptions

* The PSL.org.pk dictionary is currently our only source of signs.
* Curriculum signs that the web does not provide will be recorded later with a fluent PSL signer.
* The team has two members and no PSL fluent signer yet, so the signing is a draft.
* The MVS was built on Windows with Blender 5.1 and Python 3.11. The pipeline also runs on macOS (Python 3.12, MediaPipe 0.10.15).
* The sign videos of the lessons and the source lesson video belong to their owners and are not shared in the repository.

## Out of scope for the MVS

Web or mobile app, user accounts, automatic text to gloss generation, live translation, and lessons beyond the chosen topic.
