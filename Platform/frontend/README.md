# Frontend

The website where students, teachers and parents watch the lessons. The first page is a frosted glass panel over silver, white and soft periwinkle silk waves. On it: the name ISHAARA AI drawn as a logo (chunky slate-periwinkle letters with inline cuts, two dots over an A, an R whose leg kicks down to a periwinkle line, and a last I that is a little person who nods), the tagline "Learning that speaks with your hands", the Begin Journey button, and the signing people standing in an arched glass window. It lies over the lessons: the Begin Journey button, a click anywhere, a key (Enter, Space, arrow down), scrolling down or a swipe up slides it up like a window, and the Ishaara AI name at the top of the lessons brings it down again. Under it is the playlist of all lesson videos.

- One player, and the playlist beside it. When a lesson ends, the next one starts (it can be turned off).
- Every lesson has two versions: the **PSL lesson** (AJ signs, with the lesson's pictures) and **with the YouTube video** (the collage: the original video and its sound inside the lesson's screen). Switching keeps the sentence being watched.
- Under the player: the lesson's sources (the YouTube videos, with links) and every sentence of the lesson in English and Urdu, grouped by part. Clicking a sentence plays it; the sentence playing is marked.
- The page remembers where each lesson was left and which lessons were watched (in the browser only).
- The colours of the title slide: pale grey green, white, dark red, brown and pink.

| File | What it is |
|---|---|
| index.html | The page: the first page (cover) and the lessons under it |
| home.css, cover.js | The first page and its sliding up |
| (hand on the button) | The hand on the Begin Journey button is the "hand" icon of Lucide (lucide.dev), ISC licence: free to use, keep the credit |
| assets/people.png | The signing people of the title slide. A stock illustration: check its licence before the site is published |
| style.css, app.js | The lessons: player, versions, sentences and playlist |
| build_site.py | Writes lessons.js from the video folders |
| lessons.js | The playlist: lessons, sentences and the start time of every sentence in both versions (made by build_site.py) |

## Opening the website

The videos are not copied into this folder: the page plays them from the video folders, where make_lesson.py and make_collage.py put them (they are kept out of git, because they show the YouTube videos and the PSL dictionary's signs). After making or changing a video:

```bash
cd Platform/frontend
python build_site.py
cd ../..
python -m http.server 8000
```

Then open http://localhost:8000/Platform/frontend/ in Chrome, Edge or Safari. The page loads its font (Inter) from Google Fonts, so it looks right with an internet connection. (Served from the project folder, so that the page can also reach video 1's lesson, which is kept there.)

Not to be put online before the owners of the YouTube videos and FESF give permission.

The earlier browser demo is separate and stays in `Platform/prototype`.
