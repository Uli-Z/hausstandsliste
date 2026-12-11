# Hausstandsliste — offene Aufgaben

Stand: 11.12.2026 · master

Alle bisherigen manuellen Abnahmen sind laut Projektverantwortlichem abgeschlossen. Bereits implementierte Funktionen und reine Abnahmeaufgaben werden nicht länger als offene To-dos geführt.

Verbindliche Entwicklungsregeln: [AGENTS.md](../AGENTS.md). Frühere Anforderungen, Entscheidungen und Testnachweise bleiben bei Bedarf im [historischen Detailstand](https://github.com/Uli-Z/hausstandsliste/blob/cff1c014cf6654cb4f40aebacb794786ad65a6a/docs/WG-PRAXIS-TODO.md) nachvollziehbar.

## P0 — Fehler

- [ ] **Q73 · Restwert bei Umverteilung fehlerhaft (Nutzerbefund 10.12.2026).** Mit synthetischem Fall reproduzieren und Ursache ermitteln. Stichtagsrestwert nach Abschreibung, Vorschau, gespeicherte Umverteilung und Ledger abgleichen. Centgenaue Summen, historische Stichtage, entschädigte/unentgeltliche Übertragung und unveränderte bestehende Zahlungen prüfen.

## P1 — Weiterentwicklung

- [ ] **Q26 · Weitergehende Mehrpersonenoperationen bei Anteilsübertragungen.** Vorhandene Einzel- und Sammelaktionen sowie gezielte Gegenstandsauswahl sind implementiert; zusätzlicher Funktionsumfang nur nach konkretem Bedarf.

Neue Aufgaben mit stabiler ID, konkretem Ziel und erforderlichen Tests ergänzen. Keine historischen Statusprotokolle in dieser Datei sammeln. Manuelle Nutzerabnahme und automatisierte Testergebnisse getrennt und wahrheitsgemäß behandeln.
