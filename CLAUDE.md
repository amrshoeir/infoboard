# InfoBoard — Information Display System

Digital-signage web app for universities/public institutions: content creators upload
announcements (images, galleries, videos…) that loop on a **vertical 9:16 screen**, with
an admin panel for users and roles. Originally a BSc thesis (Univ. of Pécs, MIK, 2023),
now being completed and extended. Personal/machine-specific notes live in the git-ignored
`CLAUDE.local.md`.

## Requirements

Original assignment — this is the real target:
1. Single-page app that displays content on a **vertical** screen (9:16) using predefined layouts.
2. Layouts: **image**, **image gallery**, **image with text overlay**, **YouTube video**,
   **HTML/CSS dynamic page**. Text formatted with **Markdown**.
3. Admin interface + authentication + authorisation.
4. Roles: **admin** (manage users, grant/revoke privileges) and **content administrator**
   (manage content). Thesis added an `inactive` role as a soft-delete.
5. Per content: display **time window** (start/end) and duration, plus **one or two URLs**
   shown on the display as **QR codes**.

Thesis additions: duration bar on the player, per-image durations in galleries, fullscreen
button, uploaded videos (not only YouTube), editable layout default duration/description.

### Status vs. requirements

| Requirement | Status |
|---|---|
| 9:16 player that loops content by duration | Done (`MainScreen.svelte`), schedule filter is client-side |
| Image / Gallery / Video(upload+YouTube) layouts | Done, rough |
| Image-with-text layout | Missing (empty `assets/layouts/Image-with-text/layout.json`) |
| HTML/CSS dynamic layout | Missing (empty `assets/layouts/HTML-CSS-dynamic/layout.json`) |
| Markdown text formatting | Missing |
| URLs → QR codes on screen | Missing |
| Login, roles, user CRUD | Present but **insecure** (see Known issues) |
| Content CRUD + scheduling | Create/delete work; edit page is a stub |
| Layout editing | `EditLayout.svelte` empty; edit action exists server-side |

## Stack

- **SvelteKit 1** (Svelte 3, Vite 4, TypeScript), `@sveltejs/adapter-node`
- **MySQL** via `mysql2/promise` — single shared connection, **hand-rolled mini ORM**
- `bcrypt` for password hashing, `jsonwebtoken` installed but **unused**
- `zod` installed, schemas defined in `src/lib/utils.ts` but **not wired up**
- Pico CSS for styling, `svelte-fullscreen` for the player

## Running locally

Prereqs: Node (v22 works locally), npm 11, **Podman** (not Docker). MySQL runs in a
container; the app itself runs on the host with Node.

Make sure the Podman machine is running (`podman machine start`), then from the repo:

```powershell
copy .env.example .env        # then set DB_PASSWORD and ADMIN_PASS
$pw = (Select-String '^DB_PASSWORD=(.*)' .env).Matches.Groups[1].Value
podman run -d --name infoboard-mysql -e MYSQL_ROOT_PASSWORD=$pw -p 3307:3306 -v infoboard-mysql-data:/var/lib/mysql docker.io/library/mysql:8.4
npm install
npm run dev                    # http://localhost:5173
```

Host port is **3307** so it doesn't clash with a locally installed MySQL on 3306.

Day to day: `podman start infoboard-mysql` / `podman stop infoboard-mysql`.
Reset the DB completely: `podman rm -f infoboard-mysql; podman volume rm infoboard-mysql-data`.
Shell into MySQL: `podman exec -it infoboard-mysql mysql -uroot -p infoboard`.

npm 11 blocks install scripts by default; `bcrypt`, `esbuild` and `@sveltejs/kit` are
approved in `package.json` → `allowScripts`. New native deps need `npm install-scripts approve <pkg>`.

All env vars are documented in `.env.example`.

On server start, `hooks.server.ts` connects, runs `CREATE DATABASE IF NOT EXISTS`, and if
the `user` table is missing runs `tables.sql`, inserts the **admin from `.env` with id
1000**, then runs `data.sql`. If tables exist it re-hashes and overwrites the admin from
`.env` on every start. Log in at `/manage` with `ADMIN_EMAIL` / `ADMIN_PASS`.

