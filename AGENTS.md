# AGENTS.md — conventions for AI coding agents

This is a static GitHub Pages PWA (QR code generator). Read [README.md](README.md) first, then the guides in `docs/`.

## Commands

```bash
npm install        # once
npm run build      # tsc: src/ -> static/js/ (output is committed)
npm test           # node --test tests/*.test.ts (runs TS via type stripping)
npm run typecheck  # strict tsc --noEmit
```

All three gates must pass before committing. CI additionally fails if `static/js/` drifts from `src/` (`git diff --exit-code -- static/js`).

## Non-negotiables

1. **`static/js/` is build output.** Change `src/` and rebuild; never edit compiled files.
2. **`src/payloads.ts` stays pure** — no DOM, no vendor imports, no TS-only *runtime* syntax (enums, namespaces, parameter properties). Node runs it directly for tests via type stripping.
3. **`src/vendor/qrcodegen.ts` is vendored unmodified** (Project Nayuki, MIT). It is a global-script namespace (`qrcodegen.QrCode`), loaded as a classic deferred script before the app module. Update only by re-downloading a pinned upstream commit; record the SHA in the commit message.
4. **Bump `CACHE_NAME` in `service-worker.js`** whenever any precached asset changes, or returning visitors keep stale files.
5. **Design tokens live in `:root` in `static/style.css`** (Cornerstone Blueprint §5.2). Components must consume tokens, not raw colours.
6. **Never persist secrets.** WiFi passwords are excluded from localStorage (`NEVER_PERSIST` in `src/main.ts`); keep it that way for any new sensitive field.
7. **No CDN/runtime third-party dependencies.** The app is fully self-hosted so it works offline as a PWA.

## Architecture in one paragraph

`src/main.ts` renders a schema-driven form (`FIELDS`/`TYPES`) for nine QR types, calls the pure `buildQrPayload()` from `src/payloads.ts` for encoding + validation, renders the result as inline SVG from the vendored module grid (`qrcodegen.QrCode.encodeText`), and offers PNG/SVG/clipboard/print exports. State (type, field values, options, hint dismissal) persists to `localStorage` under `qrcg.state.v1`.

## Testing

Add tests to `tests/payloads.test.ts` (or a new `tests/*.test.ts`) using `node:test` + `node:assert/strict`, importing `../src/<module>.ts` with the explicit `.ts` extension. UI code is not unit-tested; verify changes in a browser (static server + dev tools) and check keyboard navigation and the reduced-motion media query.

## Commit style

Conventional-commit prefixes (`feat:`, `fix:`, `chore:`, `docs:`, `ci:`, `test:`), imperative mood, body explains *why*. Do not push unless explicitly asked.