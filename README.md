# QR Code Generator

A fast, private, offline-capable QR code generator for [RAHB REALTORS Association](https://rahbrealtors.com), built to the Cornerstone Application Blueprint design and quality standards.

**Live app:** <https://qrcodes.oncornerstone.app>

## Features

Generate QR codes for:

- **Link** — website URLs (scheme added automatically)
- **Text** — arbitrary text
- **Email** — `mailto:` with subject and body
- **Phone** — `tel:` dialer
- **SMS** — `SMSTO:` with an optional pre-filled message
- **WiFi** — WPA/WPA2, WEP, or open networks, including hidden SSIDs
- **Location** — `geo:` coordinates with an optional place name
- **Contact** — vCard 3.0 (name, organization, phone, email, website, address, notes)
- **Event** — vCalendar event with all-day or timed start/end

Export as **PNG** (256–2048 px), **SVG**, copy the image to the clipboard, or **print**. Codes render live as you type, with per-field validation, error-correction level control, and the encoded payload shown for transparency.

Privacy by design: everything runs in the browser. No data is uploaded, no analytics, no cookies — and the WiFi password is never written to local storage.

## Development

Requirements: Node.js 23.6+ (or 24 LTS) — tests run TypeScript directly via Node's type stripping.

```bash
npm install
npm run build      # compile src/ -> static/js/ (committed build output)
npm test           # node --test against tests/*.test.ts
npm run typecheck  # strict tsc, no emit
npm run watch      # incremental builds during development
```

Serve locally with any static file server, e.g.:

```bash
python3 -m http.server 8000
# open http://127.0.0.1:8000
```

### Layout

```text
index.html            App shell (Cornerstone design language)
src/
  main.ts             UI wiring, rendering, exports
  payloads.ts         Pure payload builders + validation (unit-tested)
  vendor/qrcodegen.ts Vendored QR library (Project Nayuki, MIT), unmodified
static/
  style.css           Token-based stylesheet (Blueprint §5.2 tokens)
  js/                 Compiled output — committed; do not edit by hand
tests/                node:test suites (run the TS sources directly)
service-worker.js     Offline PWA shell (network-first navigations)
manifest.json         PWA manifest
docs/                 User, deployment, and blueprint-compliance guides
```

### Rules of the road

- Edit `src/`, then `npm run build`. Never hand-edit `static/js/` — CI fails if the committed build output drifts from the sources.
- Keep `src/payloads.ts` free of DOM/vendor dependencies and TS-only runtime syntax (no enums/namespaces) so Node can run the tests directly.
- `src/vendor/qrcodegen.ts` is vendored unmodified. Update it by re-downloading the pinned upstream commit and re-running the build.
- When precached assets change, bump `CACHE_NAME` in `service-worker.js`.

## Deployment

The site is a static GitHub Pages deployment on the `master` branch root, served at `qrcodes.oncornerstone.app` via the `CNAME` file. Push to `master` and Pages publishes automatically; CI verifies tests and build freshness on every push and pull request. See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for details.

## Documentation

- [User guide](docs/USER_GUIDE.md) — what each QR type produces and how to export
- [Deployment guide](docs/DEPLOYMENT.md) — Pages setup, caching, release checklist
- [Blueprint compliance](docs/BLUEPRINT_COMPLIANCE.md) — how this app applies the Cornerstone Application Blueprint, and material deviations
- [AGENTS.md](AGENTS.md) — conventions for AI coding agents working in this repo

## License

The code in this repository is licensed under the MIT License — see the [LICENSE](LICENSE) file for details. The vendored QR Code generator library is (c) Project Nayuki, also MIT.