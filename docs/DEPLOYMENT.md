# Deployment guide

## Hosting model

The app is a fully static site with zero server components. It deploys to **GitHub Pages** from the `master` branch root:

- `CNAME` pins the custom domain `qrcodes.oncornerstone.app`.
- The `.static` marker file is kept at the repo root (Pages/Jekyll processing marker — do not delete).
- The compiled JavaScript in `static/js/` **is committed**. Pages serves files as-is, so the build output must be part of the repository. CI enforces that it matches `src/`.

There is no build step on GitHub's side: pushing to `master` publishes whatever is committed.

## Releasing

1. Make changes in `src/` (and `index.html` / `static/style.css` if needed).
2. `npm test && npm run build` — both must pass; the build refreshes `static/js/`.
3. If any **precached asset** changed (anything listed in `PRECACHE_URLS` in `service-worker.js`, including renamed/added files), bump `CACHE_NAME` (e.g. `qr-code-generator-cache-v5`). Returning visitors get the new cache on their next visit; the worker takes immediate control via `skipWaiting` + `clients.claim`.
4. Open a pull request. CI runs tests, the build, and a build-freshness check (`git diff --exit-code -- static/js`).
5. Merge to `master`. Pages publishes within a minute or two.

### Caching behaviour (what to expect after a deploy)

- **HTML navigations** are network-first: online visitors get the new page immediately; offline visitors fall back to the cached shell.
- **Static assets** are stale-while-revalidate: the cached copy serves instantly and refreshes in the background, so the very next load is current.
- The old cache-first worker (v3 and earlier) could pin visitors to stale HTML; v4+ fixes this. Visitors on very old versions pick up the new worker on their next visit.

## Local development

```bash
npm install
npm run watch        # or: npm run build after each change
python3 -m http.server 8000
```

Open <http://127.0.0.1:8000>. Any static file server works; the app needs no backend. To test offline behaviour: load the page once, then use dev tools → Network → Offline (or toggle the machine's network) and reload.

## Custom domain / DNS

The domain is served through the association's DNS with a CNAME (or A records) pointing at GitHub Pages, per the existing `qrcodes.oncornerstone.app` configuration. HTTPS certificates are provisioned automatically by GitHub Pages once the DNS check passes; keep "Enforce HTTPS" enabled in the repository's Pages settings.

## Operational notes

- **No server, no database, no secrets.** There is nothing to back up, patch at runtime, or monitor beyond GitHub Pages' own status.
- **Privacy:** the app sends no telemetry and stores state only in each visitor's browser (`localStorage`, key `qrcg.state.v1`). WiFi passwords are never persisted.
- **Dependencies:** none at runtime. The only dev dependency is TypeScript; the QR algorithm is vendored in-tree (`src/vendor/qrcodegen.ts`), so CDN outages cannot affect the site.
- **Rollback:** revert the merge commit and push — Pages redeploys the previous state. Because the service worker is versioned, rollback also rolls the cache version back with it.

## Verification checklist after deploy

- [ ] <https://qrcodes.oncornerstone.app> loads with the navy header and no console errors.
- [ ] Generating a Link code and downloading a PNG works.
- [ ] Dev tools → Application → Service Workers shows `service-worker.js` activated with the new `CACHE_NAME`.
- [ ] With the network toggled offline, a reload still generates codes (from cache).