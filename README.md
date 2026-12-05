# CollabSpace AI — Frontend

React app for **CollabSpace AI**, a project collaboration platform: projects, Kanban tasks,
teams, files, real-time chat, meetings, notifications, search, reports and an AI assistant.

It talks to the separate Laravel API (`Backend/Collabspace-Backend`). The API contract
(`Docs/api/openapi.yaml`) is the source of truth: the frontend never invents endpoints or fields.

---

## Progress

| Phase | Module                                                                    | Status |
| :---: | ------------------------------------------------------------------------- | :----: |
|   0   | Foundation (tooling, design tokens, API client, query client, router)     |  Done  |
|   1   | UI kit + layout (top bar, mobile menu)                                    |  Done  |
|   2   | Auth (sign in / up, Google, forgot / reset password, guards, permissions) |  Done  |
|   3   | Dashboard                                                                 |  Done  |
|   4   | Projects + teams                                                          |  Done  |
|   5   | Tasks + Kanban                                                            |  Done  |
|   6   | Files + profile                                                           |  Done  |
|   7   | Real-time + chat                                                          |  Done  |
|   8   | Notifications + global search                                             |  Done  |
|   9   | Meetings                                                                  |  Done  |
|  10   | Reports + PDF export                                                      |  Done  |
|  11   | AI assistant + admin                                                      |  Done  |
|  12   | Hardening (responsive, a11y, code-splitting, tests)                       |   —    |
|  13   | Deployment                                                                |   —    |

The full plan is in `Docs/Frontend-Plan.md`.

---

## Tech stack

| Purpose        | Tool                                                      |
| -------------- | --------------------------------------------------------- |
| Framework      | React 19 + TypeScript (strict) + Vite                     |
| Styling        | Tailwind CSS v4 (design tokens in `src/styles/index.css`) |
| Routing        | React Router                                              |
| Server state   | TanStack Query                                            |
| Client state   | Zustand (auth user, UI only)                              |
| HTTP           | Axios (one instance, `src/lib/api`)                       |
| Forms          | React Hook Form + Zod                                     |
| Toasts         | Sonner                                                    |
| Real-time      | Laravel Echo + pusher-js (Reverb) — Phase 7               |
| Google sign-in | `@react-oauth/google` — Phase 2                           |
| Kanban         | `@dnd-kit` — Phase 5                                      |
| Charts         | Recharts — Phase 3                                        |
| Lint / format  | Oxlint + Prettier                                         |

---

## Getting started

### Requirements

- Node.js 20.19+ (developed on Node 24)
- The backend running on `http://localhost:8000` (see the backend README).
  The backend's `FRONTEND_URL` / `CORS_ALLOWED_ORIGINS` must be `http://localhost:5173`.

### Installation

```bash
npm install
cp .env.example .env     # then fill in the values
npm run dev              # http://localhost:5173
```

The home page shows an API connection check until the real pages arrive.

### Environment variables

| Variable                                                                            | Purpose                                                                       |
| ----------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| `VITE_API_URL`                                                                      | API base URL including `/api/v1`, e.g. `http://localhost:8000/api/v1`         |
| `VITE_BROADCAST_AUTH_URL`                                                           | Echo private-channel auth, e.g. `http://localhost:8000/api/broadcasting/auth` |
| `VITE_GOOGLE_CLIENT_ID`                                                             | Google OAuth **client ID** (never put the client secret in the frontend)      |
| `VITE_REVERB_APP_KEY`, `VITE_REVERB_HOST`, `VITE_REVERB_PORT`, `VITE_REVERB_SCHEME` | Same values as `REVERB_*` in the backend `.env`                               |

Variables are validated at startup (`src/lib/env.ts`); a missing or malformed one stops the app
with a clear message. Everything prefixed `VITE_` ends up in the browser bundle, so only public
values belong here.

### Scripts

| Script                            | Does                                                             |
| --------------------------------- | ---------------------------------------------------------------- |
| `npm run dev`                     | Dev server on port 5173                                          |
| `npm run build`                   | Type-check, then production build into `dist/`                   |
| `npm run preview`                 | Serve the production build locally                               |
| `npm run typecheck`               | TypeScript only                                                  |
| `npm run lint` / `lint:fix`       | Oxlint                                                           |
| `npm run format` / `format:check` | Prettier (also sorts Tailwind classes)                           |
| `npm run check`                   | typecheck + lint + format check                                  |
| `npm run api:types`               | Regenerate `src/types/openapi.d.ts` from `Docs/api/openapi.yaml` |

