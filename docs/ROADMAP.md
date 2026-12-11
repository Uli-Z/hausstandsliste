# Hausstandsliste — development roadmap

The canonical prioritized work items and their actual acceptance status are in [WG-PRAXIS-TODO.md](WG-PRAXIS-TODO.md). This roadmap records the current product direction, rather than preserving superseded implementation plans.

## Implemented core

- Single Svelte UI, shared by offline HTML, GitHub Pages (root URL) and manually built PHP release.
- Event-based shared-item ownership, membership changes, relative ownership shares and valuation/depreciation.
- Historical as-of projection and ownership transfers.
- Financial claims and personal communal balances derived from compensated ownership events.
- Independent dated cash/noncash settlement records, partial payments, overpayments and proposals for netting by agreement.
- JSON current project file with embedded compressed `versionHistory`, protected archive encryption and explicit local-download or PHP-upload Save.
- PHP storage with a **single current encrypted file**, technical revision check, exclusive checkout lease, password rotation and optional encrypted email copies.
- Current file-format validation. Unsupported project schemas and obsolete UI/storage implementations have **no compatibility or migration code**.
- CI exercising JS/domain tests, standalone build, PHP lint/build and HTTP API smoke.
- **Q12 implemented:** 50-step session-only Undo/Redo, Ctrl+Z/Ctrl+Y/Ctrl+Shift+Z and unobtrusive header controls, excluded from file archives.
- Real Chromium QA of offline save/import/restore, Undo and concurrent PHP editing (see Browser acceptance QA workflow).

## Current direction

Previously implemented features were manually accepted by the project owner on 11 December 2026. The CLI and guarded manual PHP update are available. The [active backlog](WG-PRAXIS-TODO.md) contains only remaining development work. Independent security review and production-specific checks are distinct from feature acceptance.

**Scope boundary:** No banking, recurring expense tracker, legacy format import, separate server history API, parallel UI variants, or real-time multi-editor merge.
