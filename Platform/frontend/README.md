# Frontend

The website where students, teachers and parents watch the lessons, made with **Next.js** (React). It has six pages for learners, and admin pages:

1. **The first page** (`/`): a frosted glass panel over silver, white and soft periwinkle silk waves. On it: the name ISHAARA AI drawn as a logo (chunky slate-periwinkle letters with inline cuts, two dots over an A, an R whose leg kicks down to a periwinkle line, and a last I that is a little person who nods), the tagline "Learning that speaks with your hands", the Begin Learning button (with a small hand that waves), and the signing people standing in an arched glass window. Begin Learning, a click anywhere, a key (Enter, Space, arrow down), scrolling down or a swipe up slides it up like a window and opens the login.
2. **The login** (`/login`): the same silk, two signers in an arched glass window, and a frosted glass card with the small logo, a Learner / Admin switch (`/login?as=admin` opens it on Admin), the fields (email or username, password with show and hide), Forgot password, Sign in, Google, Facebook and X, Create an account, and Continue as guest.
3. **Home** (`/home`), opened after the login: the grades as glass cards in a deck that slides (arrows, dots, arrow keys, a swipe or a sideways scroll). The card in the middle opens its grade. Only Grade 4 has lessons; Grades 5 and 6 open an empty page for now.
4. **A grade** (`/grade/4`): Science and Maths as two cards, each with a drawing in an arched glass window. Maths says its lessons are on the way.
5. **A subject** (`/grade/4/science`): the playlist. The lesson to watch next (or to continue) as a large card, then every lesson of the subject with its parts, length and how much was watched. A lesson opens on the watch page. Lessons an admin has hidden are not shown, and uploaded videos are listed with the lessons of their class and subject.
6. **Watch** (`/watch/01_earth_in_the_solar_system`): the lesson in a large player in a glass frame, with the other lessons of its grade and subject at the side. The player has its own controls (play, back and ahead 10 seconds, the position, the speed, the sound, and full screen); in full screen only the video and its controls are left. Keys: Space or K, F, the left and right arrows, M. Every lesson shows one video: AJ signing beside the original YouTube video (the collage, `<name>_Collage.mp4`), or AJ alone (`<name>.mp4`) where the collage is not made. Under the player: the title, the parts of the lesson (a click jumps to a part) and the links to the original YouTube videos. When a lesson ends, the next one starts (Play next can be turned off). The page remembers where each lesson was left and which lessons were watched (in the browser only). An uploaded video plays here as just the video. The old address `/lessons` sends links on to this page.
7. **The admin pages** (`/admin`), in the same glass look, for someone signed in as Admin:
   - **Dashboard**: "Hello, *name*", how many lessons are on the site, hidden and uploaded, three cards (Upload a video, Remove a video, Lesson library) and the latest uploads.
   - **Upload a video** (`/admin/upload`): drag and drop or browse, a preview of the video, the lesson's details (title, class, subject, chapter, link to the original video, notes), a box to confirm the team may use the video, a progress bar (with Cancel), and then a page that shows the video uploaded with its details.
   - **Remove a video** (`/admin/remove`): hide a lesson from learners and show it again (nothing is deleted), or **Delete** any video (for good; it asks first). Deleting an upload also deletes its file; deleting a signed lesson only takes it off the website (it is listed in `data/removed.json`), and its video files stay on the computer.
   - **Lesson library** (`/admin/library`): every lesson and upload as a card, with its status (on the site or hidden), a preview, and **Hide** / **Put on the site**. Every uploaded video is on the site as soon as it is uploaded: it appears in the learners' playlist after the signed lessons, as just the video (no versions or sentences). Only MP4 uploads can be played in the browser, so only they are shown. What an admin uploads, hides or deletes also reaches the learners' pages that are already open, within about 8 seconds, without reloading; if the lesson being watched is taken off, the watch page says so. An admin on the learners' pages sees exactly what learners see (hidden lessons are previewed in the Library).

