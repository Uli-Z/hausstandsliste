# Hausstandsliste — open development tasks

Updated: 11 December 2026.

Previously implemented features were manually accepted by the project owner. Historical requirements and test records remain available in Git history.

## P0 — residual value during redistribution (Q73)

- [ ] Verify the reported residual-value discrepancy against a reproducible case. The shared valuation already uses the effective date for both preview and claims. A timezone-dependent calendar-day calculation was corrected, and regression tests were added for depreciated items, minimum residual values, zero-value items, compensated and uncompensated transfers, historical editing and timezone independence. A second reproducible discrepancy was fixed: item cards omitted monetary changes for owners whose unit counts stayed constant when the denominator changed. These passive effects are now displayed separately and reconcile with the full preview. Regression coverage uses a depreciated EUR 90 item. The original user dataset was not available; confirmation against that case remains outstanding.

No P1 development tasks are currently planned.

See [AGENTS.md](../AGENTS.md) for development rules. Write new documentation and task descriptions in English.
