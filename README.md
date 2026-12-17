# Smart Wall Paint Visualizer

Upload a room photo, select wall areas, apply virtual paint with patterns and finishes, compare before/after and download the result as a PNG.

**Current state: all phases complete.** JWT auth, colour and pattern catalogue, settings, image upload, project editor with brush and polygon wall selection, multiply/overlay paint blending, opacity and finish controls, pattern overlay, before/after slider, PNG export, favourites, feedback, analytics dashboard and a full admin panel.

---

## 1. Architecture overview

```
React (Vite) SPA  ──axios──>  Express REST API  ──mongoose──>  MongoDB Atlas
   port 5173                  /api/v1, port 4000               database: smart_wall_paint
                                   │
                                   ├── server/uploads/<userId>/<uuid>.png   (served at /uploads)
                                   └── server/public/patterns/*.svg         (served at /static)
```

The Vite dev server proxies `/api`, `/uploads` and `/static` to the API, so the browser sees one origin in development.

Auth model:

- `POST /auth/login` returns a short-lived **access token** (15 min, JSON body). The client sends it as `Authorization: Bearer …` and keeps it in memory.
- The **refresh token** (7 days) is stored in an `httpOnly`, `SameSite` cookie named `swp_refresh`. JavaScript cannot read it, so XSS cannot steal it.
- Refresh tokens are rotated on every `POST /auth/refresh`; the previous row is deleted, so a reused token is rejected.
- Only a SHA-256 hash of each refresh token is stored, with a MongoDB TTL index that deletes expired rows.
- Roles: `user` (default) and `admin`. `requireRole('admin')` protects admin routes.

How paint is rendered (all in the browser):

- The room photo and the painted walls sit in the same Konva layer, so `multiply` and `overlay` blend with the photo's light and shadow.
- Each wall is drawn as: pattern tile (if any) → paint colour with the chosen blend mode and opacity → finish highlight (satin, gloss, metallic).
- Every wall keeps its own colour, pattern, blend, opacity and finish. Use the **Select** tool to click a wall; the paint panel then changes only that wall. A newly drawn wall is selected automatically. The panel with no selection sets the paint for new walls. Old walls without their own paint use the project paint settings.
- The before/after divider clips the paint layer: the left side shows only the original photo.
- PNG export redraws the same walls on a 2D canvas at the photo's full pixel size.
- Wall points are stored normalised (0..1), so the same project renders correctly on any screen or export size.

## 2. Folder structure

```
wall_paint/
├── README.md
├── .gitignore
├── client/                     React 19 + Vite + TypeScript + Tailwind v4 + Konva 10
│   ├── vite.config.ts          dev proxy to the API on port 4000
│   └── src/
│       ├── pages/              Home, Catalogue, NewProject, Projects, Editor, Favourites,
│       │                       Profile, Feedback, Login, Register, AdminPage
│       │   └── admin/          AdminOverview, AdminCatalogue (colours/patterns), AdminManage
│       │                       (settings/users/feedback)
│       ├── editor/
│       │   ├── WallCanvas.tsx  photo, blended paint, pattern, finish, before/after slider
│       │   ├── finish.ts       finish highlight presets and pattern scale
│       │   ├── paint.ts        per-wall paint lookup and click hit test
│       │   └── exportPng.ts    full resolution PNG export
│       ├── components/         AppShell, RequireAuth, RequireAdmin
│       └── lib/                axios client with silent refresh, auth context, settings hook
└── server/
    ├── package.json
    ├── tsconfig.json            strict TypeScript
    ├── .env.example             template (copy to .env)
    ├── scripts/
    │   └── smoke-test.mjs       120 end-to-end API checks against a running server
    └── src/
        ├── index.ts             bootstrap, listen, graceful shutdown
        ├── app.ts               helmet, CORS, static files, routes, optional client serving
        ├── config/
        │   ├── env.ts           Zod-validated environment
        │   └── db.ts            Atlas connection + retry + SRV DNS fallback
        ├── models/
        │   ├── User.ts          account, role, favourite ids
        │   ├── RefreshToken.ts  hashed refresh token rows with TTL
        │   ├── Color.ts         paint colour
        │   ├── Pattern.ts       wall pattern tile
        │   ├── Setting.ts       key/value app settings
        │   ├── Project.ts       photo, wall selections, paint settings
        │   ├── Feedback.ts      user feedback with status
        │   └── AnalyticsEvent.ts  usage events for the dashboard
        ├── middleware/          authenticate, optionalAuthenticate, requireRole,
        │                        validate, rateLimiters, errorHandler
        ├── modules/
        │   ├── auth/            schema, service, controller, routes
        │   ├── users/           profile read/update, admin user list
        │   ├── colors/          public list/detail, admin CRUD
        │   ├── patterns/        public list/detail, admin CRUD
        │   ├── settings/        public read, admin update
        │   ├── uploads/         Multer parse, byte checks, per user storage
        │   ├── projects/        own projects: create, list, read, update, delete
        │   ├── favourites/      favourite colours and patterns per user
        │   ├── feedback/        send, own list, admin inbox and status
        │   └── analytics/       event recording and admin summary
        ├── routes/index.ts      mounts /health, /auth, /users, /colors, /patterns,
        │                        /settings, /uploads, /projects, /favourites, /feedback, /analytics
        ├── types/express.d.ts   Request.user typing
        ├── utils/               ApiError, asyncHandler, tokens, cookies, strings, pagination, imageMeta
        ├── seed/                admin, catalogue, combined seed
        ├── public/patterns/     12 seamless SVG tiles
        └── uploads/             room photos, one folder per user (git ignored)
```