---

## Architecture

### Folder structure (feature-based)

```
src/
├── app/
│   ├── layout/          AppLayout, TopBar, MobileNav, PageHeader, navigation items
│   ├── pages/           404, error, placeholders, dev/ pages
│   ├── providers.tsx    TanStack Query, tooltips, toasts
│   └── router.tsx       route tree
├── lib/
│   ├── api/             Axios instance, interceptors, ApiError, token storage, query params
│   ├── env.ts           validated VITE_* variables
│   ├── forms.ts         422 errors → React Hook Form fields
│   ├── notify.ts        toasts
│   ├── query-client.ts  TanStack Query defaults
│   └── utils.ts         cn() and small helpers
├── components/ui/       reusable UI kit (import from `@/components/ui`)
├── features/<feature>/
│   ├── api.ts           endpoint functions
│   ├── hooks.ts         TanStack Query hooks + query keys
│   ├── types.ts         response types
│   ├── schemas.ts       Zod form schemas
│   ├── components/
│   └── pages/
├── styles/index.css     Tailwind + design tokens
└── types/
    ├── api.ts           envelope, pagination, enums, RequestBody<op>
    └── openapi.d.ts     generated — do not edit
```

Rules:

- Pages never call Axios directly: page → hook (`hooks.ts`) → endpoint function (`api.ts`).
- Server data lives only in TanStack Query; Zustand holds client-only state.
- Query keys are defined once per feature (`projectKeys.detail(slug)`), for invalidation and
  real-time cache updates.
- No `any` (lint error).

### Talking to the API

Every response has the same envelope: `{ success, message, data, meta?, errors? }`.
The helpers in `src/lib/api` unwrap it:

```ts
api.get<Project>(`/projects/${slug}`) // → Project
api.list<Project>('/projects', { status, page }) // → { items, pagination, meta }
api.post<Project>('/projects', body) // → { data, message, meta }
```

Query params: booleans are sent as `1` / `0`, arrays as `key[]=`, and empty values are dropped.

| Status                                                           | Handled by  | Behaviour                                                                   |
| ---------------------------------------------------------------- | ----------- | --------------------------------------------------------------------------- |
| `401` on a protected endpoint                                    | interceptor | session cleared, redirect to `/login?redirect=…`                            |
| `401` on a public endpoint (`public: true`, e.g. wrong password) | caller      | shown on the form                                                           |
| `403`                                                            | interceptor | "You don't have permission" toast; no logout                                |
| `404`                                                            | caller      | not-found state                                                             |
| `422`                                                            | caller      | `applyServerErrors(error, setError)` puts `errors.{field}[0]` on the fields |
| `429`                                                            | interceptor | toast with the `Retry-After` seconds                                        |
| `503`, `5xx`, offline                                            | interceptor | toast with the API message and the `X-Request-Id`                           |

Pass `{ silent: true }` in the request config to skip the global toast.
Every failure becomes an `ApiError` (`status`, `message`, `errors`, `requestId`, `retryAfter`).

### Authentication

| Piece             | Where                                          | Does                                                                                                   |
| ----------------- | ---------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Endpoints         | `features/auth/api.ts`                         | login, register, google, forgot / reset password, me, logout                                           |
| Session store     | `features/auth/store.ts` (Zustand)             | `status` (`loading` / `authenticated` / `guest`), `user`, `permissions`                                |
| Session lifecycle | `features/auth/session.ts`                     | `startSession`, `endSession`, `signOut`, `restoreSession`, `safeRedirect`                              |
| Guards            | `app/guards.tsx`                               | `SessionGate` (restores the session before rendering), `RequireAuth`, `GuestOnly`, `RequirePermission` |
| Permissions       | `features/auth/hooks.ts`, `components/Can.tsx` | `usePermission('projects.create')`, `useRole()`, `<Can permission="…" role="…">`                       |

Flow:

