# unstuck-poster
Posts UnstuckStick Reels to Instagram on a schedule.
- `videos/` holds the MP4s (served by GitHub Pages so Instagram can fetch them).
- `schedule.json` lists each post: `id`, `video`, `caption`, `time` (ISO with timezone, e.g. `2026-12-18T20:00:00+02:00`), `status`.
- The workflow runs every 10 minutes and posts at most one due reel per run.
- Secrets: `IG_ACCESS_TOKEN` (required), `IG_USER_ID` (optional).
