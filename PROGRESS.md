# Übergabe an Sol Mittel

## Hier fortsetzen

**Nächste Aufgabe 1A · Meldungsfarben mit Testdaten belegen.** Lies [PLAN §1](PLAN.md) und [TESTING](TESTING.md). Verwende den simulierten Transport aus test_actuator.py als Ausgangspunkt für einen kleinen Browser-Test. Lege zwei Meldungszeilen mit unterschiedlichen Farbwerten und eine Zeile ohne Farbwert an. Prüfe in der gerenderten Tabelle die tatsächlich eingefärbte Zelle und die unveränderten Nachbarzellen. Nutze die Originalvorlage lokal als Referenz für Vordergrund oder Hintergrund. Prüfe insbesondere, ob die Voreinstellung rowTextColor für nColor zur Vorlage passt. Fehler gezielt korrigieren, Auswahl und Live-Wechsel wiederholen. Danach 1B, 1C und 1D.

Suche in web/studio.js nach `plcColor`, `tableColorFields`, `table` und `refreshBindings`. Der aktuelle Code maskiert auf 24 Bit. Bytefolge und Alpha sind noch unbestätigt. Beim Scrollen auf eine Schleife aus Neuzeichnen, Wiederherstellen der Position und erneuter Abfrage achten.

## Stand beim Modellwechsel

- Lokaler Branch codex/twinvis-studio. Basis beafaec mit vollständigem PLAN. Lokaler Zwischenstand **4889641** sichert sechs bereits bearbeitete Produktdateien inklusive web/widgets.js. Die Übergabedokumentation folgt separat. Kein Push in diesem Übergabeschritt. Auf demselben lokalen Branch weiterarbeiten.
- Nutzerwunsch für diese Übergabe war die Entwicklung zu pausieren. Erst beim nächsten Entwicklungsauftrag weiter implementieren. Reihenfolge gemäß [ROADMAP](ROADMAP.md) von 1 bis 5, anschließend A1–A4 abschließen. Zugehörige Regressionstests jeweils sofort mitführen.
- Produktziel bleibt ein frei erstellbares, veröffentlichbares HMI mit allen benötigten Anlagenfunktionen. Die Basis ist vorhanden. Vollständige Funktionsgleichheit ist noch nicht belegt.

| Bereich | Bereits im Code | Wichtigste offene Stelle |
|---|---|---|
| 1 | Farbpfade, Kontrastberechnung, Temperaturanzeige mit Status | Farbvorlagen und fehlende Werte prüfen. Thermostat-Spezialfall ist noch an den importierten Grundriss gekoppelt. |
| 2 | Tasteransicht, Klappnavigation, Drawer, Skalierung ohne bisherigen Runtime-Arbeitsrand | Unabhängige Sichtbarkeit, schmale Geräte und Beschnittwarnung prüfen bzw. ergänzen. Drawer fehlt in operation.project_rules. |
| 3 | Bisheriger HTTPS-Viewer mit Anmeldung und Lesen | Kein neuer Netzwerkdialog, keine Kontenverwaltung und kein LAN-Schreiben. viewer.create kompatibel halten. db.readonly im Frontend und Filter in Viewer gemeinsam behandeln. |
| 4 | 13 Vorlagen, Gauge und Halbkreis, drei Stilnamen, Projekt- und Elementauswahl, JSON-Einzelimport | readWidget akzeptiert Schema 1 mit ID, Name, Version, bekanntem kind und begrenzter config. Noch kein zusammengesetztes Paket. Importierte Vorlagen in settings.tools, Veröffentlichung übernimmt nur settings.theme und Seiten. Versionswechsel und Verlauf prüfen. |
| 5 | Leerseitenhilfe, Variablenauswahl, Zeile, Spalte, Raster und Breitenvorschau | Überspringen speichert derzeit dauerhaft pro Projekt. Wiederanzeige über Seiteneigenschaften. Temporäres Überspringen und Hilfe trennen. Verschachtelte Layouts und Breitenwechsel prüfen. |

## Testbelege für den gesicherten Produktstand

Die beiden Node-Syntaxprüfungen und alle sechs Python-Skripte aus dem Basislauf in TESTING endeten bei der Übergabe mit Exitcode 0. Die Tests liefen vor dem lokalen Sicherungscommit auf demselben Produktcode. Browserläufe für Projekt, Schnittstellen und unabhängigen Aktor waren enthalten. Der Viewer wurde im HTTPS-Basistest geprüft.

Noch ausstehend sind die neuen spezifischen Abnahmen 1–5, Routerintegration, Tablet-Browsertest, reales Zweitgerät, Langzeitbetrieb, vollständiger Anlagenvergleich und Auslieferung. Keine echten SPS-Schreibtests bei dieser Übergabe. `git diff --check beafaec 4889641` meldet eine zusätzliche Leerzeile am Ende von web/style.css. Beim nächsten CSS-Eingriff bereinigen.