## 3. Setup

Requirements: Node.js 20+, a MongoDB Atlas cluster.

```bash
cd server
cp .env.example .env        # then fill MONGODB_URI and the two secrets
npm install
npm run seed:all            # creates the admin account and the colour/pattern catalogue
npm run dev                 # API on http://127.0.0.1:4000/api/v1
```

```bash
cd client
npm install
npm run dev                 # app on http://127.0.0.1:5173
```

Keep both servers running. The app needs the API for login, colour list, uploads and projects.

Admin account from the seed: `admin@wallpaint.local` / `AdminPass123` (change it, and never use this password in production).

Useful scripts (`cd server`):

| Command | What it does |
| --- | --- |
| `npm run dev` | start with hot reload (tsx) |
| `npm run build` | compile strict TypeScript to `dist/` |
| `npm start` | run the compiled server |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run seed:admin` | create or reset an admin account |
| `npm run seed:catalog` | upsert 48 colours and 12 patterns |
| `npm run seed:all` | admin + catalogue in one run |
| `npm run smoke` | run the API smoke test against `API_BASE` (default `http://127.0.0.1:4000/api/v1`) |

Client scripts (`cd client`): `npm run dev` (5173), `npm run build`, `npm run preview`, `npm run lint`.

Environment variables (see `server/.env.example`):

| Name | Notes |
| --- | --- |
| `NODE_ENV` | `development` or `production` |
| `PORT` | API port, default 4000 |
| `MONGODB_URI` | Atlas connection string, database name included |
| `ACCESS_TOKEN_SECRET` | ≥ 32 chars |
| `REFRESH_TOKEN_SECRET` | ≥ 32 chars |
| `ACCESS_TOKEN_TTL` | default `15m` |
| `REFRESH_TOKEN_TTL_DAYS` | default `7` |
| `BCRYPT_ROUNDS` | 10–15, default 12 |
| `CORS_ORIGINS` | comma separated frontend origins |
| `COOKIE_DOMAIN` | optional, production only |
| `DNS_FALLBACK_SERVERS` | used only when the local resolver refuses SRV |
| `UPLOAD_DIR` | folder for room photos, default `uploads` (git ignored) |
| `CLIENT_DIST` | optional path to the built client; when set, the API also serves the SPA |

Notes:

- In development the `.env` file wins over inherited shell variables. In production, platform variables win.
- If the machine's DNS refuses `mongodb+srv` SRV lookups, the server retries once with `DNS_FALLBACK_SERVERS`.
- Never commit `server/.env`. It is ignored by git.

