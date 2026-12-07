# Playbook

Rules every screen is measured against before it ships. If a rule and a habit
disagree, the rule wins.

## Surfaces

- One role, one surface. Customer: menu, gallery, tracking, receipt. Kitchen: one
  screen, staff role, no prices, no menu editing, no customer data. Owner: the
  admin panel.
- No links between surfaces. The customer pages carry no hint the admin exists.
  The admin does not link to the menu or the kitchen. The kitchen does not link
  to the admin. The wordmark is a label, not a door.
- No admin surface renders anything for a signed-out visitor when the API is
  configured: not a tab, not a cached row, not a KPI. Gate first, then data.

## Data and truth

- Nothing invented ships in a customer or owner build: no demo staff names, no
  placeholder orders, no seed roster, no "restore the starting data" button, no
  editable list of people who do not exist. Seeds belong to the demo build only.
- The server is the truth for anything it owns. A screen may show a local copy
  only when no server is configured.
- A write that the server refuses must not stand. Either do not write locally
  until the server confirms, or write, roll back on failure, and show a retry.
  A kitchen that silently loses a "ready" is worse than one that shows an error.
- A snapshot that was already in flight when a user tapped may not overwrite the
  newer state. Drop it and read again once the write settles.
- Money is computed once, on the client, stored as sent, and displayed as stored.
  The server never recomputes; the client never reformats to a different number.
- One name per thing. The same table and column names appear in the schema and in
  the code.
- Grounded facts only. Hours, phone, address, prices and copy come from a source
  we can name. An unverifiable value stays empty and is reported.

## Rendering

- Nothing may be hidden by default and depend on an animation or a fetch to
  appear. Visible first; motion and data are additive. An entrance animation
  with `both` fill leaves a container invisible in a background tab - never
  animate the container that holds live data.
- Every guest-facing state has a terminal state: a loading state resolves to
  content or to a real error with a retry, never to an endless spinner.
- No write inside a render branch. A sync that fires `onChange` inside `render`
  is an infinite loop; never re-render when the payload is unchanged.
- Polled data must be stable. A mapped row that carries a fresh timestamp on
  every fetch looks like a change and turns polling into a loop.
- A guest never sees an error page because the database was unreachable.

## Motion

- Respect `prefers-reduced-motion`; it is the no-motion path, not a degraded one.
- Transform and opacity only. Short and subtle: a rise and fade on entry, a slide
  between sections. Not showy.

## Shipping

- GitHub Pages cannot exclude files: publish from `/docs` only.
- The published demo copy stays sealed: `connect-src 'none'`, no network at all.
  Only the API-configured build may open the connection, and only to its own
  project.
- Static host, relative paths, no external requests, no fonts or images fetched
  from a third party.
- Every pass reports what was run and what came back, with numbers: axe in both
  themes at 390 and 1440 in both languages, and the interaction suite.

## Before handoff

- A signed-out walk of every screen, every tab, every language and both themes.
- One full round trip by hand: guest order, kitchen moves it, guest page agrees,
  owner sees the same thing.
- A forced-failure pass on every write: the network refuses, and the screen tells
  the truth about it.
- Nothing shipped that says "demo", "trial", "placeholder" or "lorem" in a build
  a client will open.

## Scars

- The guest order landed on a spinner forever because the tracking view only
  re-rendered on success and its fetch understood one response shape.
- The kitchen board disagreed with the guest page twice: once by swallowing a
  failed write, once by applying a stale snapshot.
- The admin showed a cached copy of somebody else's shift, including a menu
  editor and a wipe button, to anyone who opened it.
