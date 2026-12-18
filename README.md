# Music Library and Playlists — Variant 16

Express 5 application for managing a music catalog and calculating tempo-based delay times. The A1 calculator is retained with persistent calculation history; A2 adds server-rendered CRUD pages and JSON endpoints.

## Requirements

- Node.js 24 or newer
- npm

## Install and run

```sh
npm install
npm test
npm start
```

The app listens on `http://localhost:3000` by default.

## Environment variables

| Variable | Default | Description |
| --- | --- | --- |
| `PORT` | `3000` | HTTP server port |

See [.env.example](.env.example). No real secrets are needed.

## Architecture

- `routes/` maps URLs to controller functions.
- `controllers/` handles HTTP requests and responses.
- `services/items.service.js` applies catalog rules and search/filter/sort.
- `models/` reads and writes JSON data asynchronously.
- `middlewares/` contains request logging, validation, item loading, 404 handling, and centralized errors.
- `views/` contains EJS pages; user-controlled values use escaped `<%= %>` output.
- `lib/` contains the pure A1 calculator and its input validator.

## Track fields

Tracks contain `title`, `artist`, `album`, `durationSec` (1–3600), `genre`, optional `bpm` (40–240), and `releaseYear`. Genres are electronic, rock, jazz, hip-hop, and classical. The title/artist/album combination must be unique (case-insensitive); duplicates return `409 Conflict`.

## HTML routes

| Method | Path | Description |
| --- | --- | --- |
| GET | `/` | Home page |
| GET | `/about` | Author, student ID, variant, and domain |
| GET | `/tracks` | Search, genre filter, sort, and paginated catalog |
| GET | `/tracks/new` | New track form |
| POST | `/tracks` | Create track; redirects with `303` |
| GET | `/tracks/:id` | Track details |
| GET | `/tracks/:id/edit` | Edit form |
| POST | `/tracks/:id` | Update track; redirects with `303` |
| POST | `/tracks/:id/delete` | Delete track; redirects with `303` |
| GET | `/calculator` | Tempo and delay calculator |
| POST | `/calculate` | A1-compatible calculator form submission |

## JSON API

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/tracks` | Track array; supports `q`, `genre`, `sort`, `order`, `page`, and `limit` |
| GET | `/api/tracks/:id` | Track by ID (`404` if missing) |
| GET | `/api/calculate?bpm=&timeSignature=&bars=` | Validated calculation; saves to history |
| GET | `/api/history?limit=` | Newest calculations first; `limit` is 1–100 (default 20) |
| DELETE | `/api/history` | Clear calculation history (`204`) |

Invalid calculator values return `400`; invalid catalog filters or sorting return `400`. Unknown API routes return JSON `404`.

## Decisions

The application uses ES modules consistently, including the pure calculator and its tests. Track data and calculation history use separate JSON repositories so the service and controller layers do not perform file I/O. Track uniqueness is enforced in the service because it depends on multiple fields rather than a single input value. The calculator rounds only values returned for display and keeps its calculation function independent of HTTP and storage.

## Screenshots

| A2 check | Screenshot |
| --- | --- |
| Full track list | [a2-track-list.png](screenshots/a2-track-list.png) |
| Track list with filters | [a2-list-filters.png](screenshots/a2-list-filters.png) |
| Server-side validation errors | [a2-validation-errors.png](screenshots/a2-validation-errors.png) |
| Track details | [a2-track-details.png](screenshots/a2-track-details.png) |
| 404 page | [a2-not-found.png](screenshots/a2-not-found.png) |
| Escaped `<script>` value | [a2-xss-escaped.png](screenshots/a2-xss-escaped.png) |

The directory also contains the earlier A1 calculator screenshots.

## AI usage

See [AI_USAGE.md](AI_USAGE.md) for the tools used and the work they assisted with.
