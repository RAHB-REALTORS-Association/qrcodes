# Cornerstone Application Blueprint — compliance

How this application applies the Cornerstone Application Blueprint, and why. This app is a **stateless public utility**: a static, client-only PWA with no accounts, no server, and no stored business data. The blueprint targets authenticated, containerized internal business applications; sections that assume those are marked **N/A** with the reason, and everything else is applied or deliberately adapted.

## Product and principles (§1–§2)

| Section | Status | Notes |
|---|---|---|
| §1 Intended profile | Adapted | Single-purpose public tool instead of a staff workspace. The blueprint's product principles still govern: workflow-first design (§2.1), safe defaults (§2.4), and buildability by the operating organization (§2.5) — a static Pages site with no runtime dependencies is the lowest-operations shape possible. |
| §2.1 Workflow, not database | Applied | The workflow is: pick type → fill fields → export. There is no database because nothing needs persisting server-side. |
| §2.2 Authority vs convenience | N/A | No managed records, no publishing model. |
| §2.3 Drafts vs production | N/A | No content lifecycle. |
| §2.4 Safe defaults | Applied | `https://` auto-added to links; medium error correction preselected; QR foreground fixed to the brand navy with a full 4-module quiet zone; WiFi password never persisted; validation before generation. |
| §2.5 Operable by the organization | Applied | Zero-dependency static deployment; any association IT staff can maintain with `npm` and git. |

## Users, roles, information architecture (§3–§4)

| Section | Status | Notes |
|---|---|---|
| §3 Roles, permissions, bootstrap access | N/A | Public, unauthenticated tool; no user records exist. |
| §4 IA / management navigation / dashboards | N/A | Single workspace; one screen, no navigation tree. |

## Visual design language (§5)

| Section | Status | Notes |
|---|---|---|
| §5.1 Character | Applied | Calm, professional, dense-but-breathing; plain language throughout. |
| §5.2 Design tokens | Applied verbatim | The full `:root` token block is copied unchanged into `static/style.css`; components consume semantic tokens only (no scattered raw colours). Derived tokens (spacing scale, focus ring, soft status tints) extend the block. |
| §5.3 Typography | Applied | System sans stack; 15 px body / 1.5 line-height; ~22 px card headings with slight negative tracking; 12 px labels; uppercase reserved for the two fieldset legends and badges; monospace only for the encoded payload. |
| §5.4 Spacing | Applied | 4 px rhythm via spacing tokens; 32/20 px page padding, 24 px card padding, 20 px grid gap, 16 px field gaps. |
| §5.5 Application shell | **Adapted** | A sticky left sidebar exists to hold navigation; this app has none, so a sidebar would be chrome without function. The navy gradient character is preserved in a sticky navy **top bar** (brand mark + product name + organization name, translucent-white accents). The mobile treatment is a simple reflow (single column) — no drawer needed because there is no menu. |
| §5.6 Branding | Applied | Compact QR mark + product name in the bar (organization named in the page title); GitHub source link as an icon on the right of the bar; favicon, manifest icons, and the in-app mark share the same source artwork. |
| §5.7 Icons | Applied | One coherent stroke-icon family (inline SVG symbols); 17–18 px; every icon is paired with a text label or an accessible name; no emoji or Unicode-as-icon. |
| §5.8 Cards and surfaces | Applied | White cards, 1 px neutral borders, subtle elevation shadow, 14 px radius, on the pale canvas; no nested cards. |
| §5.9 Buttons | Applied | Primary (accent, reserved for the principal export), secondary (white + border), subtle (print); 42 px minimum targets; disabled states; no underlines. |
| §5.10 Tables | N/A | No tabular data. |
| §5.11 Forms | Applied | Visible labels (placeholders are examples only); hints under unusual fields; progressive disclosure via per-type fieldsets; errors reported next to the field with `aria-invalid`/`aria-describedby` plus a status summary; no validation ever blocks anything except generating an invalid code. |
| §5.12 Status and feedback | Applied | Compact semantic badges (neutral/info/success/warning/danger) with text, not colour alone; explicit empty, error, too-large, and ready states; toasts only for transient export confirmations. |
| §5.13 Onboarding information | Applied | Dismissible "How this works" tip; dismissal persisted per browser. |
| §5.14 Dialogs | N/A | No bounded decisions require a dialog; exports are direct actions with toasts. |
| §5.15 Accessibility | Applied | Skip link targeting `<main tabindex="-1">`; landmarks (`header`/`main`/`footer`) and semantic headings; native radio group for the type picker; visible focus; full keyboard access (no drag-and-drop anywhere); icon-only controls carry accessible names; status conveyed via `role="status"` text plus badges; `prefers-reduced-motion` disables transitions; forms wired with labels, hints, and error descriptions; responsive reflow without clipped actions; print stylesheet. |
| §5.16 Dark embedded clients | N/A | The app is not embedded in host-controlled panes. |

