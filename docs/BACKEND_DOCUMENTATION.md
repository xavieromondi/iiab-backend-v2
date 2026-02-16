# Backend Documentation

Last updated: 2026-02-16
Project root: `/home/xavier/Desktop/backend`

## 1) Backend at a Glance
This project uses Nuxt 3 server routes (`server/api/**`) as a filesystem-backed API (JSON files + uploaded files on disk).

- Runtime server: Nuxt/Nitro
- API base: `/api/*`
- Persistence: local files under `server/api/**/**-data`
- Auth model: lightweight per-route checks (no centralized auth middleware)

## 2) Root Folder Walkthrough

### Core config/runtime files
- `.env`: runtime env vars (currently includes `PORT`, `MATOMO_TOKEN`).
- `.gitignore`: excludes build output, `node_modules`, logs, and local env files.
- `package.json`: Nuxt app scripts (`dev`, `build`, `generate`, `preview`) and deps (`nuxt`, `vue`, `vue-router`).
- `package-lock.json`: lockfile for exact npm dependency graph.
- `nuxt.config.ts`: dev server port (`3001`), compatibility date, commented baseURL for `/home/` deployments.
- `tsconfig.json`, `server/tsconfig.json`: TypeScript config references for Nuxt-generated settings.
- `README.md`: default Nuxt starter README (not project-specific backend docs).

### App/static/documentation assets in this repo
- `app.vue`, `pages/index.vue`, `public/*`, `fonts/*`: UI/static content shipped with the same Nuxt app.
- `docs/IIAB_End_User_Guide.*`, `docs/IIAB_Technical_Guide.*`: existing product docs.
- `200.html`, `404.html`, `_payload.json`, `directory-structure.txt`, `favicon.ico`, `robots.txt`: static/export artifacts and metadata.

### Generated/build folders (not hand-maintained backend logic)
- `.nuxt/`, `.output/`, `dist/`, `_nuxt/`, `node_modules/`

## 3) API Folder Walkthrough (`server/api`)

### `server/api/crud.js`
- Placeholder file; no active logic.

### `server/api/admins`
- `index.js` → `/api/admins`
- `admins-data/*.json`: one file per admin account, filename = `sha256(username+password).json`.

Behavior:
- `GET`: returns all admin objects.
- `POST`:
  - `{ login: true, username, password }` performs login by filename hash match.
  - otherwise creates admin `{ username, id, modified }`.
- `PUT`: updates admin credentials by renaming hashed filename.
- `DELETE`: deletes admin by credentials.

### `server/api/assignments`
- `assignments-config.json`: teacher access code config (default `teacher123`).
- `index.js` → `/api/assignments`
- `files/index.js` → `/api/assignments/files`
- `submissions/index.js` → `/api/assignments/submissions`
- `submission-files/index.js` → `/api/assignments/submission-files`
- Data folders:
  - `assignments-data/*.json`
  - `files-data/*` (assignment attachments)
  - `submissions-data/*.json`
  - `submissions-files/*` (learner submission files)

Behavior summary:
- `/api/assignments`
  - `GET`: validate teacher code, fetch by assignment code/id, or list for teacher.
  - `POST`: create assignment (teacher code required).
  - `PUT`: update assignment (teacher code required).
  - `DELETE`: delete assignment (teacher code required).
- `/api/assignments/files`
  - `GET ?file=`: stream attachment by filename.
  - `POST` multipart: upload files linked to `assignment_id`.
- `/api/assignments/submissions`
  - `GET ?assignment_id=&teacher_code=`: list submissions for assignment.
  - `POST` multipart (`meta` JSON + files): create submission.
  - `PUT`: teacher grading updates `manual` score/feedback.
- `/api/assignments/submission-files`
  - `GET ?file=`: stream uploaded submission file.

### `server/api/class_types`
- `index.js` → `/api/class_types`
- `class_types-data/*.json`: class type records (grade/group type metadata).
- `iiab-backend-backup-2026-02-06-1136.zip`: local backup artifact.

Behavior:
- `GET`: list all class types.
- `POST`/`PUT`: upsert class type JSON by `id`.
- `DELETE`: remove by `id`.

### `server/api/classes`
- `index.js` → `/api/classes`
- `classes-data/*`: class records (filenames generally `<classId>_<schoolId>`).

Behavior:
- `GET`: list classes, optional `?school=` filter.
- `POST`: create class (requires `name` and `group`), sets `id`/`modified` timestamp.
- `PUT`: update class by `id` (renames file if school segment changes).
- `DELETE`: remove class by `id`.

### `server/api/files`
- `index.js` → `/api/files`
- `files-data/*`: uploaded media files (currently MP4 examples).

Behavior:
- `GET ?file=`: returns one video file (`video/mp4`).
- `GET ?id=`: returns files belonging to a user id (filename match).
- `POST` multipart: stores file as `<user_id>_<original_name>`.
- `DELETE ?id=`: deletes a file by filename.

