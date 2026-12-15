# Frontend

The website where students, teachers and parents watch the lessons, made with **Next.js** (React). It has three pages:

1. **The first page** (`/`): a frosted glass panel over silver, white and soft periwinkle silk waves. On it: the name ISHAARA AI drawn as a logo (chunky slate-periwinkle letters with inline cuts, two dots over an A, an R whose leg kicks down to a periwinkle line, and a last I that is a little person who nods), the tagline "Learning that speaks with your hands", the Begin Learning button (with a small hand that waves), and the signing people standing in an arched glass window. Begin Learning, a click anywhere, a key (Enter, Space, arrow down), scrolling down or a swipe up slides it up like a window and opens the login.
2. **The login** (`/login`): the same silk, two signers in an arched glass window, and a frosted glass card with the small logo, the fields (email or username, password with show and hide), Forgot password, Sign in, Google, Facebook and X, Create an account, and Continue as guest.
3. **The lessons** (`/lessons`): one player and the playlist beside it, in the same colours. When a lesson ends, the next one starts (it can be turned off). Every lesson has two versions: the **PSL lesson** (AJ signs, with the lesson's pictures) and **with the YouTube video** (the collage). Switching keeps the sentence being watched. Under the player: the lesson's sources and every sentence in English and Urdu; clicking a sentence plays it. The page remembers where each lesson was left and which lessons were watched (in the browser only).

**The login is a design for now, not real accounts.** There is no server with accounts yet: Sign in checks the fields and remembers the name and email in this browser only (never the password), then opens the lessons. Forgot password and Google, Facebook and X say they are not connected yet. Real accounts (a server, stored passwords, password reset) have to be added before real learners use the site.

| File | What it is |
|---|---|
| app/page.js, app/landing.css | The first page |
| app/login/page.js, app/login.css | The login |
| app/lessons/page.js, app/lessons.css | The lessons: player, versions, sentences and playlist |
| app/layout.js, app/globals.css | The page around them, the colours, the silk, the logo's movement and the button |
| app/media/[...path]/route.js | Plays the lesson videos from the video folders (only .mp4 files inside the project folder) |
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

Not to be put online before the owners of the YouTube videos and FESF give permission.

The earlier browser demo is separate and stays in `Platform/prototype`.