## 4. API

Base URL: `/api/v1`. All responses are JSON.

Success: `{ "success": true, "data": { … } }`
Error: `{ "success": false, "error": { "code": "…", "message": "…", "details": [ … ] } }`

### Health

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/health` | no | status, database state, uptime |

### Auth

| Method | Path | Auth | Body |
| --- | --- | --- | --- |
| POST | `/auth/register` | no, rate limited | `{ name, email, password }` |
| POST | `/auth/login` | no, rate limited | `{ email, password }` |
| POST | `/auth/refresh` | refresh cookie | – |
| POST | `/auth/logout` | refresh cookie | – |
| GET | `/auth/me` | bearer | – |

- Password rules: 8–72 characters, at least one letter and one digit.
- `register` returns 201 with `{ user, accessToken, tokenType }` and sets the refresh cookie. Registration returns 403 when the admin turned off `allowRegistration` in settings.
- Duplicate email returns 409 `CONFLICT`.
- Wrong credentials return 401 with one generic message (no account enumeration).

### Users

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/users/me` | user | own profile |
| PATCH | `/users/me` | user | `{ name? , currentPassword?, newPassword? }` |
| GET | `/users?page=1&limit=20&role=&search=` | admin | paginated user list |

A password change deletes every other refresh token for that user.

### Colours

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/colors?page=1&limit=20&category=&finish=&search=&sort=&includeInactive=` | no | paginated catalogue, active colours only |
| GET | `/colors/:id` | no | one colour |
| POST | `/colors` | admin | create |
| PATCH | `/colors/:id` | admin | update any field |
| DELETE | `/colors/:id` | admin | delete, and remove it from user favourites |

Body: `{ name, hex, category, finish, code?, description?, isActive?, sortOrder? }`

- `hex` must be `#RRGGBB` and is stored uppercase.
- `category`: `neutral` · `warm` · `cool`. `finish`: `matte` · `satin` · `gloss` · `metallic`.
- `sort`: `name` · `newest` · `sortOrder` (default).
- Colour names are unique; a repeat returns 409.
- Inactive colours are hidden from the public. An admin token plus `includeInactive=true` shows them.

### Patterns

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/patterns?page=1&limit=20&category=&search=&sort=&includeInactive=` | no | paginated catalogue |
| GET | `/patterns/:id` | no | one pattern |
| POST | `/patterns` | admin | create |
| PATCH | `/patterns/:id` | admin | update any field |
| DELETE | `/patterns/:id` | admin | delete, and remove it from user favourites |

Body: `{ name, slug?, category, description?, imageUrl, thumbnailUrl?, isActive?, sortOrder? }`

- `slug` is made from the name when it is not sent, and stays the same on a rename.
- `category`: `textile` · `geometric` · `floral` · `stone` · `wood` · `brick` · `abstract`.
- `imageUrl` must start with `http://`, `https://` or `/`.
- Tiles live in `server/public/patterns/` and are served at `/static/patterns/<slug>.svg`.

