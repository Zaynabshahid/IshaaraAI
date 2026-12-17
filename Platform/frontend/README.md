# Frontend

The website where students, teachers and parents watch the lessons, made with **Next.js** (React). It has twelve pages for learners, and admin pages:

1. **The first page** (`/`): a frosted glass panel over silver, white and soft periwinkle silk waves. On it: the name ISHAARA AI drawn as a logo (chunky slate-periwinkle letters with inline cuts, two dots over an A, an R whose leg kicks down to a periwinkle line, and a last I that is a little person who nods), the tagline "Every lesson, in your language", the Begin Learning button (with a small hand that waves), and the signing people standing in an arched glass window. Begin Learning, a click anywhere, a key (Enter, Space, arrow down), scrolling down or a swipe up slides it up like a window and opens the login.
2. **The login** (`/login`): the same silk, two signers in an arched glass window, and a frosted glass card with the small logo, a Learner / Admin switch (`/login?as=admin` opens it on Admin), the fields (email, password with show and hide), Forgot password, Sign in, Google, Facebook and X, Create an account, and Continue as guest.
3. **Home** (`/home`), opened after the login: the grades as glass cards in a deck that slides (arrows, dots, arrow keys, a swipe or a sideways scroll). The card in the middle opens its grade. Only Grade 4 has lessons; Grades 5 and 6 open an empty page for now.
4. **A grade** (`/grade/4`): Science and Maths as two cards, each with a drawing in an arched glass window. Maths says its lessons are on the way.
5. **A subject** (`/grade/4/science`): the playlist. The lesson to watch next (or to continue) as a large card, then every lesson of the subject with its parts, length and how much was watched. A lesson opens on the watch page. Lessons an admin has hidden are not shown, and uploaded videos are listed with the lessons of their class and subject.
6. **Watch** (`/watch/01_earth_in_the_solar_system`): the lesson in a large player in a glass frame, with the other lessons of its grade and subject at the side. The player has its own controls (play, back and ahead 10 seconds, the position, the speed, the sound, and full screen); in full screen only the video and its controls are left. Keys: Space or K, F, the left and right arrows, M. Every lesson shows one video: AJ signing beside the original YouTube video (the collage, `<name>_Collage.mp4`), or AJ alone (`<name>.mp4`) where the collage is not made. Under the player: the title, the parts of the lesson (a click jumps to a part) and the links to the original YouTube videos. When a lesson ends, the next one starts (Play next can be turned off). The page remembers where each lesson was left and which lessons were watched (in the browser only). An uploaded video plays here as just the video. The old address `/lessons` sends links on to this page.
7. **About us** (`/about`): what Ishaara AI is, why we made it, the team, with a round frame for each member's photo, and our supervisors. To show a photo, put it in `public/team/` as `zaynab.jpg` or `laiba.jpg`; until then the frame is an empty space.
8. **FAQs** (`/faqs`): questions and answers about the lessons, the site and the progress, with a search and a filter by topic; each answer opens under its question.
9. **Contact us** (`/contact`): a form for a question, a problem or a lesson idea. Messages are kept in the shared database (table `contact_messages`; only admins can read them, in Supabase's Table Editor). Without the database they are kept in `data/messages.json`, which stays out of git because it holds names and emails.
10. **Profile** (`/profile`): the learner's name and colour (both can be changed), how much of the site they have watched, and the lessons to continue.
11. **Settings** (`/settings`): light, dark or the same as the device; standard or large text; animations on or off; the next lesson playing on; the usual speed; and resetting the progress. Kept in this browser (`lib/prefs.js`, `public/prefs.js`).
12. **Log out** (`/logout`): forgets who is signed in on this browser (the progress and settings stay) and waves goodbye.
13. **The admin pages** (`/admin`), in the same glass look, for someone signed in as Admin:
   - **Dashboard**: "Hello, *name*", how many lessons are on the site, hidden and uploaded, three cards (Upload a video, Remove a video, Lesson library) and the latest uploads.
   - **Upload a video** (`/admin/upload`): drag and drop or browse, a preview of the video, the lesson's details (title, class, subject, chapter, link to the original video, notes), a box to confirm the team may use the video, a progress bar (with Cancel), and then a page that shows the video uploaded with its details.
   - **Remove a video** (`/admin/remove`): hide a lesson from learners and show it again (nothing is deleted), or **Delete** any video (for good; it asks first). Deleting an upload also deletes its file; deleting a signed lesson only takes it off the website (it is marked in the database), and its video files stay on the computers.
   - **Lesson library** (`/admin/library`): every lesson and upload as a card, with its status (on the site or hidden), a preview, and **Hide** / **Put on the site**. Every uploaded video is on the site as soon as it is uploaded: it appears in the learners' playlist after the signed lessons, as just the video (no versions or sentences). Only MP4 uploads can be played in the browser, so only they are shown. What an admin uploads, hides or deletes also reaches the learners' pages that are already open, within about 8 seconds, without reloading; if the lesson being watched is taken off, the watch page says so. An admin on the learners' pages sees exactly what learners see (hidden lessons are previewed in the Library).
   - **People** (`/admin/people`): every account, learner or admin, and **Make admin** / **Make learner** (an admin cannot change their own role). Someone who uses **Create an admin account** on the Admin side of the login asks to be an admin: they are listed first, with **Approve** / **Decline**, and cannot open the admin pages until a **manager** approves them. Only managers (set in Supabase, for example Laiba and Zaynab) see these buttons; admins upload, hide and delete videos but cannot approve admins or change roles.

The learners' pages share a navigation bar: Home, Grades (a small menu of the grades), About us, FAQs and Contact us, a light and dark switch, and the learner's menu with Profile, Settings and Log out. On a phone the links fold into a menu. About us, FAQs, Contact us, Settings and Log out are open to everyone; the other pages need a learner signed in. The admin pages have the same bar with their own links (Dashboard, Upload, Remove, Library, People) and the admin's menu (the learners' pages, Settings, Sign out). The first page and the login have the light and dark switch in the corner.

