# Arbeitspakete für TwinVis

[PLAN.md](PLAN.md) bleibt vollständig gültig, einschließlich aller Tabellen und Abnahmekriterien. Diese Liste zerlegt die Arbeit in prüfbare Schritte. Die erste Ziffer entspricht dem Abschnitt im Plan. Ausgangsstand und aktuelle Priorität stehen in [PROGRESS.md](PROGRESS.md). „Begonnen“ bedeutet, dass Code vorhanden ist und die Abnahme aussteht.

## 1 · Zustände und Lesbarkeit

| ID | Stand | Aufgabe und Nachweis |
|---|---|---|
| 1A | Begonnen | Meldungen zuerst. Synthetische Tabelle mit nColor und dwFarbe, Zellzuordnung und Nullwert prüfen. Schwarz, Rot, Gelb, Cyan, Grün und fehlende Farbe gemäß Vorlage. Nur die vorgesehene Zelle ändern. Auswahl, Hover, Zeit und Quittierung erhalten. |
| 1B | Begonnen | Log mit dwTextColor und dwBackgroundColor. Bytefolge und Alpha mit Referenz abgleichen. Scrollen, Zeilenwechsel, Seitenwechsel, Live-Update und Wiederverbindung ohne Sprung oder falsche Altwerte. Nur relevante Lesepfade aktualisieren. LAN nach 3B erneut prüfen. |
| 1C | Begonnen | EG und OG mit Heizkreis-Frame und direktem Messwert vergleichen. Temperatur groß und einheitlich, Boost, Antriebsbewegung, Fehler, fehlende Daten unterscheidbar. Optionales ausblenden. Als allgemeines Element unter 4D verfügbar machen. |
| 1D | Begonnen | Gemeinsame editierbare Schriftstufen, aktive Kopfanzeigen und Zustandsfelder mit lesbarem Vordergrund. Normaltext möglichst 4,5 zu 1. Alle Designs prüfen. |

## 2 · Fläche und Bedienung

| ID | Stand | Aufgabe und Nachweis |
|---|---|---|
| 2A | Begonnen | Übersicht, gewählter Aktor mit Namen und Taster im gemeinsamen Bereich. Auswahl merken. Grundriss-Symbole unabhängig einblenden. Auf schmalen Geräten verschiebbares Blatt unten. Keine verdeckten Trefferflächen. |
| 2B | Begonnen | Griff, Taste, Tastatur, Wischen, kurze Animation und reduzierte Bewegung für Navigation und allgemeines Klapppanel. Scrollen und Taster dürfen keine Geste auslösen. Backend für Drawer analog Frame prüfen, inklusive Eingangsparametern und Abbruch. Vor 3B abschließen. |
| 2C | Begonnen | Randfreie Runtime bei gleichem Format. Einpassen, Ausfüllen mit Beschnittvorschau und Warnung für Bedienelemente, Originalgröße und optional 5B. Grundriss proportional, Platz für Bedienfelder nutzen. Geräteprüfung nach TESTING. |

## 3 · LAN und Rechte

| ID | Stand | Aufgabe und Nachweis |
|---|---|---|
| 3A | Offen | Lokale Einstellungen pro Veröffentlichung unter Runtime → Netzwerk. Adresse, Port, Netz, Transport, Anmeldung, Rolle, Start/Stopp, aktive URL mit Kopieren. Bestehendes HTTPS mit Anmeldung und Lesen erhalten. HTTP oder HTTPS ohne Anmeldung ausdrücklich wählbar. Gemeinsame Rechte klar anzeigen. |
| 3B | Offen | Lesepfade aus veröffentlichter Seite einschließlich verschachtelter Frames, Tabellen, Farbfelder und Sichtbarkeit ableiten. Nur zum Ziel passende Profile. Entwurf, Typkatalog und Verwaltung getrennt halten. Erlaubte und gesperrte Pfade mit zwei Clients testen. |
| 3C | Offen | HTTPS mit eigenen lokalen Konten, Passwortwechsel, Deaktivierung und Rollen Anzeigen/Bedienen. Etablierte Passwort-Hashfunktion. Keine Passwörter über HTTP. Netz, Host und Origin prüfen. Sitzungen nach Rechtewechsel neu bewerten. |
| 3D | Offen | Bedienen nach expliziter Betriebsfreigabe auch ohne Konto im gewählten LAN. Nur veröffentlichte Aktionen über Gateway. Ziel, Typ, Index, Bereich, Tasterrücknahme und konkurrierende Clients prüfen. Gelöschte Importaktionen und lokale Einzelfreigaben dürfen keine zusätzlichen LAN-Rechte erzeugen. Danach Gerätetest und README. |