### Settings

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/settings` | no | every setting value, defaults included |
| PATCH | `/settings` | admin | update one or more keys |

Keys: `siteName`, `maxUploadSizeMb` (1–5), `defaultFinish`, `defaultPatternOpacity` (0–1), `allowRegistration`, `enableAnalytics`. An unknown key returns 400.

How the settings are used: `siteName` appears in the header, footer and home page; `maxUploadSizeMb` sets the upload check in the client form (the API always refuses files over 5 MB); `defaultFinish` and `defaultPatternOpacity` apply to new rooms; `allowRegistration` closes sign ups; `enableAnalytics` stops new analytics events from being stored.

### Uploads

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| POST | `/uploads` | user | multipart form, field name `image`, JPG or PNG, max 5 MB |

Returns `{ upload: { url, width, height, mimeType, sizeBytes } }` with status 201.

- The file is checked twice: the browser MIME type first, then the real bytes (PNG signature, JPEG start of frame). A renamed text file with `image/png` is rejected.
- Width and height are read from the file header, not sent by the client.
- Each user gets a folder: `/uploads/<userId>/<uuid>.png`.
- Too large: 413 `PAYLOAD_TOO_LARGE`. Wrong type or broken file: 400.

### Projects

All project routes need a bearer token and only touch the caller's own rooms.

| Method | Path | Description |
| --- | --- | --- |
| GET | `/projects?page=1&limit=20&search=&sort=` | own projects, newest first by default |
| POST | `/projects` | `{ name, imageUrl }` from an upload |
| GET | `/projects/:id` | one project |
| PATCH | `/projects/:id` | `{ name?, walls?, colorId?, patternId?, finish?, opacity?, patternOpacity?, blendMode? }` (walls may carry their own paint) |
| DELETE | `/projects/:id` | delete the project and its photo |

A wall selection is `{ tool: 'brush' | 'polygon', points: [{ x, y }], brushSize? }`. Points are normalised to the image (0..1), so the same project draws correctly at any screen size.

Paint fields: `blendMode` (`multiply` | `overlay`), `opacity` (0..1), `patternOpacity` (0..1), `finish` (`matte` | `satin` | `gloss` | `metallic`), `patternId` (a pattern or `null`).

Each wall can also carry its own paint: `colorId`, `patternId` (a pattern or `null`), `blendMode`, `opacity`, `patternOpacity`, `finish`. A missing field falls back to the project paint fields. Colour and pattern ids on a wall must exist.

- `imageUrl` must be an upload of the same user. The server re-reads the file for its real size and type.
- A polygon needs at least 3 points. One project holds up to 300 walls and 20,000 points in total.
- A colour or pattern id must exist.
- Another user's project returns 404, not 403, so ids cannot be probed.
- PNG export happens in the browser; the API stores the settings, not the exported file.

### Favourites

All routes need a bearer token and act on the caller's own favourites.

| Method | Path | Description |
| --- | --- | --- |
| GET | `/favourites` | `{ colors: [...], patterns: [...] }`, newest first |
| POST | `/favourites/colors/:id` | add a colour (idempotent) |
| DELETE | `/favourites/colors/:id` | remove a colour |
| POST | `/favourites/patterns/:id` | add a pattern (idempotent) |
| DELETE | `/favourites/patterns/:id` | remove a pattern |

Adding an unknown or hidden colour/pattern returns 404. Every add/remove returns the updated lists.

### Feedback

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| POST | `/feedback` | user | `{ message, rating }` |
| GET | `/feedback/me` | user | own messages, newest first |
| GET | `/feedback?page=1&limit=20&status=` | admin | inbox with author name and email |
| PATCH | `/feedback/:id` | admin | `{ status: 'new' | 'reviewed' | 'resolved' }` |

`message` is 10–1000 characters, `rating` is a whole number from 1 to 5.

### Analytics

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| POST | `/analytics/events` | user | `{ type: 'image_exported' }`, returns 202 `{ recorded }` |
| GET | `/analytics/summary` | admin | dashboard numbers |

Projects are recorded by the API itself: `project_created`, `project_saved`, `project_deleted`. The client reports PNG downloads.

The summary returns `totals` (users, projects, colours, patterns, events, feedbackOpen), `eventsByType`, `daily` (14 UTC day buckets), and `topColours` (five most used colours in saved rooms).

### Status codes

`200` ok · `201` created · `202` accepted · `400` validation failed · `401` no or expired token · `403` wrong role · `404` unknown route or record · `409` duplicate · `413` file too large · `429` rate limited · `500` server error.

Rate limits: 300 requests / 15 min per IP on the API in production (2000 in development); 20 auth attempts / 15 min (100 in development, successful logins not counted).

## 5. Pages

| Path | Who | What it does |
| --- | --- | --- |
| `/` | everyone | home page with how it works |
| `/catalogue` | everyone | 48 colours and 12 patterns, filters, search, favourite hearts |
| `/register`, `/login` | guests | sign up (respects `allowRegistration`) and log in |
| `/new` | user | upload a room photo and create a project |
| `/projects` | user | saved rooms with edit and delete |
| `/editor/:id` | user | wall selection, paint colour, pattern, blend, opacity, finish, before/after, save, PNG download |
| `/favourites` | user | saved colours and patterns |
| `/profile` | user | change name and password |
| `/feedback` | user | send feedback with a rating and see own messages |
| `/admin` | admin | overview, colours, patterns, settings, users, feedback |

Editor controls:

- **Brush** paints free strokes; **Polygon** closes on the first corner, Enter, or "Close shape"; Undo/Redo and Ctrl+Z work on selections.
- **Paint colour** swatches, **Pattern** tiles with strength, **Blend and opacity** (multiply/overlay and paint opacity), **Finish** (matte, satin, gloss, metallic).
- **Compare before/after** shows a draggable divider; drag it or use the arrow keys.
- **Save** stores walls and all paint settings. **Download PNG** writes a full size PNG of the photo with the current paint.

## 6. Example requests

```bash
# register
curl -i -X POST http://127.0.0.1:4000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Asha","email":"asha@example.com","password":"Passw0rd123"}'

