# Security

This repository is a static site for The Smith Cafe & Kitchen: pages, styles,
scripts, fonts and photos. There is no server, no build step, and no npm
package is installed or shipped.

## What the shipped code cannot do

The bundle has no network capability at all. Checked by reading every file and
by the gates in `.github/workflows/`:

- no `fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource` or `sendBeacon`
- no external subresource: scripts, styles, fonts and images are all local files
  (`tools/no-offsite.py` fails the build if one appears)
- every page carries `Content-Security-Policy: default-src 'none'` with
  `connect-src 'none'`, `frame-ancestors 'none'` and `form-action 'none'`
- no `eval`, `new Function`, dynamic `import()`, inline `<script>`, iframe or
  `<object>`; no base64 blobs or minified code that was not written here
- every value is rendered with `textContent` or `createElement`; the one
  `innerHTML` branch in `store.js` is never called
- no credentials, tokens or API keys of any kind are in the bundle
- the only outbound links are the cafe's own contact links on the landing page
  (Instagram, maps, WhatsApp), opened in a new tab with `rel="noopener"`

State lives in the browser's `localStorage` and syncs between tabs on the same
device only. Nothing is sent anywhere, because there is nowhere to send it.

## What is enabled on this repository

- **CodeQL** (security-and-quality) on every push and pull request, weekly
- **Secret scanning** and **push protection**
- **Dependabot** alerts, security updates, and weekly version updates
- **Dependency review** on pull requests
- **gitleaks** secret scan in CI, pinned by release checksum
- **CycloneDX SBOM** of every shipped file, with SHA-256 hashes
- **OSSF Scorecard** in CI, results in the code scanning tab
- **CI gates**: JavaScript syntax, CSP and link checks, every entry point served
  with 200, no off-site subresources, no third-party package

## Known limits, stated plainly

- The admin screen has no sign-in. Anyone who opens `admin.html` gets the
  interface, but they can only change data in their own browser.
- Two phones do not see each other's orders: that needs a server.
- The repository has a single maintainer, so branch protection and review
  requirements are off; direct pushes to `main` run every gate above.

## Reporting a problem

Write to the address on the site's landing page, or open an issue in this
repository. Please do not open a public issue for anything that could be
exploited before it is fixed.
