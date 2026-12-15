# Backend

The shared database of the website is **Supabase** (a hosted Postgres database with accounts). The uploaded video files are in **Cloudflare R2** (see `Platform/frontend/lib/r2.js`).

| File | What it is |
|---|---|
| supabase/schema.sql | The tables (profiles, videos, lesson_settings), and who may do what (row level security). Run it once in the Supabase SQL Editor; running it again is safe |

How to set it up and connect the website: [Platform/frontend/README.md](../frontend/README.md#setting-up-the-database-and-the-video-storage-once-for-the-team).

The lesson videos made by the pipeline are not in the database: every lesson video keeps its data as files in its own folder under `Platform/videos`, and the signs shared by all videos are in `Platform/library`.
