# Project overview

## Ishaara AI

Ishaara AI is an AI powered, avatar based Pakistan Sign Language (PSL) education platform. It delivers Federal Board Grade 4 to 6 Science and Mathematics content to deaf and hard of hearing students through a 3D avatar that performs PSL, with captions in English and Urdu.

Instead of filming and animating every lesson by hand, we take an existing lecture video that covers a syllabus topic, work out what it says, turn it into a sequence of PSL signs (glosses) and have the avatar perform those signs. Finished lessons go into a library that students, teachers and parents can use, including offline.

How the work started and how the pipeline changed since then is described in [06_Progress_and_Roadmap.md](06_Progress_and_Roadmap.md).

## Problem

Pakistan has a real network of special education schools, yet very little teaching is delivered in PSL and aligned with the curriculum. In Punjab alone, the provincial government runs 34 Government Deaf and Defective Hearing Schools (enrolment 6,164) and 119 Government Special Education Centres (enrolment 8,028). Curriculum satisfaction in these institutions has been reported as low as 2 to 5 percent [1].

For a deaf student whose first language is PSL, subtitles are a translation into a second language that the student may not read fluently. Teachers often invent or fingerspell signs for curriculum terms. PSL.org.pk is a valuable dictionary of single signs [2], but it does not offer a complete lesson that follows a syllabus. Commercial learning platforms in Pakistan are made for hearing students.

## Research question

How can a semi automated content pipeline find suitable existing lecture videos and turn them into avatar performed PSL lessons, delivered through a curated library, so that deaf learners in Grades 4 to 6 can learn Science and Mathematics in their own language?

## Users

| Audience | Who they are |
|---|---|
| Primary | Deaf and hard of hearing students in Grades 4 to 6 |
| Secondary | Their teachers and their parents or guardians |
| Tertiary | The general public, for awareness only |

## Scope

In scope:

* Federal Board Grade 4 to 6 Science and Mathematics.
* Existing online lecture videos matched to syllabus topics.
* A pre rendered, captioned PSL lesson library.
* The pipeline that produces it: video matching, transcription, text to gloss, and avatar rendering.

Out of scope:

* Live captioning of classroom speech.
* Recognising signs and turning them into text (the reverse direction).
* Grades outside 4 to 6.

The lessons are delivered on a website, and every lesson is also a video file that can be downloaded and played offline, for schools with poor connections (as we saw during the site visits).

## Market research

We visited two places at opposite ends of Pakistan's schooling system.

**Army Public School (APS).** APS has its own special education wing next to its mainstream campuses. The administration was open to an inclusive education pilot and a supervised demonstration, and the campus already has reliable internet, computer labs and classroom hardware.

**UNICEF supported rural household education centre.** Connectivity and devices are limited, community volunteer teachers are often not fluent in PSL, and parents know little about PSL or their child's progress.

Both visits led us to the same conclusion: lessons should be curated and pre rendered, work on poor connections and basic devices, serve students first, and also help teachers and parents.

## Related work

| Work | What it does | Result | How it relates to us |
|---|---|---|---|
| Deep learning based PSL interpretation [3] | Recognises static PSL signs with YOLOv5 on 9,522 augmented images | 94.67 percent mAP at 0.5 | Shows a usable PSL image dataset can be built. It recognises signs; we perform them |
| PSL recognition: from videos to images [4] | Turns MediaPipe hand landmarks into images and classifies them | 92.5 percent accuracy, 90 percent F1 | Supports MediaPipe for PSL motion. Also recognition only |
| Gloss based baseline for spoken to signed translation [13] | Text to gloss, gloss to pose, pose to video, tested on Swiss sign languages | Open and reproducible | Closest in structure to our pipeline; not built for PSL or a curriculum |
| Hand Talk [6] | Commercial avatar that signs typed or spoken text in Libras and ASL | Used at large scale | Shows avatar signing works at scale. No PSL and no curriculum |
| PSL.org.pk [2] | PSL dictionary with videos, stories and tutorials | Several thousand signs | A trusted source of signs; word level rather than lessons |
| ConnectHear | Recognises PSL from a camera and turns it into text or speech | Commercial product | Works in the opposite direction |

Our position: we do not create new signs and we do not recognise signs. We join existing signs into new, curriculum based lessons that an avatar performs.

## Objectives

