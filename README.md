# The Smith — Cafe & Kitchen

The site for The Smith (أرض الجولف، مدينة نصر), plus the table-ordering system that runs on top of it.
Plain HTML, CSS and JavaScript. No framework, no build step, no server, no external requests.

## The four surfaces

| File | Who it is for | What it does |
| --- | --- | --- |
| `index.html` | guests | the cafe: story, the full menu, the kitchen, hours, address, phone |
| `app.html` | guests at a table | pick a table (or open its QR code), browse the menu, fill a cart, send the order, follow it |
| `kitchen.html` | the kitchen | live tickets in three columns, one tap or one swipe moves a ticket along |
| `admin.html` | the owner | orders, the menu editor, the team and roles, tables and QR codes, statistics, settings |

Both languages ship everywhere: a quiet `EN / ع` switch in every header. Arabic is the default and the
page direction follows the switch. Menu names, sections, kitchen tickets, admin labels and the tracking
page are all translated.

## Run it locally

```bash
python3 -m http.server 8080     # any static server works
open http://localhost:8080/
```

Open `app.html` on a phone-sized window, pick a table, add something, send it, then open `kitchen.html`
in a second tab: the ticket appears there at once.

## Deploy

GitHub Pages serves `main` at the repository root, so the live URL stays the same on every push:
<https://mostafaahesham230-tech.github.io/smith/>

There is nothing to build. `.nojekyll` keeps Jekyll out of the way, `_headers` carries the response
headers for hosts that read it (Netlify-style), and every path is relative so the site works from any
subdirectory or domain.

## How the data works

`store.js` keeps one state object in `localStorage` under `smith.pos.v3`, and the cart under
`smith.cart.v3`. Open tabs stay in step through `BroadcastChannel`, the `storage` event, and a slow poll
as a fallback.

That means: **one device**. Two phones do not see each other's orders, and the kitchen screen has to be
open on the same browser as the guest menu. That is the one thing a static site cannot do — syncing
across devices needs a server (a small API and a database). Everything else here is real: the menu, the
cart, the totals, the tickets, the status changes, the statistics.

Because there is no server there is also no sign-in. The admin panel is open to whoever has the device.
A production install puts the same screens behind an account and enforces the role permissions on the
server; the permissions table in the admin shows what each role would be allowed to do.

## Menu and photography

- Sections, item names, English names and prices come from the cafe's published menu (September 2026).
- The item photos are the cafe's own menu photos, served from `img/items/`.
- Interior and lifestyle photography is not included: those shots need to come from the cafe.

## Checks

`.github/workflows/ci.yml` runs on every push and pull request:

1. `node --check` on every script.
2. `tools/check.mjs` — the strict CSP on all four pages, no inline scripts, handlers or style
   attributes, every local reference resolving on disk, an English key for every Arabic one, the menu
   data being complete and every photo present, no "demo / trial / placeholder" wording, and a size budget.
3. Serving the site and fetching every entry point, expecting `200`.
4. Failing if any page points at an off-site subresource.

`.github/workflows/codeql.yml` runs CodeQL (`security-and-quality`) on push, on pull requests and weekly.
`.github/dependabot.yml` keeps the workflow actions current.

Run the same checks locally:

```bash
npm test
```

## Security posture

- `default-src 'none'` with `script-src 'self'`, `style-src 'self'`, `img-src 'self' data:`,
  `connect-src 'none'`, `form-action 'none'`, `base-uri 'none'`. The page cannot call out anywhere.
- No inline scripts, no inline event handlers, no inline style attributes (the policy blocks them, so
  the code does not use them).
- Every value that comes from a person — a cart note, an item name typed in the admin, a staff name —
  is written with `textContent`, never as markup.
- No credentials, tokens or keys anywhere in the repository.
- Outbound links (Instagram, maps, WhatsApp) open in a new tab with `rel="noopener noreferrer"`.

## Fonts

Aref Ruqaa (display), Almarai (text) and Playfair Display (the Latin wordmark), all under the SIL Open
Font License and self-hosted in `fonts/`.