- Sign in / sign up / Google store the token (`localStorage`) with its `expires_at`
  (24 h, or 30 days with "Remember Me") and clear the query cache.
- On app start `SessionGate` calls `GET /auth/me`; a 401 / 403 ends the session, a network
  error shows "Try again" and keeps the token.
- Any 401 on a protected endpoint ends the session and opens `/login?redirect=<page>`;
  after signing in the user returns to that page (only same-app paths are accepted).
- "Sign out" revokes the token on the server and opens `/login` (no redirect link).
- `/reset-password?token=…&email=…` is the page the backend emails.
- Google sign-in uses the implicit flow and sends Google's access token to `POST /auth/google`.
  The OAuth client must list the app origin (e.g. `http://localhost:5173`) under
  **Authorized JavaScript origins** in Google Cloud Console.

The UI only hides what a user can't do; the API is the real guard (403).

### Dashboard

`GET /dashboard?project_id=&year=` returns every widget in one request
(`features/dashboard`). The project and year filters are kept in the URL
(`/?project=2&year=2025`). The query refreshes every 10 minutes, which also keeps the
signed file links (valid 30 minutes) fresh.

| Widget                            | Data                                                                                                                          |
| --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Pending / In Progress / Completed | `task_stats.*` — count, share of all tasks, trend vs last month (`null` → "New this month")                                   |
| Completion Rate                   | `task_stats.completion_rate` — value + change in points, gauge                                                                |
| Project overview                  | `project_overview` — tasks created / completed per month (Recharts; hover tooltip, legend, "Show as table")                   |
| Active Projects                   | `active_projects`                                                                                                             |
| Recent Files                      | `recent_files` — download through `download_url`                                                                              |
| Tasks                             | `my_tasks` — my open tasks, due first                                                                                         |
| Teams                             | `teams` + `GET /teams/{team}/workload` for the selected team                                                                  |
| Upcoming meetings                 | `upcoming_meetings`                                                                                                           |
| Ask AI                            | `POST /ai/ask` (hidden behind a notice when `GET /ai/status` says AI is off); answers rendered as Markdown with HTML disabled |

Chart colors are `--color-chart-1` (blue) and `--color-chart-2` (orange), a pair checked
for color-blind separation and contrast.

### Projects

| Route                             | Page                                                                           | Endpoints                                                                                                                |
| --------------------------------- | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------ |
| `/projects`                       | List with search, status / priority filters, sort, pagination (all in the URL) | `GET /projects`                                                                                                          |
| (modal)                           | New / Edit Project — create also takes teams, guests and files (multipart)     | `POST /projects`, `PATCH /projects/{slug}`                                                                               |
| `/projects/:slug`                 | Overview: description, monthly chart, details, progress, members, AI insights  | `GET /projects/{slug}`, `GET /dashboard?project_id=`, `GET /projects/{slug}/members`, `GET /projects/{slug}/ai-insights` |
| `/projects/:slug/teams`           | One card per team with each member's tasks; assign / remove teams              | `GET/POST /projects/{slug}/teams`, `DELETE /projects/{slug}/teams/{team}`, `GET /teams/{team}/workload`                  |
| `/projects/:slug/members`         | Everyone in the project + guests (add / remove)                                | `GET /projects/{slug}/members`, `GET/POST/DELETE /projects/{slug}/guests`                                                |
| `/projects/:slug/tasks`, `/files` | Placeholders until phases 5 and 6                                              | —                                                                                                                        |

- Actions follow the project's `can` flags (`update`, `delete`, `manage_members`) and the
  `projects.create` permission; the API still answers 403 for anything else.
- AI insights load only when asked ("Generate insights"): each one is an AI call (the backend
  caches it 60 minutes).
- A 422 without field errors (e.g. "This team still has tasks in the project") is shown as a toast.

### Tasks & Kanban

