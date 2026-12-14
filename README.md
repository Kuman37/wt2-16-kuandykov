# Variant 16 — Music Library and Playlists (A1)

Plain Node.js server (`http` module) for Variant 16 without Express or runtime dependencies.

## Author
Aliman Kuandykov · Student ID: <251456> · Variant 16 (Music Library and Playlists)

## How to Run
Run unit tests with: npm test
Start server with: npm start
Default port: 3000 (or process.env.PORT).

## Endpoints
- GET / — calculator form (200, HTML)
- GET /style.css — styles (200, CSS)
- POST /calculate — form calculation (200 result HTML, 400 form with errors, 413 if body > 10 KB)
- GET /api/calculate — JSON calculation via query (?bpm=...&timeSignature=...&bars=...)
- GET /api/history — JSON history newest-first (?limit=1..100, default 20, 400 on invalid limit)
- DELETE /api/history — clear history (204)
- GET /about — author, student ID, variant and domain (200, HTML)

## Screenshots
- screenshots/form.png
- screenshots/result.png
- screenshots/error-400.png
- screenshots/bruno.png

## Decisions
- lib/calculator.js is a pure function without I/O; intermediate values are not rounded early.
- lib/validate.js checks raw strings before converting to numbers so empty inputs do not become 0, and returns all errors at once.
- lib/storage.js uses fs/promises and a promise write queue over data/history.json to keep concurrent writes safe.
- server.js returns 404 on unknown paths and 405 with Allow header on wrong HTTP methods.

Verified locally with npm test and npm start.
Ready for A1 submission.