### `server/api/matomo`
- `index.js` → `/api/matomo`

Behavior:
- `GET` only.
- Requires `MATOMO_TOKEN` in env and `start` + `end` query range.
- Uses `site_id` query or `MATOMO_SITE_ID` (fallback `1`).
- Proxies allowlisted Matomo API methods:
  - `VisitsSummary.get`
  - `Actions.get`
  - `Events.getNameFromCategory`
- Default (no `method`) returns `{ visits, actions }` summary.

### `server/api/pupils`
- `index.js` → `/api/pupils`
- `pupils-data/*`: pupil records.

Behavior:
- `GET`: list pupils, optional `?school=` filter.
- `POST`: create pupil (requires `name`).
  - Backend generates `id`, `modified`.
  - Backend auto-generates `pupil_id` as `P<timestamp>` if missing/blank.
- `PUT`: update pupil by `id`.
  - Preserves existing `pupil_id` if omitted.
- `DELETE`: remove by `id`.

### `server/api/regions`
- `index.js` → `/api/regions`
- `regions-data/*.json`: region entries.

Behavior:
- `GET`: list regions.
- `POST`/`PUT`: upsert region by `id`.
- `DELETE`: remove by `id`.

### `server/api/schools`
- `index.js` → `/api/schools`
- `schools-data/*.json`: school entries (filename includes region segment where available).

Behavior:
- `GET`: list schools, optional `?region=` filter.
- `POST`: create school (`name` required), sets `id`/`modified`.
- `PUT`: update by `id`.
- `DELETE`: remove by `id`.

### `server/api/sessions`
- `index.js` → `/api/sessions`
- `sessions-data/*.json`: session events.

Behavior:
- `GET`: returns all session JSON rows.
- `POST`: starts/saves session row.
  - Requires `school` and `class_`.
  - `start_time` auto-added if missing.
  - Stored filename: `<class_>_<school>_<start_time>.json`.

Important current model:
- Session storage is group/class based (no required pupil field).

### `server/api/subjects`
- `index.js` → `/api/subjects`
- `subjects-data/*.json`: subject records.

Behavior:
- `GET`: list subjects.
- `POST`/`PUT`: upsert by `id`.
- `DELETE`: remove by `id`.

### `server/api/teachers`
- `index.js` → `/api/teachers`
- `teachers-data/*.json`: teacher records keyed by timestamp id.

Behavior:
- `GET`: list teachers, optional `?school=` filter.
- `POST`: create teacher (`name` required), sets `id`/`modified`.
- `PUT`: update by `id`.
- `DELETE`: remove by `id`.

### `server/api/users`
- `index.js` → `/api/users`
- `users-data/*.json`: generic user records.

Behavior:
- `GET`: list users.
- `POST`/`PUT`: upsert user if body has `id`.
- `DELETE ?id=`: remove by id.

## 4) Data Folder Inventory (Current Snapshot)

File counts under `server/api/*/*-data`:
- `admins-data`: 2
- `assignments-data`: 0
- `assignments/files-data`: 0
- `assignments/submissions-data`: 0
- `class_types-data`: 7
- `classes-data`: 18
- `files-data`: 2
- `pupils-data`: 5
- `regions-data`: 4
- `schools-data`: 11
- `sessions-data`: 303
- `subjects-data`: 2
- `teachers-data`: 0
- `users-data`: 0

Sample row shapes:
- Pupil: `{ id, name, school, class/group fields, pupil_id, modified, ... }`
- Session: `{ school, class_, start_time, ... }`
- School/class/teacher: timestamp id + metadata fields

## 5) Environment Variables

Used in backend code:
- `PORT` (from `.env`, Nuxt server runtime porting strategy)
- `MATOMO_TOKEN` (required by `/api/matomo`)
- Optional/fallback vars used in code:
  - `MATOMO_URL`
  - `MATOMO_SITE_ID`
  - `ASSIGNMENT_TEACHER_CODE`

## 6) How Current Backend Supports Your Recent Changes

- Group-based session tracking: `/api/sessions` now requires `school` + `class_` instead of pupil selection.
- Pupil registration update: `/api/pupils` auto-generates `pupil_id` when absent and preserves it on update.
- Matomo analytics proxy: `/api/matomo` provides summary + allowlisted method proxy for dashboard analytics.

## 7) Operational Notes

- Storage is file-based; no DB transaction/concurrency controls.
- Most endpoints trust caller input (minimal validation/auth).
- Some filename conventions are inconsistent (`.json` extension not always used in every folder).
- `server/api/files/index.js` returns upload URL without the user-id prefix in one response path (`/api/files?file=<originalName>`), while files are stored as `<userId>_<originalName>`.