Other scripts: `npm run check` (svelte-check/TS), `npm run lint`, `npm run format`,
`npm run build` then `node -r dotenv/config build`. There are **no tests**.

### Seed data

`src/database/data.sql` runs once on a fresh DB, after `tables.sql` and the `.env` admin:
- 6 fake users (`@example.com`): 1 admin (`jdoe`), 3 content creators (`bsmith`,
  `cnguyen`, `dkovacs`), 2 inactive. All share the dev password written at the top of
  `data.sql` (stored as a bcrypt hash).
- 3 layouts (Image, Video, Gallery); `layout_data` mirrors each `layout.json`.
- 4 content rows pointing at the sample media committed under
  `src/lib/assets/layouts/*/src/`: 3 active (image, gallery, video) and 1 **expired on
  purpose**. It shows in the panel but must not play.
- Foreign keys use subqueries (`SELECT id FROM user WHERE username=…`) instead of hard-coded ids.
- `dbInitialize.ts` splits the file on `;`, so never put a semicolon inside a comment or string.
- Deleting seeded content in the UI deletes its media folder; restore it with `git checkout -- src/lib/assets`.

To re-seed: `podman exec -it infoboard-mysql mysql -uroot -p -e "DROP DATABASE infoboard"`,
restart `npm run dev`, then load any page twice. The first request hits the startup race.

## Git workflow

- `master` is always runnable. Never commit to it directly.
- One branch per roadmap item, named `phase-<n>/<topic>` (e.g. `phase-1/sessions`).
  Branch from an up-to-date `master`.
- Small commits, one change each, in Conventional Commits style:
  `type(scope): summary`, one line, lowercase. Types: `feat`, `fix`, `refactor`, `chore`,
  `docs`, `test`. Scopes: `db`, `auth`, `player`, `content`, `user`, `ui`, `deps`.
- Before pushing: the app boots, and `npm run check` doesn't report **more** errors than
  before. Baseline is 154 errors / 7 warnings (pre-existing). Once it reaches 0, it must stay 0.
- Merge through a GitHub pull request (review your own diff there), then delete the branch.
- Unpushed history may be rewritten (amend, reset). Pushed history is never force-pushed.
- Line endings are LF everywhere, enforced by `.gitattributes`.
  `*.bat`/`*.cmd`/`*.ps1` stay CRLF.

## Architecture

```
src/
  hooks.server.ts            validates the session cookie → event.locals.user, route guard, DB bootstrap
  database/
    db.ts                    one mysql2 connection (top-level await)
    tables.sql, data.sql     schema + seed
    orm/dbInitialize.ts      create DB/tables, seed, upsert admin
    orm/Operations.ts        generic getAll/getOne/create/update/delete + auth helpers
    Entities/{User,Layout,Content}.ts   classes with add/edit/delete SQL
  lib/
    assets/layouts/<Name>/layout.json   layout metadata; uploads are written to <Name>/src/<content name>/
    components/players/MainScreen.svelte   the actual player (Slideshow/SimplerSlideshow are older drafts)
    components/layouts/{Image,Gallery,Video}.svelte   one component per layout, receive `element`
    components/forms/…       add/edit forms; NewContentForm switches fragment by layout
    server/session.ts        create/validate/delete sessions (SHA-256 of a random token in `session`)
    utils.ts                 unused zod schemas
  routes/
    +page.*                  "/" — the public display (player)
    manage/+page.*           login (form action `login`)
    logout/+server.ts        POST: deletes the session row + cookie
    manage/user/…            admin user CRUD (form actions add/edit/delete)
    manage/content/…         content+layout CRUD (actions addContent/editContent/deleteContent/editLayout/addLayout/deleteLayout)
```

Data model (`tables.sql`): `User(id, username, password, name, email, role SET)`,
`Session(id = sha256(token), user_id, expires_at)`,
`Layout(id, name, duration, layout_data JSON, user_id)`,
`Content(id, name, duration, start_time, end_time, content_data JSON, user_id, layout_id)`.
`content_data` holds `{title, layout, youtube, path, file_names[], durationArray?}`; the
player dispatches on `content_data.layout` → component name.

Aliases (`svelte.config.js`): `$database` → `src/database`, `$Layouts` → `src/lib/assets/layouts`.

## Known issues (fix these as learning milestones, not all at once)