The whole site has the same effects: a pill that slides under the links, a soft light that follows the pointer over cards, a ripple on pressed buttons, parts that rise into view as the page is scrolled, a few drifting lights behind the pages, and a circle that spreads from the switch when the theme changes. Settings can turn them off.

Every page has the same borders: a light periwinkle and lavender gradient edge around the large glass parts, and a soft lavender line around buttons, fields and chips (`app/edges.css`).

**Accounts, uploads, and what is hidden or deleted are kept in a shared database** (Supabase, with the video files in Cloudflare R2, set up below), so every laptop that runs the site with the same keys shows the same thing: a video one admin uploads, hides or deletes is uploaded, hidden or deleted for every admin and every learner. Supabase keeps the passwords (the website never does) and the database itself decides who may do what (`Platform/backend/supabase/schema.sql`): anyone can watch what is on the site, and only an admin account can upload, hide, delete or make admins. Choosing Admin on the login lets in only an admin account. A guest has no account. Forgot password and Google, Facebook and X are not connected yet.

The signed lessons (made by the pipeline) are not in the database: their videos stay on each computer, as before, and the database only remembers which of them are hidden or deleted.

| File | What it is |
|---|---|
| app/page.js, app/landing.css | The first page |
| app/login/page.js, app/login.css | The login |
| app/home/page.js | Home: the deck of grades |
| app/grade/[grade]/page.js | A grade: its subjects |
| app/grade/[grade]/[subject]/page.js | A subject: its playlist |
| app/hub.css | The look of the home, grade and subject pages |
| components/Hub.js | The frame of the learners' pages: the silk, the drifting lights, the navigation bar and where the learner is |
| components/Art.js | The drawings of the subjects and lessons |
| lib/catalog.js | The grades and subjects, and which lessons belong to each (from the "grade" of every lesson, for example "Grade 4 Science") |
| app/watch/[lesson]/page.js, app/watch.css | Watch: the player, its controls, the parts and the playlist |
| app/lessons/page.js | Sends the old address of the player on to the watch page |
| app/edges.css | The borders of every page |
| components/Navbar.js, app/nav.css | The navigation bar, and the effects of the whole site |
| components/Effects.js | The light that follows the pointer, the ripples, the parts that rise into view, and the settings following the device |
| app/about, app/faqs, app/contact, app/profile, app/settings, app/logout (page.js each), app/pages.css | The pages of the bar |
| app/api/contact/route.js | Keeps the messages of the Contact us page in the shared database |
| app/look.css | The bar, the borders and the effects on the admin pages, the first page and the login |
| app/theme.css | The dark theme of every page |
| lib/prefs.js, public/prefs.js | The learner's settings, put on the page before it is drawn |
| app/layout.js, app/globals.css | The page around them, the colours, the silk, the logo's movement and the button |
| app/admin/ (layout.js, page.js, upload/, remove/, library/, people/), app/admin.css | The admin pages |
| app/api/lessons/route.js | The lessons for the learners' pages: the signed lessons not hidden or deleted, and the uploaded videos on the site (from the database) |
| lib/db.js | The shared database from the browser: sign up, sign in, the admin's videos (upload, hide, delete), the signed lessons' settings, the people and their roles |
| lib/lessons-server.js | For /api/lessons: data/lessons.json and what the database says |
| .env.example | The keys the site needs (Supabase and Cloudflare R2), copied to .env.local (kept out of git) |
| ../backend/supabase/schema.sql | The database: its tables and who may do what |
| lib/r2.js, app/api/videos/route.js | The video files in Cloudflare R2: signed links to upload (admins only, checked with the database), play and delete them |
| components/AdminContext.js, components/Icon.js | The admin signed in and their data, shared by the admin pages; the small icons |
| app/media/[...path]/route.js | Plays the lesson videos from the video folders (only .mp4 files inside the project folder). A video that is not where the playlist says is also looked for, by its name, in the output and collage_prototype folders of every lesson |
| components/Logo.js | The ISHAARA AI logo, drawn |
| components/Silk.js | The silk background |
| components/Hand.js | The hand on the buttons: the "hand" icon of Lucide (lucide.dev), ISC licence: free to use, keep the credit |
| lib/session.js | Who is signed in, as this browser remembers it (the database checks it) |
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