# login and keep the refresh cookie
curl -i -c cookies.txt -X POST http://127.0.0.1:4000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"asha@example.com","password":"Passw0rd123"}'

# protected route
curl -H "Authorization: Bearer <accessToken>" http://127.0.0.1:4000/api/v1/projects

# save paint settings on a room
curl -X PATCH http://127.0.0.1:4000/api/v1/projects/<id> \
  -H "Authorization: Bearer <accessToken>" -H "Content-Type: application/json" \
  -d '{"blendMode":"overlay","opacity":0.8,"finish":"gloss","patternOpacity":0.6}'

# refresh
curl -i -b cookies.txt -c cookies.txt -X POST http://127.0.0.1:4000/api/v1/auth/refresh
```

## 7. Deployment

### Option A: one service (API serves the built client)

1. Build the client: `cd client && npm install && npm run build`.
2. Deploy `server/` to Render (or any Node host): build `npm install && npm run build`, start `npm start`.
3. Set `CLIENT_DIST=../client/dist` (or the absolute path where you copied `client/dist`), with `NODE_ENV=production`.
4. Set the other variables from `.env.example` with production secrets, and `CORS_ORIGINS=https://<your-domain>`.
5. On the host, keep a persistent disk for `UPLOAD_DIR`, or photos are lost on redeploy.
6. In MongoDB Atlas, allow the host's outbound IPs (or `0.0.0.0/0` while testing).
7. Keep the client build default `VITE_API_URL` empty: it then calls `/api/v1` on the same origin, so the refresh cookie works without CORS.

### Option B: separate static host and API

1. Deploy `server/` as above without `CLIENT_DIST`; make sure `CORS_ORIGINS` lists the exact frontend origin.
2. Deploy `client/` to Vercel or Netlify with build `npm run build` and output folder `dist`.
3. Set `VITE_API_URL=https://<api-domain>/api/v1` at build time and add a rewrite so `/uploads/*` and `/static/*` also reach the API.
4. Cookies are `SameSite=None; Secure` in production, so the API must be HTTPS.

## 8. Test checklist

Automated (`npm run smoke`) — last run: all 117 checks passed on Atlas.