Security
- The User Panel `load` returns every user row **including password hashes** to the browser.
- The edit-user action stores a newly typed password **unhashed**.
- Expired `session` rows are never cleaned up (they're ignored, but pile up).
- Authorisation is per-page `load` only; **form actions don't check the role** (a
  content creator can POST to `/manage/user?/add`).
- SQL built with string interpolation of table/column names (`getAll(table)`, `get(key)`,
  `CREATE DATABASE ${database}`). Values use `client.format`, which is fine.
- Uploads: no size/MIME validation; filename extension taken from client MIME;
  content name used as a folder name (path traversal partially guarded).
- `fs.rmSync(content.content_data.path)` deletes whatever path is stored in the DB.

Correctness / design
- Uploaded files are written into `src/lib/assets/…` — works only in dev; breaks after
  `npm run build`. Should go to a configured upload dir served statically (or object storage).
- `fs.mkdir`/`fs.writeFile` used with callbacks inside async code → races; use `fs/promises`.
- Table names must be **lowercase** everywhere: the container's MySQL is case-sensitive
  (`lower_case_table_names=0`); the original Windows MySQL hid this.
- DB bootstrap in `hooks.server.ts` isn't awaited before requests are served, so the very
  first request after a fresh DB logs `Table ... doesn't exist` (harmless, but a race).
- Single `mysql.createConnection` for the whole app; use a pool.
- Dev only: after Vite re-optimizes deps, the first page load can throw
  `Cannot read properties of undefined (reading '$$')` from `svelte-fullscreen` (two Svelte
  runtime copies). A reload fixes it. A likely fix is `optimizeDeps.include` in `vite.config.ts`.
- Schedule filtering (`start_time < now < end_time`) runs in the browser on page load;
  the display never refreshes, so new content needs a manual reload. Filter in SQL and
  poll/push updates.
- `redirect(300, …)` used in places (should be 303); many actions swallow errors with
  `console.log` and return nothing to the UI.
- Types imported from `../../.svelte-kit/types/...` paths instead of `./$types`.
- `svelte/internal`'s `to_number` used as a utility (private API).
- Dead code: `Slideshow.svelte`, `SimplerSlideshow.svelte`, `settingCookie`, `generateJWT` (and `jsonwebtoken`).

## Roadmap (learning-ordered)

Phase 0 — Get it running
- [x] MySQL in Podman, `.env.example`, app boots, admin logs in (fixed table-name case + un-awaited init queries)
- [x] Seed fake users with real bcrypt hashes and a few Content rows using the bundled sample media
- [x] Git hygiene: `.gitattributes`, workflow documented, first PR merged, stale `dev`/`ui-change` branches deleted

Phase 1 — Fundamentals (fix what exists)
- [x] Proper auth: server-side sessions table, `httpOnly` cookie, `event.locals.user` in `hooks.server.ts`
- [ ] Role guards on every load **and** action
- [ ] Validate all form input with zod; return `fail()` errors and show them in forms
- [ ] Connection pool, `fs/promises`, awaited migrations
- [ ] Move uploads out of `src/`, validate size/type
- [ ] Finish content edit + layout edit pages
- [ ] Get `npm run check` to 0 errors (154 at baseline)

Phase 2 — Complete the original spec
- [ ] Image-with-text layout + Markdown rendering (sanitised)
- [ ] URL fields (1–2) on content → QR codes on the display
- [ ] HTML/CSS dynamic layout (sandboxed iframe)
- [ ] Server-side schedule filtering; display auto-refreshes (polling → SSE/WebSocket)

Phase 3 — Intermediate
- [ ] Tests: Vitest for server logic, Playwright for login/content flows
- [ ] Replace hand-rolled ORM with a query builder/ORM (Drizzle or Kysely) + migrations
- [ ] Upgrade to SvelteKit 2 / Svelte 5 (runes)
- [ ] Containerise the app too (`podman compose` / Containerfile), CI (lint, check, test) on GitHub Actions

Phase 4 — Advanced
- [ ] Multiple screens/playlists (assign content to specific displays), screen heartbeat
- [ ] Offline-capable player (service worker caching media)
- [ ] Object storage for media, image resizing
- [ ] Audit log, password reset, deployment to a VPS/PaaS with HTTPS