## Setting up the database and the video storage (once for the team)

The accounts and data are in **Supabase**; the video files are in **Cloudflare R2** (no small limit on a file's size; 10 GB free, and watching is free). One person sets both up; everyone then uses the same `.env.local`.

**Supabase (accounts and data)**

1. Make a free account at https://supabase.com and a **New project** (name `ishaara-ai`, a generated database password kept safe, the region nearest to you). Keep **Enable Data API** on.
2. In the project: **SQL Editor**, **New query**, paste all of `Platform/backend/supabase/schema.sql`, **Run**.
3. **Authentication**, **Sign In / Providers**, **Email**: for the team phase, turn **Confirm email** off (otherwise every new account must first open a link in an email, and Supabase's free email sending is limited to a few emails an hour).
4. **Project Settings**, **API** (or the **Connect** button): copy the **Project URL** and the **anon / publishable key** (not the service_role / secret key).

**Cloudflare R2 (the video files)**

5. Make an account at https://dash.cloudflare.com, open **R2 Object Storage** and subscribe to the free plan (Cloudflare asks for a card; the first 10 GB of storage are free).
6. **Create bucket**, named `ishaara-videos`. Leave public access **off**: the videos are played only through signed links.
7. In the bucket: **Settings**, **CORS Policy**, **Add CORS policy**, and paste:
   ```json
   [
     {
       "AllowedOrigins": ["http://localhost:3000"],
       "AllowedMethods": ["GET", "PUT", "HEAD"],
       "AllowedHeaders": ["content-type"],
       "MaxAgeSeconds": 3600
     }
   ]
   ```
   (Add the website's address here too once it is put online.)
8. **R2 Object Storage**, **Manage API tokens** (or **API**, **Manage API tokens**), **Create API token**: permission **Object Read & Write**, only the bucket `ishaara-videos`. Copy the **Access Key ID** and the **Secret Access Key** (the secret is shown only once), and the **Account ID** (on the R2 overview page).

**Connecting the website**

9. In `Platform/frontend`, copy `.env.example` to `.env.local` and fill in all six values. Send the same file to your groupmate privately (not on GitHub, not in a public chat); she puts it in her own `Platform/frontend`. The R2 keys are secret: only the website's server reads them.
10. Stop `npm run dev` (Ctrl+C) and start it again, so that it reads the keys.
11. On the website, **Create an account** with your email. Then make it a manager: in Supabase's **SQL Editor** run
    `update public.profiles set role = 'manager' where email = 'your@email';`
    Do the same for the other manager. Managers are set only here. From then on, managers approve new admins (and make or unmake admins) on the **People** page.

A video can be up to 4 GB. The free 10 GB hold the two lesson videos many times over; Cloudflare's dashboard shows how much is used.

**Copyright.** The uploaded videos are kept private in R2: they play only through links the website makes, and only while they are on the site. Upload only videos the team may use (the upload page asks), and keep the site to the team until the owners of the YouTube videos and FESF have given permission.

## Putting the website online (Vercel)

Online, the signed lessons play from Cloudflare R2. **Send a lesson there only when the owners of its YouTube videos and FESF have given permission**, because everyone can watch it: `node --env-file=.env.local upload_lessons.mjs` (add a folder name for one lesson; `--remove` and a folder name takes it off again). A lesson that is not there is listed as "Video coming soon". The same rule goes for the admin page: an uploaded MP4 is public at once.

1. Run `Platform/backend/supabase/schema.sql` again in Supabase (it adds the table for the Contact us messages).
2. In this folder: `npx vercel`, log in, and accept the default answers.
3. On vercel.com, in the project: **Settings**, **Environment Variables**: add the six values of `.env.local`.
4. `npx vercel --prod` puts the website online with those values. Run it again after every change.
5. Add the website's address (without a `/` at the end) to `AllowedOrigins` in the CORS policy of the R2 bucket, and as the **Site URL** in Supabase (**Authentication**, **URL Configuration**).
