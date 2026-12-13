# Study Tracker: Architecture

Personal, single-user web app: a daily study planner plus notepad. Syllabi are imported from markdown, one topic per syllabus is picked each day, progress is tracked with five statuses, and notes sync to the cloud.

## 1. Goals
- Import a markdown syllabus (Java, DevOps, System Design, ...).
- Pick one topic per syllabus per day ("Topic of the day").
- Track each item with a status: `[ ]` Not started, `[~]` Learning, `[P]` Practicing, `[x]` Completed, `[R]` Needs revision.
- Show today's coverage and % complete per syllabus.
- Profile page: total topics covered, streak, per-syllabus progress.
- Cloud notepad per syllabus and per topic.
- Personal use only: one user, simple login.

## 2. Tech stack (recommended)
| Layer | Choice | Why |
|---|---|---|
| Frontend | React + Vite + TypeScript | Fast, simple SPA |
| Styling | Tailwind CSS | Quick, clean UI |
| Backend / DB | Supabase (Postgres + Auth + REST) | Free tier, cloud sync, no server to run |
| Markdown | `remark` / `markdown-it` | Parse syllabus; render notes |
| Hosting | Vercel or Netlify | Free static hosting |

Alternative: Firebase (Firestore + Auth). The data model below maps to either.

## 3. High-level diagram
```
Browser (React SPA)
  |-- Syllabus Importer (markdown -> sections/items)
  |-- Daily Picker (chooses topic per syllabus)
  |-- Progress Engine (status counts, % complete, streak)
  |-- Notepad (markdown editor, autosave)
  v
Supabase: Auth + Postgres (row-level security by user_id)
```

## 4. Data model
**syllabus**: `id, user_id, title, priority, goal, created_at`

**section**: `id, syllabus_id, title, position` (e.g. "Collections Framework")

**item**: `id, section_id, syllabus_id, kind (topic | exercise | interview | criteria), text, position, status (not_started | learning | practicing | completed | revision), completed_at`

**daily_pick**: `id, user_id, date, syllabus_id, item_id` (unique on `user_id, date, syllabus_id`)

**note**: `id, user_id, syllabus_id, item_id (nullable), body_md, updated_at` (null `item_id` = syllabus-level notepad)

**activity_log**: `id, user_id, item_id, from_status, to_status, at` (feeds streak and history)

Row-level security: every table is filtered by `user_id = auth.uid()`.

## 5. Key logic
**Import**
- `# ` = syllabus title; `> **Priority/Goal**` = metadata.
- `## ` = section; `### Topics to Learn`, `### Practical Exercises` set the item `kind`.
- `- [ ] text` = item; `[ ]` `[~]` `[P]` `[x]` `[R]` map to the five statuses.

**Topic of the day**
1. For each syllabus, if a `daily_pick` exists for today, use it.
2. Otherwise choose, in order: items with status `revision` that are due, then the next `not_started` topic by position, then `learning`/`practicing` leftovers.
3. Save the pick; unfinished picks roll over to tomorrow.

**Progress**
- % covered per syllabus = `completed items / total items` (setting: optionally count `practicing` as half).
- Today view: today's picks, statuses changed today, daily % done.
- Profile: total completed, per-syllabus %, streak (consecutive days with at least one completion).

## 6. Screens
1. **Today**: one card per syllabus with topic, status selector, notes box, progress bar.
2. **Syllabi**: list, import (paste markdown), per-section item list with status.
3. **Notes**: syllabus and topic notes, search.
4. **Profile**: totals, % per syllabus, streak, heatmap.

## 7. Non-functional
- Auth: Supabase email login (or magic link); single user.
- Autosave notes with debounce; optimistic UI updates.
- Offline-tolerant: cache last state in local storage; sync on reconnect.
- Export: download all data and notes as markdown/JSON for backup.

## 8. Build plan
1. Scaffold app, auth, DB schema + RLS.
2. Markdown importer and syllabus screen.
3. Status updates and progress calculation.
4. Daily picker and Today screen.
5. Notepad with autosave.
6. Profile page, streak, export.