- [x] `GET /health` returns 200 and `database: connected`
- [x] Register rejects bad email, short password and missing fields with field-level details
- [x] Register returns 201, access token and an `httpOnly` refresh cookie; duplicate email is 409
- [x] Login works, wrong password is 401, `/auth/me` needs a token
- [x] Profile read/update works; password change ends other sessions
- [x] Non-admin gets 403 on the user list; admin list is paginated and rejects `limit=1000`
- [x] Refresh rotates the cookie; replaying an old token is 401; logout clears it
- [x] Unknown route returns 404 in the standard error shape
- [x] Colour and pattern catalogue is public, paginated, searchable and filterable; seed holds 48 colours and 12 patterns
- [x] Admin can create, update, hide and delete colours and patterns; duplicate colour is 409; bad hex and bad image URL are 400
- [x] Non-admins cannot write colours, patterns or settings (403)
- [x] Pattern tiles are served as SVG with a cross-origin policy the canvas can read
- [x] Settings are public, admin-only to change, and reject unknown keys and out-of-range values
- [x] Upload needs a token; non-image MIME, fake PNG and 6 MB file are rejected; a real PNG is stored and served back
- [x] A project is created from the upload with the size read from the file; outside images and other users' images are rejected
- [x] Walls are saved; a 2-point polygon and an unknown colour are rejected
- [x] Blend mode, opacity, finish, pattern and pattern strength are saved, validated and survive a reload
- [x] Unknown blend mode, opacity above 1 and unknown pattern are rejected
- [x] Each wall keeps its own colour, pattern, blend, opacity and finish after a reload
- [x] A wall with an unknown colour or finish is rejected
- [x] Another user cannot read or change a project (404); deleting a project removes its photo
- [x] Favourites need a token; colours and patterns can be added, listed, removed; repeats keep one copy; unknown ids are 404
- [x] Feedback: short message and rating above 5 are rejected; a user sends feedback and sees only their own; non-admin gets 403 on the inbox
- [x] Admin can list feedback by status and change its status; an unknown status is 400
- [x] Analytics: an export event is accepted and counted; unknown event type is 400; non-admin summary is 403
- [x] Admin summary returns totals, event types, 14 daily buckets and a top colours list

Checked in the browser during development (on a synthetic test room):

- [x] Polygon wall with Terracotta Clay, Herringbone pattern, Overlay blend and Gloss finish renders on the photo
- [x] Save, reload, and the walls plus colour, pattern, blend and finish are still there
- [x] Before/after divider hides the paint on the left and shows it on the right; arrow keys move the divider
- [x] Download PNG produces `phase-4-demo.png` (about 220 KB, `image/png`)
- [x] Home, catalogue, favourites, profile, feedback and every admin tab render without console errors
- [ ] Select tool and per-wall colours: click one wall, pick a new colour, pattern or finish; the other walls keep theirs (not clicked through in the browser yet)

Manual checks to do on your side (I did not click through these):

- [ ] Upload a real room photo from the New room page
- [ ] Brush drag on a touch screen or trackpad and Undo/Redo with Ctrl+Z
- [ ] Pattern tile and finish look on a real photo (my test used a flat synthetic room)
- [ ] Drag the before/after divider with the mouse (I used the arrow keys)
- [ ] Open the downloaded PNG and check it matches the on-screen result
- [ ] Admin: create/edit/hide/delete a colour and a pattern from the UI, save settings, resolve feedback
- [ ] Change name and password from My profile
- [ ] `cd server && npm run typecheck` and `cd client && npm run build` are clean
- [ ] `.env` is not tracked by git
- [ ] Change the Atlas database password if it was ever shared in a screenshot or chat
- [ ] Add stronger `ACCESS_TOKEN_SECRET` and `REFRESH_TOKEN_SECRET` before deploy, and change the seeded admin password

## 9. Phase status

1. ~~Backend setup, JWT auth, users.~~ Done.
2. ~~Colour and pattern models, admin CRUD, settings, pagination helpers.~~ Done.
3. ~~Image upload (Multer, 5 MB, MIME checked), project model, wall selection canvas.~~ Done.
4. ~~Blend modes (multiply, overlay), opacity and finish, pattern overlay, before/after slider, PNG export.~~ Done.
5. ~~Favourites, feedback, analytics dashboard, admin UI, extra pages, polish.~~ Done.
6. Deployment guide above; run it when you have a host and a production database.

Known notes:

- The client bundle is about 735 kB before gzip because Konva is included; split it with dynamic import if the first load matters.
- `oxlint` reports 9 warnings (React hook advice about setState in effects, and dependency hints), 0 errors.
- `npm audit` still lists findings from `zod` 3; the fix needs zod 4, which is a breaking change.
- Exported PNGs are generated in the browser; a very large photo (over about 10000 px on a side) may hit browser canvas memory limits.
