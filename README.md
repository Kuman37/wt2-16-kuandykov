# Music Library and Playlists (Variant 16) — A2

Express 5 MVC web application with EJS server-side rendering, JSON file storage (`data/tracks.json`), validation, business rules, and the A1 BPM & Delay calculator.

## Author
Aliman Kuandykov · Student ID: 251456 · Variant 16 (Music Library and Playlists)

## How to Run
- Install dependencies: `npm install`
- Run unit tests: `npm test`
- Start server: `npm start` (default port `3000`, or `process.env.PORT`)
- Dev mode: `npm run dev`

## Architecture (MVC)
- `routes/` — modular routers (`pages.routes.js`, `items.routes.js`, `calculator.routes.js`, `api.routes.js`)
- `controllers/` — request/response handlers and validation schema
- `services/items.service.js` — business rules and conflict checks
- `repositories/` — `data/tracks.json` persistence with write queue
- `middlewares/` — logger, validation, `loadItem`, 404 handler, centralized error handler
- `views/` — EJS templates with automatic HTML escaping
- `lib/calculator.cjs`, `lib/validate.cjs` — A1 calculator and validator adapted for CommonJS interop

## HTML Routes
| Method | Path | Description |
| --- | --- | --- |
| GET | `/` | Home page |
| GET | `/about` | Author, student ID, variant, and domain info |
| GET | `/tracks` | Track catalog with search (`q`), filters (`genre`, `status`), sorting, and pagination |
| GET | `/tracks/new` | Create track form |
| POST | `/tracks` | Create track (`303` redirect, `400` validation errors, `409` conflict) |
| GET | `/tracks/:id` | Track details page |
| GET | `/tracks/:id/edit` | Edit track form |
| POST | `/tracks/:id` | Update track (`303` redirect, `400` validation errors, `409` conflict) |
| POST | `/tracks/:id/delete` | Delete track (`303` redirect) |
| GET | `/calculator` | Tempo & delay calculator form and results |

## JSON API Routes
| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/tracks` | List tracks with filters and pagination metadata |
| GET | `/api/tracks/:id` | Single track JSON (`404` if not found) |
| GET | `/api/calculate` | Tempo & delay calculation via query (`400` on invalid input) |

## Business Rules (`409 Conflict`)
- Unique track key: `title` + `artist` combination must be unique (case-insensitive).
- Status transition: an `archived` track cannot move directly to `published`; it must transition to `draft` first.

## Verification & Screenshots
- `npm test` passes the calculator and HTTP integration test suite.
- XSS check: `<script>alert(1)</script>` is escaped in EJS views without executing scripts.
- Add A2 screenshots under `docs/screenshots/` (list + filters, 400 validation, details, 404, XSS check) before final submission.
