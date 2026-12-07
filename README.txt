The Smith - ordering site + app (static, no build step, no server)
===================================================================

WHAT IS IN HERE
  index.html    the landing page (the front door). Links into the app.
  app.html      customer: table, menu, item sheet, cart, order + tracking
  kitchen.html  kitchen display: live tickets in three columns
  admin.html    admin: orders, menu editor, staff and roles, tables + QR, statistics, settings

  app.js / kitchen.js / admin.js   the three screens
  store.js      shared state (localStorage + BroadcastChannel), order maths, helpers
  data.js       seed menu (23 real items of ~170), 12 tables, staff, roles, settings
  qr.js         QR encoder written from scratch (byte mode, level M). No network, no library.
  app.css       app styles.  style.css / fonts.css  landing + local fonts.
  img/          temporary CC0 photos. Replace with the cafe's own.

HOW TO PUBLISH (GitHub Pages)
  Put this folder at the root of a repo. index.html must sit at the top. .nojekyll is already
  included. All paths are relative, so the site works at https://user.github.io/repo/ as well
  as at a domain root. Enable Pages for branch main, folder "/".

HOW STATE WORKS
  Everything lives in localStorage under "smith.pos.v2": menu, orders, tables, staff, settings.
  Open tabs on the same device stay in sync through BroadcastChannel, with a storage event and
  a 1.5s poll as fallbacks. Reload the page and nothing is lost. "رجّع بيانات الديمو" in
  admin -> settings clears it and reseeds.

WHAT A STATIC SITE CANNOT DO (say this plainly)
  - Two phones do not see each other's orders. Sync is per device and per browser.
  - No payments, no card processing.
  - The admin has no real login. Anyone with the link can open it. Roles and permissions are
    stored but they cannot protect anything client-side.
  - Orders can be edited by anyone who opens the page; there is no server to trust.
  A real install needs a small backend (or a service like Supabase/Firebase) for multi-device
  sync, accounts, and payments. The screens and data model here port over as they are.

MENU DATA
  Names and prices come from the cafe's published menu. 23 items are transcribed; the other
  ~145 are added from admin -> menu. Burger prices are published as a range, so they show
  as "من 80".