## 4 · Werkzeuge und Designs

| ID | Stand | Aufgabe und Nachweis |
|---|---|---|
| 4A | Begonnen | Kategorien, Suche, Vorschaukacheln, Hilfe, Klick und Ziehen. Variablen nach aufgelöstem Typ zuordnen. Pflichtfelder, optionale Rückmeldung, Einheit und Zustandsvorschau zeigen. Unpassende Zuordnung erklären. |
| 4B | Begonnen | Dreh- und Wippschalter, Druck- und Leuchttaster, Signallampe und BOOL/ENUM-Statusfeld. Befehl und Rückmeldung getrennt. Unbekannt, ausstehend und Aus erkennbar. Taster bei Fokus- oder Verbindungsverlust prüfen. |
| 4C | Begonnen | Rundinstrument, Halbkreis, Balken und Füllstand. Grenzen, Einheit, Dezimalstellen, frei wählbare Farbzonen und optionale Sollwertmarke. Ungültig, Null, Grenzwert und Überlauf testen. |
| 4D | Teilweise | Parametrierbare Thermostat- und Jalousiebausteine, Meldungstabelle, Log, Trend, Register, Seitenmenü, Drawer mit Richtung und Anfangszustand. Jedes Werkzeug aus leerem Projekt gemäß Bindungstabelle in PLAN testen und dokumentieren. |
| 4E | Begonnen | Modern, Classic, Retro global oder pro Element. Schrift, Abstand, Farbe und Instrumente. Lokale Ausnahme, Skala und Bindung nach Stilwechsel, Undo, Neuladen und Veröffentlichung erhalten. |
| 4F | Begonnen | Einzelvorlage zu deklarativem Paket erweitern. Manifest und Beispieldatei dokumentieren. Vorschau, stabile ID, Version, Kategorie, Hilfe, DUTs, Parameter, Richtungen, Vorgaben, Elemente und Frames. Konflikte und Abhängigkeiten prüfen, atomar importieren. Version fixieren, Update vorab anzeigen, zurückrollen. Visueller Werkzeugbaukasten erst später. |

## 5 · Einstieg und responsive Seiten

| ID | Stand | Aufgabe und Nachweis |
|---|---|---|
| 5A | Begonnen | Einführung überspringen, separat dauerhaft ausblenden und über Hilfe erneut öffnen. Direkter Einstieg jederzeit möglich. Projektbaum, Ordner für Seiten, Frames und DUTs, Position im Projekt, DUT-Vorlagen und verstellbare Bereiche auf Verständlichkeit prüfen. |
| 5B | Begonnen | Zeile, Spalte, Raster, Breitenwechsel und verschachtelte Container. Fester Grundriss im flexiblen Bereich. Freie Breite, Tablet, Smartphone. Reihenfolge editierbar, Bindungen gemeinsam, Wechsel zurück verlustfrei. |
| 5C | Offen | Gemeinsame Darstellung von Designer und Runtime, gezielte Live-Aktualisierung, Importsonderregeln durch Eigenschaften ersetzen. Fünf-Minuten-Test mit und ohne Hilfe, Wiederveröffentlichung eines Altprojekts. |

## Fortlaufende Abnahme aus „Bisheriger Entwicklungsstand“ im PLAN

- **A1 Typen und Frames** · Online-Typen auf weiteren Runtime-Versionen und Sondertypen prüfen. IEC-Varianten, Konstantenausdrücke, DUT-Versionen und Konflikte erweitern. Typ, Richtung, Pflichtparameter und Umbenennungen bis zum Unterfeld prüfen. Neuaufbau mit zwei DUTs gemäß TESTING.
- **A2 Betrieb** · Zyklus und Notifications, Rückfall, Last, Mehrfachzugriff, Protokollierung und Wiederanlauf im Langzeittest. Anlagenspezifische Schaltwirkung und Ausfallverhalten gesondert abnehmen.
- **A3 Vollständigkeit** · Originalseiten einzeln gegen Geometrie, Farben, Aktionen, Indexwahl und Sonderfälle vergleichen. Nach dem unabhängigen Aktorbeispiel Zeitprogramme, Mehrfachaktionen, Service-Dialoge und Diagnose aus leerem Projekt aufbauen. Lokale Vergleichsliste ausschließlich unter data/ führen.
- **A4 Auslieferung** · EXE, Webvisu ohne Editor, LAN und Paket aus sauberer Installation prüfen. Hilfe für alle Werkzeuge mit Eingängen, Bedienung und Fehlerzuständen. Keine privaten Daten ins Paket.
