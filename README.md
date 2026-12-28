# Music Library and Playlists — Variant 16

Express 5 application for managing a music catalog and calculating tempo-based delay times. The A1 calculator is retained with persistent calculation history; A2 adds server-rendered CRUD pages and JSON endpoints.

Assignment 3 replaces JSON storage with PostgreSQL and adds the playlist API, report, PostgreSQL transaction, and iTunes external API integration.

## A3 ER diagram

```mermaid
erDiagram
  TRACKS ||--o{ PLAYLIST_TRACKS : "appears in"
  PLAYLISTS ||--o{ PLAYLIST_TRACKS : "contains"

  TRACKS {
    uuid id PK
    varchar title
    varchar artist
    varchar album
    varchar genre
    integer bpm
    integer duration_sec
    integer release_year
    timestamptz created_at
    timestamptz updated_at
  }

  PLAYLISTS {
    uuid id PK
    varchar name
    varchar owner_name
    boolean is_public
    integer track_count
    timestamptz created_at
    timestamptz updated_at
  }

  PLAYLIST_TRACKS {
    uuid id PK
    uuid playlist_id FK
    uuid track_id FK
    integer position
    timestamptz added_at
  }
```

`tracks` and `playlists` have an M:N relationship implemented by `playlist_tracks`. There is also a 1:N relationship from both parent tables to the link table.

Foreign-key choices: `playlist_tracks.playlist_id` uses `CASCADE` because links have no meaning after a playlist is deleted. `playlist_tracks.track_id` uses `RESTRICT` to prevent deleting a track that is still used in a playlist. Checks enforce genre values, BPM range, duration range, release year, positive position, and non-negative track count. Unique constraints cover the track title/artist/album tuple, playlist name/owner tuple, and track/position uniqueness inside a playlist.

## A3 setup

Requirements: Node.js 24+ and PostgreSQL.

```sh
npm install
cp .env.example .env
# Set DATABASE_URL to a real PostgreSQL database
npm run db:setup
npm start
```

`npm run db:setup` executes `db/schema.sql` and `db/seed.sql` with `node-postgres`. The application uses one `pg.Pool` for all database access and closes it on `SIGINT` and `SIGTERM`. SQL values use `$1`, `$2`, etc.; sorting uses a server-side whitelist.

## A3 API

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/tracks?q=&genre=&sort=&order=&page=&limit=` | Paginated track list |
| GET | `/api/tracks/:id` | Track with related playlists |
| POST | `/api/tracks` | Create track |
| PUT | `/api/tracks/:id` | Replace editable track fields |
| DELETE | `/api/tracks/:id` | Delete track |
| GET | `/api/tracks/:id/playlists` | Playlists containing a track |
| POST | `/api/tracks/:id/playlists` | Add track to playlist |
| GET | `/api/playlists/:id/tracks` | Tracks in a playlist |
| POST | `/api/playlists/:id/tracks` | Transactionally add a track and increment count |
| GET | `/api/reports/genres?from=YYYY-MM-DD&to=YYYY-MM-DD` | Track counts and average duration by genre |
| GET | `/api/external/music?q=...` | Clean iTunes music search |

Pagination returns `{ data, meta: { page, limit, total } }`.

## Transaction

Adding a track to a playlist uses `BEGIN`, locks the playlist row with `SELECT ... FOR UPDATE`, inserts `playlist_tracks`, updates `playlists.track_count`, and commits. On an insert or update error it rolls back, so a failed second statement leaves neither row nor counter changed.

## Report SQL

```sql
SELECT t.genre,
       COUNT(*)::int AS track_count,
       ROUND(AVG(t.duration_sec))::int AS average_duration_sec
FROM playlist_tracks pt
INNER JOIN tracks t ON t.id = pt.track_id
WHERE pt.added_at >= $1::timestamptz
  AND pt.added_at < ($2::timestamptz + interval '1 day')
GROUP BY t.genre
ORDER BY track_count DESC, t.genre ASC;
```

## External API

The iTunes Search API is accessed only through `GET /api/external/music?q=...` and `GET /api/tracks/:id?include=external`. The client uses `AbortSignal.timeout(5000)`, maps upstream 5xx and invalid JSON to 502, timeout to 504, no result to 404, and validates input before calling iTunes. Responses contain at most 10 cleaned items with track name, artist, album, genre, duration in minutes, preview URL, and artwork URL. Successful responses are cached in memory for 10 minutes.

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