Every page has the same borders: a light periwinkle and lavender gradient edge around the large glass parts, and a soft lavender line around buttons, fields and chips (`app/edges.css`).

**The login is a design for now, not real accounts.** There is no server with accounts yet: Sign in checks the fields and remembers the name and email in this browser only (never the password), then opens the home page (or the admin pages, for Admin). Anyone can choose Admin: **the admin pages are not protected yet**, so their API answers only to this computer (`npm run dev` listens on localhost only, and requests with another host name are refused). Forgot password and Google, Facebook and X say they are not connected yet. Real accounts (a server, stored passwords, password reset) have to be added before real learners use the site.

| File | What it is |
|---|---|
| app/page.js, app/landing.css | The first page |
| app/login/page.js, app/login.css | The login |
| app/home/page.js | Home: the deck of grades |
| app/grade/[grade]/page.js | A grade: its subjects |
| app/grade/[grade]/[subject]/page.js | A subject: its playlist |
| app/hub.css | The look of the home, grade and subject pages |
| components/Hub.js | The frame of those pages: the silk, the glass bar with the logo, where the learner is, and the learner |
| components/Art.js | The drawings of the subjects and lessons |
| lib/catalog.js | The grades and subjects, and which lessons belong to each (from the "grade" of every lesson, for example "Grade 4 Science") |
| app/watch/[lesson]/page.js, app/watch.css | Watch: the player, its controls, the parts and the playlist |
| app/lessons/page.js | Sends the old address of the player on to the watch page |
| app/edges.css | The borders of every page |
| app/layout.js, app/globals.css | The page around them, the colours, the silk, the logo's movement and the button |
| app/admin/ (layout.js, page.js, upload/, remove/, library/), app/admin.css | The admin pages |
| app/api/lessons/route.js | The lessons for the learners' pages, without the hidden ones |
| app/api/admin/ (overview, upload, uploads/[id], visibility) | What the admin pages read and change (this computer only) |
| lib/admin-server.js | Reads and writes the admin's files: data/hidden.json and Platform/uploads |
| components/AdminContext.js, components/Icon.js | The admin signed in and their data, shared by the admin pages; the small icons |
| data/hidden.json | The lessons hidden from learners (made by Remove a video) |
| app/media/[...path]/route.js | Plays the lesson videos from the video folders (only .mp4 files inside the project folder). A video that is not where the playlist says is also looked for, by its name, in the output and collage_prototype folders of every lesson |
| components/Logo.js | The ISHAARA AI logo, drawn |
| components/Silk.js | The silk background |
| components/Hand.js | The hand on the buttons: the "hand" icon of Lucide (lucide.dev), ISC licence: free to use, keep the credit |
| lib/session.js | Who is signed in (this browser only) |
| public/assets/people.png | The five signing people. A stock illustration: check its licence before the site is published |
| public/assets/signers.png | The two signers on the login. Check its licence before the site is published |
| build_site.py | Writes data/lessons.json from the video folders |
| data/lessons.json | The playlist: lessons, sentences and the start time of every sentence in both versions (made by build_site.py) |

## Opening the website

Once, to install Next.js and React (needs Node.js 18.18 or newer):

```bash
cd Platform/frontend
npm install
```

After making or changing a lesson video, and to open the site:

```bash
cd Platform/frontend
python3 build_site.py
npm run dev
```

Then open http://localhost:3000 in Chrome, Edge or Safari.

The videos are not copied into this folder: the site plays them from the video folders, where make_lesson.py and make_collage.py put them (they are kept out of git, because they show the YouTube videos and the PSL dictionary's signs). The page loads its font (Inter) from Google Fonts.

Uploaded videos are saved in `Platform/uploads/<date-time>_<title>/` (the video, and upload.json with its details). They are kept out of git, because they may be someone else's videos. Uploading only saves the video; upload.json says whether it is on the site (`on_site`).

Not to be put online before the owners of the YouTube videos and FESF give permission.

The earlier browser demo is separate and stays in `Platform/prototype`.
