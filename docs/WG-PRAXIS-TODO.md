# Hausstandsliste — open development tasks

Updated: 11 December 2026.

Previously implemented features were manually accepted by the project owner. Historical requirements and test records remain available in Git history.

## P0 — residual value during redistribution (Q73)

- [ ] Verify the reported residual-value discrepancy against a reproducible case. The shared valuation already uses the effective date for both preview and claims. A timezone-dependent calendar-day calculation was corrected, and regression tests were added for depreciated items, minimum residual values, zero-value items, compensated and uncompensated transfers, historical editing and timezone independence. A second reproducible discrepancy was fixed: item cards omitted monetary changes for owners whose unit counts stayed constant when the denominator changed. These passive effects are now displayed separately and reconcile with the full preview. Regression coverage uses a depreciated EUR 90 item. The original user dataset was not available; confirmation against that case remains outstanding.

No P1 development tasks are currently planned.

See [AGENTS.md](../AGENTS.md) for development rules. Write new documentation and task descriptions in English.

## Q74 — ownership history and personal value evolution

Implemented initial read-only historical detail projection and full-width item/person timelines. Show absolute share units over the total, percentages as secondary information, and cent-exact before/after ownership values; include passive value changes, purchase funding, and item departures. The personal chart compares the original purchase-price allocation of holdings at each date with their depreciated value. Financial-only events can be hidden; no claims chart. Existing file schema and financial event semantics are unchanged.

Remaining development: verify the new build and focused browser interactions, optimize chart sampling for large histories, expose chart event navigation and complete the ownership reconciliation presentation. Keep documentation in English.