| Route                            | Page                                                                           | Endpoints                                                                                       |
| -------------------------------- | ------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------- |
| `/tasks?project=&scope=&search=` | Board for one project, or every project at once                                | `GET /projects/{slug}/board`, `GET /tasks`                                                      |
| `/projects/:slug/tasks`          | The same board inside the project                                              | `GET /projects/{slug}/board`                                                                    |
| (modal)                          | Create / Edit Task (team, status, priority, dates, assignees, reviewer, files) | `POST /projects/{slug}/tasks`, `PATCH /tasks/{id}`                                              |
| (modal)                          | Task details: progress slider, "Move to", edit, delete                         | `GET /tasks/{id}`, `PATCH /tasks/{id}/progress`, `PATCH /tasks/{id}/move`, `DELETE /tasks/{id}` |

Scope filter: `mine` (My Tasks), `team-<id>` (a team of the selected project), `all`.

Drag & drop (`features/tasks/components/KanbanBoard.tsx`, dnd-kit):

- Mouse / touch: a drag starts after 6px, so clicks stay clicks. Keyboard: Tab to a card,
  Space to pick it up, ← / → to change column, ↑ / ↓ to reorder, Space to drop, Esc to cancel.
  Screen readers hear each step.
- `position` sent to the API is the index in the **whole** column of the project (the board may
  be filtered), so it is taken from the card dropped on; a drop on a column puts it at the end.
- The move is optimistic (the card moves at once) and rolls back if the API refuses.
- Cards the user can't move (`can.move`) don't drag; dropping into / out of Completed without
  `can.complete` is refused with a message, before any request.
- The "All Projects" board only moves cards between columns (positions are per project).

### Files

