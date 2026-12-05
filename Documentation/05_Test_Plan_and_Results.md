# Test plan and results

## Objectives

We test that the MVS lesson is complete, faithful to its sources and easy to watch, and we set out how it will be tested with signers, students, teachers and parents.

## Scope

In scope: video selection, transcript, gloss sequence, sign library, motion reading, avatar animation and the lesson video. Out of scope for now: web library, user accounts and automatic gloss generation.

## Environment

Windows 11, Python 3.11, MediaPipe 0.10.14, OpenCV 4.11, Blender 5.1.2 and Google Chrome.

## Test cases and results

| ID | Requirement | What is tested | Pass criterion | Result | Status |
|---|---|---|---|---|---|
| TC-01 | FR-1 to FR-3 | Candidate videos scored with the same criteria | The chosen video has the highest score and stays first under other weightings | 69.9 against 66.0 for the next video; first under equal weights and under heavier coverage | Pass |
| TC-02 | FR-4, MR-6 | Transcript and narration compared with the diagrams and basic facts | Errors found are corrected in signs and captions | One factual error and three wording problems handled | Pass |
| TC-03 | FR-6 | Every gloss has a sign video or a written rule | The build stops if any gloss is unresolved | No unresolved gloss | Pass |
| TC-04 | FR-7 | Sign videos downloaded correctly | All files are valid videos | 169 of 169, none failed | Pass |
| TC-05 | FR-7 | Each sign video shows the sign once | Checked by eye on sampled frames of every video | All 169 | Pass |
| TC-06 | NFR-2 | Hands and face found while signing | At least 95 percent overall | Left hand 98.7 percent, right hand 98.1 percent, face 100 percent over 129 signs | Pass |
| TC-07 | FR-8 | Avatar compared with the real signer for every sign, pointing gesture and head shake | Hand shape and position broadly match | 143 frames compared; problems found were fixed (see below) | Pass (team check only) |
| TC-08 | MR-1 | Negation | Every NOT shows a head shake and the word NOT | All three | Pass |
| TC-09 | MR-3, MR-5 | Signs follow the gloss sequence and the strip highlights the current one | Order matches the lesson file | 31 ideas and 6 title cards in order, with fingerspelling and pointing | Pass |
| TC-10 | MR-5, usability | Smoothness of movement | No bone turns faster than its limit between frames | Arms 17 degrees, hands 26, fingers 32, head 1.8: all within limits | Pass |
| TC-11 | FR-5, MR-2 | Captions | Every part has English and Urdu captions, with Urdu letters joined correctly | All parts | Pass |
| TC-12 | FR-8, MR-4, MR-7, NFR-1 | Finished video | Plays offline, full resolution, credits and review notice shown | 12 minutes 18 seconds, 1920 x 1080, 30 frames per second, H.264, about 152 MB; all 22,137 frames decode; credits and notice on screen | Pass |
| TC-13 | NFR-3 | The lesson can still be built after the project folders were rearranged | Three parts rendered again look the same as in the finished video | Two lesson parts and the end card compared frame by frame at three points each: same pictures, captions, signs and credits | Pass |

Signs where one hand was found in fewer than 85 percent of the frames in which it was raised: LEARN, GLASSES, WEAR and FALL. These should be checked first by a signer.

## Problems found during testing and how we fixed them

| Problem | Fix |
|---|---|
| Finger and wrist bones jumped by up to 180 degrees between frames | Finger joints now bend only as real joints do, one or two frame glitches are removed and a speed limit is enforced |
| Hands near the face covered the avatar's eyes | Positions near the face are placed relative to the nose, with larger distances for the cartoon head |
| Chest level signs appeared too low | Heights and sideways positions are now measured in the picture, not from the 3D estimate |
| A resting arm stuck out at the hip | An arm that is not raised now hangs naturally |
| The avatar kept its eyes closed while the signer looked down | Long closures are shown as looking down |
| Caption text overlapped during changes between sentences | Only the picture fades between sentences |
| A title banner of the source video was caught halfway across one picture | The seconds shown for that sentence were changed |
| The narration of the source video was wrong about lunar eclipses | Captions and signs give the correct fact |
| Leaving out NOT would have reversed three sentences | A head shake and the word NOT are shown |
| Several dictionary words had the wrong meaning (for example the political "revolution") | Correct entries were chosen and listed |

## User testing (planned, not yet run)

| Test | Who | Method | Target |
|---|---|---|---|
| Sign accuracy | PSL fluent signer or interpreter | Rate every sign as recognisable or not, and the order as natural or not | At least 90 percent of signs recognisable; all corrections recorded |
| Understanding | Deaf students, Grades 4 to 6 | Short questions before and after the lesson | Higher scores after the lesson |
| Usability | Teachers and parents | System Usability Scale after watching | Score of 68 or higher |
| Baseline needs | Students, teachers, parents, signers | Questionnaire and interview guides in `Submissions/Drafts/Ishaara_AI_Data_Collection_Instruments.docx` | Completed before evaluation |

Every participant gives informed consent.

## Risks

| Risk | Effect | What we do |
|---|---|---|
| The signs or their order are not correct PSL | Students could be misled | Signer review before any use; the video states it is not yet reviewed |
| Permission is not granted by FESF or Smile and Learn | The lesson cannot be published | Request early. Without FESF permission we would have to record every sign we use (129 for video 1 alone, more than the 100 planned); we would draw our own diagrams in place of the lesson pictures |
| Tracking errors in some signs | A sign may be unclear | Flagged signs are reviewed first and re recorded |
| Only one source of signs | Some terms have no sign | Substitutes are listed; record these with a signer |
| Limited computing resources | Long rendering | Fast render engine and two render processes |
