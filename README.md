# Kostenschätzung – Dokumenten-Assistent (Minol)

Interaktives Tool zur Kostenschätzung für den dokumentenbasierten Assistenten.
Per Regler lassen sich Nutzung und Datenmenge einstellen und ein Sprachmodell
wählen – die geschätzten Kosten werden in Echtzeit berechnet. Die Voreinstellung
entspricht exakt den Eckdaten des Angebots (Stand Mai 2026).

## Nutzung

`index.html` im Browser öffnen – keine Installation, kein Build nötig.
Das asuno-Logo (`asuno_logo.jpeg`) liegt daneben und wird im Header eingebunden.

## Eingabefaktoren (Regler)

- Anzahl Nutzer
- Anfragen / Nutzer / Tag
- Arbeitstage / Monat
- Anzahl Dokumente
- Ø Seiten / Dokument
- Sprachmodell: **GPT-5 mini** (gewählt), Gemini 2.5 Flash, GPT-5.5 (Flaggschiff)

## Ausgabe

- Laufende Kosten / Monat (groß) + einmalige OCR-Kosten
- Aufschlüsselung der Infrastruktur (Datenbank, Hosting, Speicher, Monitoring) + API
- Modellvergleich der Gesamtkosten bei aktuellen Einstellungen
- Aufklappbare Methodik & Annahmen

## Rechenmodell

Verankert an den Angebots-Eckdaten (44.000 Anfragen/Monat, 3.000 Seiten, 55 € Infrastruktur):

- **API** skaliert linear mit den Anfragen/Monat (Raten je 1.000 Anfragen aus den
  Modellpreisen abgeleitet).
- **Infrastruktur** = fixer Grundanteil + variabler Anteil. Datenbank & Speicher
  skalieren leicht unterlinear mit der Seitenzahl (`Faktor^0,85`), Hosting & Monitoring
  linear mit den Anfragen. Reale DB-/Storage-Listenpreise sind eher linear; die
  Skaleneffekte im kleinen Bereich deckt bereits der fixe Grundanteil ab.
- **OCR (einmalig)** skaliert proportional mit der Gesamtseitenzahl (≈ 5 € / 3.000 Seiten).

Der Degressions-Exponent ist in `index.html` über `const PAGE_EXP` einstellbar
(1,0 = rein linear, 0,85 = aktuell, < 0,85 = stärkere Degression).

## Tests

`test_logic.mjs` spiegelt die Rechenlogik und prüft Baseline-Reproduktion,
Modellvergleich, Monotonie, Slider-Extreme und Unterlinearität:

```bash
node test_logic.mjs
```

## Hinweis

Die geschätzten Kosten können je nach realer Token-Nutzung, Dokumentgrößen,
Nutzungsverhalten und gewähltem Infrastruktur-Setup abweichen. Schätzung auf Basis
veröffentlichter Preise (Stand Mai 2026). Die Infrastruktur ist anbieterunabhängig.