- Lists: project files (its own + its tasks'), task files (inside the task details), my files.
- Upload: `multipart/form-data` with `files[]` — up to 10 files, 20 MB each, allowed extensions
  only (checked before sending, and again by the API).
- Download / preview only through the signed `download_url` / `preview_url` from the API
  (valid 30 minutes). File lists refresh every 20 minutes and when the tab regains focus, so a
  link on screen is never expired. Images and PDFs open inline; everything else downloads.
- Delete: shown when the API says `can.delete` (the uploader, or a manager).

### Profile

| Route        | Tabs                             | Endpoints                                                                                                                                        |
| ------------ | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `/profile`   | Overview, Tasks, Files, Settings | `GET/PUT /profile`, `POST/DELETE /profile/avatar`, `PUT /profile/password`, `GET /profile/files`, `GET /tasks?mine=1`, `GET /reports/users/{me}` |
| `/users/:id` | Overview, Tasks (read-only)      | `GET /users/{id}`, `GET /tasks?assignee_id=`, `GET /reports/users/{id}` (hidden on 403)                                                          |

Saving the profile or the photo updates the signed-in user at once (top bar). Changing the
password signs out other devices; Google-only accounts set a password without the current one.

### Real-time (Laravel Reverb)

`lib/echo.ts` opens one WebSocket after sign-in and closes it on sign-out; private and presence
channels are authorized by `POST /api/broadcasting/auth` with the user's Bearer token. Every API
request carries `X-Socket-ID`, so the API's `toOthers()` never sends a user's own change back.

`app/RealtimeBridge.tsx` (mounted once in the layout) listens to:

| Channel                                        | Events                                                                        | Effect                                             |
| ---------------------------------------------- | ----------------------------------------------------------------------------- | -------------------------------------------------- |
| `presence online`                              | here / joining / leaving                                                      | online dots (`useIsOnline(id)`)                    |
| `private conversation.{id}` (each of my chats) | `.message.sent`, `.message.updated`, `.message.deleted`, `.conversation.read` | timeline, threads, chat list, unread badge, "Seen" |
| `private App.Models.User.{id}`                 | `.message.sent`                                                               | reloads the list when a new direct chat appears    |

Events update the TanStack Query cache directly (`features/chat/cache.ts`); nothing is refetched.
Broadcasts go through the backend queue, so `php artisan queue:work` must be running.

### Chat

| Route        | Page                                                                                   | Endpoints                                                                                                                                                        |
| ------------ | -------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/chats`     | Inbox (direct) and Project Chats (channels grouped by project), filter, New chat       | `GET /conversations`, `POST /conversations/direct`                                                                                                               |
| `/chats/:id` | Timeline (cursor pages, "Load older"), composer, threads, edit / delete, read receipts | `GET /conversations/{id}`, `GET/POST /conversations/{id}/messages`, `PATCH/DELETE /messages/{id}`, `GET /messages/{id}/replies`, `POST /conversations/{id}/read` |
| top bar      | Unread count on "Chats"                                                                | `GET /conversations/unread-count`                                                                                                                                |

- Sending is optimistic ("Sending…", then the real message; "Not sent · Retry · Discard" on error).
- Composer: Enter sends, Shift+Enter new line, 📎 files (same limits as uploads), `@` opens a list
  of people to mention (`mention_ids` = the people whose `@Name` is still in the text).
- The timeline opens at the newest message and only follows new ones when the reader is at the
  bottom; "Load older" keeps the reading position.
- Messages that arrive live have no `can`; the author may edit / delete their own.

### Notifications

| Route            | Page                                                                   | Endpoints                                                                                |
| ---------------- | ---------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| top bar (bell)   | Unread badge, latest 8 in a popover, "Mark all as read"                | `GET /notifications/unread-count`, `GET /notifications`, `PATCH /notifications/read-all` |
| `/notifications` | All / Unread (`?filter=unread`), by kind (`?kind=`), mark read, delete | `GET /notifications`, `PATCH /notifications/{id}/read`, `DELETE /notifications/{id}`     |

- New notifications arrive on `private App.Models.User.{id}` (`.notification()`): they go on top of
  the cached lists, the badge goes up, and a toast offers "Open".
- Opening a notification marks it read and goes to its target (project, task details via
  `?task=`, meeting, chat). Team notifications have no page, so they are not links.
- Read / read-all / delete are optimistic and roll back on error; read items leave "Unread" lists.

### Search

| Route              | Page                                                                      | Endpoints                                                              |
| ------------------ | ------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| top bar            | Combobox: recent searches, then suggestions per section while typing      | `GET /search?limit=3&save=0`, `GET /search/history`                    |
| `/search?q=&type=` | Results grouped by section (up to 20 each), section filter, recent search | `GET /search`, `DELETE /search/history/{id}`, `DELETE /search/history` |

- Search starts at 2 characters (debounced). Suggestions are not saved; Enter or the results page saves
  the query to "Recent Searches".
- Keyboard: ↑ / ↓ to move, Enter to open, Esc to close. On small screens the top bar shows a link to
  `/search` instead of the box.
- The open task in `/tasks` and `/projects/:slug/tasks` is in the URL (`?task=`), so search results
  and notifications can open it directly.

### Meetings

| Route                    | Page                                                                                                                       | Endpoints                                                                                                                                                              |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/meetings?week=&mine=1` | Week calendar (Mon–Sun, time grid; a list per day on phones), previous / next week                                         | `GET /meetings?from=&to=&mine=`                                                                                                                                        |
| (modal)                  | New / Edit Meeting: subject, project, date, time, duration, link, guests, note, cover                                      | `POST /meetings`, `PUT /meetings/{id}`, `PATCH /meetings/{id}/reschedule`                                                                                              |
| `/meetings/:id`          | Cover (click = Join), Accept / Decline, Cancel, Delete, cover image, AI summary, notes, comments, participants, transcript | `GET /meetings/{id}`, `POST …/join`, `PATCH …/attendance`, `PATCH …/cancel`, `POST/DELETE …/cover`, `…/participants`, `…/notes`, `…/transcripts`, `GET/POST …/summary` |

- Dates and times are the API's (`APP_TIMEZONE`): the calendar places meetings by `date` /
  `start_time` / `end_time`, the same values the form sends.
- Join opens 15 minutes before the start until the end (same rule as the API), and appears
  without a reload. The new tab is opened on the click (pop-up blockers allow it) and gets the
  link after `POST /join` succeeds; if a browser still blocks it, a toast offers "Open meeting".
- Buttons follow the meeting's `can` (`update`, `manage_participants`, `manage_content`, `join`,
  `add_note`); "Add Meeting" needs `meetings.manage`.
- Transcript: the organizer pastes lines like `00:01 Name: text`; names of participants are linked
  to their accounts. Search and language filter come from `GET …/transcripts`.
- "Generate summary" calls the AI (`throttle:ai`); it needs a transcript, notes or a description.

### Reports