Primary objective: build a semi automated pipeline that finds lecture videos matching Grade 4 to 6 Science and Mathematics topics and turns them into PSL lessons performed by a 3D avatar, without animating each lesson by hand.

Other objectives:

* Publish a searchable lesson library for the chosen grades and subjects.
* Match videos to topics using keyword search and transcript similarity (TF-IDF [8] or sentence embeddings [9]).
* Build a reusable sign library stored as motion data. Signs that already exist in the PSL.org.pk dictionary are taken from there. A first set of about 100 curriculum signs that the web does not provide is to be recorded with a fluent PSL signer (see [Sign library and recordings](03_System_Design.md#sign-library-and-recordings)).
* Convert transcripts to glosses with a language model that may only use signs in the sign library.
* Make the library useful to teachers and parents as well.
* Have PSL fluent reviewers and deaf students check the lessons before final submission.
* Extend the same process to more videos as the sign library grows.

## Expected outcomes

* A set of curriculum aligned PSL lessons performed by a 3D avatar.
* A reusable PSL sign motion library.
* A tested pipeline from lecture video to avatar lesson.

## Sustainable Development Goals

* SDG 4, Quality Education: deaf and hard of hearing students get direct access to the curriculum in their own language.
* SDG 10, Reduced Inequalities: the project targets a group that both mainstream education technology and the shortage of PSL fluent teachers leave behind.

## Ethics

Every signer who records signs for us gives informed consent, as does every student, teacher or parent who takes part in testing. The platform stores only basic login details (name, email and role); passwords are kept by Supabase Auth, never by the website. Signs, videos and characters made by others are credited and used with permission (see the roadmap for what is still pending).

## Estimated cost

| Item | Cost (PKR) |
|---|---|
| Signer recording incentive | 20,000 |
| Language model and speech API use | 15,000 |
| Cloud hosting and storage | 8,000 |
| Contingency | 7,000 |
| Total | 50,000 |

## References

[1] B. Akram and R. Bashir, "Special education and deaf children in Pakistan: An overview," Journal of Elementary Education, vol. 22, no. 2, pp. 33-44, 2012.

[2] Family Educational Services Foundation, "Pakistan Sign Language dictionary and resources," https://psl.org.pk.

[3] M. Raza, M. Kazmi and F. Yasir, "Deep learning-based Pakistan sign language interpretation for enhancing communication for individuals with hearing disabilities," ch. 8, IGI Global Scientific Publishing, 2026, pp. 273-314, doi: 10.4018/979-8-3373-2033-5.ch008.

[4] H. M. Hamza and A. Wali, "Pakistan sign language recognition: From videos to images," Signal, Image and Video Processing, vol. 19, art. 682, 2025, doi: 10.1007/s11760-025-04230-4.

[5] C. Lugaresi et al., "MediaPipe: A framework for building perception pipelines," arXiv:1906.08172, 2019.

[6] Hand Talk, "Sign language translator app," https://www.handtalk.me.

[7] N. C. Camgoz, S. Hadfield, O. Koller, H. Ney and R. Bowden, "Neural sign language translation," in Proc. CVPR, 2018, pp. 7784-7793.

[8] K. Sparck Jones, "A statistical interpretation of term specificity and its application in retrieval," Journal of Documentation, vol. 28, no. 1, pp. 11-21, 1972.

[9] N. Reimers and I. Gurevych, "Sentence-BERT: Sentence embeddings using Siamese BERT-networks," in Proc. EMNLP-IJCNLP, 2019, pp. 3982-3992.

[10] A. Radford, J. W. Kim, T. Xu, G. Brockman, C. McLeavey and I. Sutskever, "Robust speech recognition via large-scale weak supervision," in Proc. ICML, 2023, pp. 28492-28518.

[11] V. Bazarevsky, I. Grishchenko, K. Raveendran, T. Zhu, F. Zhang and M. Grundmann, "BlazePose: On-device real-time body pose tracking," arXiv:2006.10204, 2020.

[12] J. Tiedemann and S. Thottingal, "OPUS-MT: Building open translation services for the world," in Proc. EAMT, 2020, pp. 479-480.

[13] A. Moryossef, M. Muller, A. Gohring, Z. Jiang, Y. Goldberg and S. Ebling, "An open-source gloss-based baseline for spoken to signed language translation," 2023, https://github.com/sign-language-processing/spoken-to-signed-translation.
