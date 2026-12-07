The Smith - Cafe & Kitchen site (static: no build step, no server)
==================================================================

WHAT IS IN HERE
  index.html    the cafe: story, the full menu, the kitchen, hours, address, phone
  app.html      guest: table (or QR code), menu, item sheet, cart, send, order tracking
  kitchen.html  kitchen display: live tickets in three columns, tap or swipe to move
  admin.html    orders, menu editor, team and roles, tables and QR codes, statistics, settings

  app.js / kitchen.js / admin.js / landing.js   the four screens
  i18n.js       the Arabic and English dictionary, the language switch, the page direction
  store.js      shared state (localStorage + BroadcastChannel), order maths, helpers
  data.js       the menu (19 sections, 166 items with prices), 12 tables, staff, roles, settings
  qr.js         a QR encoder written here from scratch (byte mode, level M). No network, no library.
  app.css / style.css / fonts.css               styles and the self-hosted fonts
  fonts/        Aref Ruqaa, Almarai, Playfair Display (SIL Open Font License)
  img/items/    the cafe's own menu photos

HOW TO PUBLISH (GitHub Pages)
  index.html sits at the top of the repo, .nojekyll is included, and every path is relative, so the
  site works at https://user.github.io/repo/ and at a domain root alike. Enable Pages for branch
  main, folder "/". The same folder can be dropped on any static host.

HOW STATE WORKS
  One state object in localStorage under "smith.pos.v3", the cart under "smith.cart.v3". Open tabs
  on the same device stay in step through BroadcastChannel, the storage event and a 1.5s poll.
  Reload and nothing is lost. Admin -> settings -> "رجّع البيانات الأساسية" clears it and reseeds.

WHAT A STATIC SITE CANNOT DO
  - Two phones do not see each other's orders. Sync is per device and per browser.
  - No payments, no card processing.
  - No sign-in: anyone with the link can open the admin. Role permissions are stored and shown,
    but a browser cannot enforce them.
  - Anyone who opens the page can change its stored data; there is no server to trust.
  A production install needs a small backend (or Supabase/Firebase) for cross-device sync, accounts
  and payments. The screens, the data model and the flows carry over as they are.

MENU AND PHOTOS
  Sections, names, English names and prices come from the cafe's published menu (September 2026).
  Item photos are the cafe's own menu photos. Interior photography still has to come from the cafe.

FONTS
  Self-hosted, subset, OFL licensed. Nothing is fetched from a font CDN at runtime.