| Who                       | Page `/reports?project=&period=`                                                                                                               | Endpoints                                                                        |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| Admins / project managers | Rate cards (vs the previous period), Completion time vs deadline, Projects progress, Worker activity, Projects / Tasks / Teams details, export | `GET /reports/overview`, `/reports/projects`, `/reports/tasks`, `/reports/teams` |
| Everyone else             | "My report": completion, on-time, meetings, productivity score, tasks completed per month, export of their own report                          | `GET /reports/users/{me}`                                                        |
| Both                      | "Submit a detailed report" (type, note, dates, person) → PDF; recent reports with download / delete                                            | `POST /reports/exports`, `GET /reports/exports`, `DELETE /reports/exports/{id}`  |

- Filters: project (admins: all, managers: their own) and period (3 / 6 / 12 months, this year),
  kept in the URL; the export form starts with the same dates.
- Every chart has "Show as table" with the exact numbers.
- PDFs download through the signed `download_url` (no token, valid 30 minutes); the list
  refreshes its links every 20 minutes.

### AI assistant

| Route     | Page                                                                                         | Endpoints                                                                   |
| --------- | -------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| `/ai`     | "Hi There 👋", suggestions, composer; the first question creates the chat and opens it       | `GET /ai/status`, `POST /ai/conversations`                                  |
| `/ai/:id` | The chat: my questions, answers in Markdown (no raw HTML) with Copy; saved chats on the side | `GET/DELETE /ai/conversations/{id}`, `POST /ai/conversations/{id}/messages` |

- Enter sends, Shift+Enter is a new line. The question shows at once with "•••" while the answer
  is written; on error it is taken out and the text goes back into the composer.
- When an admin turns AI off, the page says so instead of the chat.

### Admin

| Route                 | Permission          | Page                                                                                        | Endpoints                                                                         |
| --------------------- | ------------------- | ------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `/admin/users`        | `users.manage`      | Search, role / status filters, new / edit user, change role, activate / deactivate, delete  | `/admin/users*`, `PATCH /admin/users/{id}/role`, `PATCH /admin/users/{id}/status` |
| `/admin/teams`        | `teams.manage`      | New / edit / delete team (name, description, color), members: add, position, leader, remove | `/teams*`, `/teams/{team}/members*`                                               |
| `/admin/activity-log` | `activity-log.view` | Who did what, filters (search, type, event, dates), "Show changes" (before / after)         | `GET /admin/activity-log`                                                         |
| `/admin/ai-settings`  | `ai.configure`      | AI on / off, provider, model, the data the AI may read                                      | `GET/PUT /admin/ai-settings`                                                      |

- An admin can't change their own role or status or delete themselves (the API refuses it too).
- The activity type filter uses `log` (projects, tasks, teams, meetings, users).
- AI settings send only the fields that changed.

### UI kit

Everything is exported from `@/components/ui`:

| Group    | Components                                                                                                                                                                                                                                               |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Forms    | `Button` (primary / secondary / ghost / danger / dashed / link, `pill`, `loading`, `asChild`), `Field` (label + error + hint, wires the ARIA attributes), `Input` (`leadingIcon`, `trailing`), `Textarea`, `Select` (native, `pill` variant), `Checkbox` |
| Display  | `Card`, `CardHeader`, `Badge` (tones incl. priorities), `Avatar` (initials fallback, online dot), `AvatarGroup` (+N), `Progress`, `Gauge`, `Table` parts                                                                                                 |
| Overlays | `Modal`, `Drawer`, `DropdownMenu`, `Tabs` (in-page) / `TabLinks` (route tabs), `Tooltip`                                                                                                                                                                 |
| States   | `Skeleton`, `Spinner`, `PageLoader`, `EmptyState`, `ErrorState` (wording for 403 / 404 / offline + request id)                                                                                                                                           |

Dialogs move focus to their first field, trap it, close on Esc and give focus back to the
button that opened them. Menus and tabs work with the arrow keys.

Developer pages (dev builds only, not in production bundles):

- `/dev/ui` — every component, for visual review and keyboard testing (sign in first)
- `/dev/status` — API connection check

### Types

`openapi.yaml` (generated by Scribe) describes request bodies and enums, but not responses.
So request bodies come from the generated file (`RequestBody<'authLogin'>`), and response types
in each feature's `types.ts` are written from the backend API Resources.