## Interaction patterns (§6)

| Section | Status | Notes |
|---|---|---|
| §6.1 Preview the effective result | Applied | The QR renders live as fields change, with a caption stating type, version, module count, and error-correction level, plus the exact encoded payload for transparency — the analogue of "preview what will be received". |
| §6.2 Bulk editing | N/A | One code at a time is the product. |
| §6.3 Destructive actions | N/A | Nothing destructive exists (dismissable tip is reversible by clearing browser storage). |
| §6.4 Scheduling | N/A | No scheduled work. |

## Architecture, security, operations (§7–§13)

| Section | Status | Notes |
|---|---|---|
| §7 Reference architecture | **Material deviation** | No server, database, or container: the blueprint's stack exists to serve authenticated staff workflows over managed data. This app has neither, so the client-only static shape is strictly simpler and removes entire classes of risk (no auth surface, no data breach surface, no runtime patching). All encoding runs client-side via the vendored QR library. |
| §8 Authentication and security boundaries | Applied in spirit | §8.1 browser perimeter is the whole perimeter. §8.4 secrets: none exist — and the one field a user *might* type a secret into (WiFi password) is explicitly never persisted. §8.5 input safety: all payloads are built by pure, unit-tested functions with escaping per spec, and rendered output is SVG built from a module grid (no HTML injection path); there is no user-content relay. **Roadmap:** a strict `Content-Security-Policy` meta tag (currently omitted because `blob:` handling for downloads needs care; the app has no third-party scripts or styles to constrain today). |
| §8.6 Rate limiting | N/A | No server to limit; abuse is not possible beyond normal static hosting. |
| §8.7 Backups | N/A | No data. Source is git; the only state is per-visitor browser storage. |
| §9 Directory/external sync | N/A | No directories or external systems. |
| §10 Microsoft 365 / add-ins | N/A | Not an add-in; not embedded in Outlook/Teams. |
| §11 Observability and audit | N/A (by choice) | No server logs exist. No telemetry is collected — deliberate, for privacy. GitHub Pages provides availability monitoring. |
| §12 Migrations, backup, restore | N/A | No database. |
| §13 Container/deployment model | **Material deviation** | GitHub Pages instead of containers: "build once" holds (committed, CI-verified build output), but there is no runtime to configure. Rationale in §7 above. |

## Release, quality, documentation (§14–§18)

| Section | Status | Notes |
|---|---|---|
| §14 Production release procedure | Adapted | Merge to `master` = deploy. Guardrails: CI (tests + build + build-freshness check), versioned service-worker cache so deploys actually reach returning visitors, and a post-deploy verification checklist in `docs/DEPLOYMENT.md`. |
| §15 Development and quality standard | Applied | Strict TypeScript (`tsc --strict`), pure-logic unit tests (`node --test`, 18 cases covering every builder and escaping rule), vendored dependency pinned to an upstream commit, no runtime dependencies, conventional commits. |
| §16 Documentation and handoff | Applied | README (overview, dev, deploy), `docs/USER_GUIDE.md`, `docs/DEPLOYMENT.md`, this compliance document, and `AGENTS.md` for future AI-assisted maintenance. |
| §17 Anti-patterns | Checked | No mock data or fake states; no premature abstraction; no dependency sprawl (zero runtime deps); no marketing chrome on a utility; errors are specific and actionable, never "something went wrong". |
| §18 Definition of done | Met for this profile | Working production deployment; tests green; docs complete; accessibility pass done; offline operation verified; no TODO stubs shipped. |

## Summary of material deviations

1. **No server/container/database** (§7, §13) — the product is a stateless public utility; a static PWA is the smallest shape that satisfies it.
2. **Top bar instead of sidebar shell** (§5.5) — preserves the navy design language without nav chrome the app doesn't have.
3. **No CSP meta tag yet** (§8.5) — roadmap item; nothing third-party is loaded today, and `blob:` downloads need deliberate handling.

Everything in the blueprint that applies to a client-only static tool has been applied as written.