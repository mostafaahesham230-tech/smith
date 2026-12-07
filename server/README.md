# Booking API

One process, no dependencies, one JSON file. It exists so a booking made on a guest's
phone shows up in the admin on any device.

## Run

    PORT=8787 ALLOW_ORIGIN=https://your-site.example STAFF_KEY=some-long-random node server/server.js

Then set `window.SMITH_API` in `docs/config.js` to the API origin, e.g.
`window.SMITH_API = 'https://api.your-domain.example';` and, for staff pages,
`window.SMITH_STAFF_KEY` to the same key as `STAFF_KEY`.

Leave `config.js` empty and the site runs the on-device demo path, which is what the
GitHub Pages link does today.

## Endpoints

| Method | Path | Who | Body |
| --- | --- | --- | --- |
| POST | `/reservations` | guest | `{name, phone, party, date, time, note}` |
| GET | `/reservations` | staff (X-Staff-Key) | - |
| PATCH | `/reservations/:id` | staff (X-Staff-Key) | `{status: new\|confirmed\|canceled}` |
| GET | `/health` | anyone | - |

Storage is `reservations.json` beside the file. Back it up, or swap the two functions
`load()`/`save()` for Postgres when it outgrows one venue.

## How it serves the site

The same process also serves `docs/` as static files, so one small host covers both the site and its API:

- `GET /` and every other non-`/api` path serve `docs/` unchanged, except two substitutions:
  - the CSP meta gets `connect-src 'self'` instead of `'none'`, plus the matching response header;
  - `config.js` is served as `window.SMITH_API = '/api'`.
- The API lives under `/api`: `GET /api/health`, `GET|POST /api/reservations`, `PATCH /api/reservations/:id`.

The copy published to GitHub Pages keeps `connect-src 'none'` and `SMITH_API = ''`, so the static demo
makes no network calls at all and falls back to the on-device store.
