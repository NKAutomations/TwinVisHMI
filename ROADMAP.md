# Arbeitspakete für TwinVis

[PLAN.md](PLAN.md) bleibt vollständig gültig, einschließlich aller Tabellen und Abnahmekriterien. Diese Liste zerlegt die Arbeit in prüfbare Schritte. Die erste Ziffer entspricht dem Abschnitt im Plan. Ausgangsstand und aktuelle Priorität stehen in [PROGRESS.md](PROGRESS.md). „Begonnen“ bedeutet, dass Code vorhanden ist und die Abnahme aussteht.

## 1 · Zustände und Lesbarkeit

| ID | Stand | Aufgabe und Nachweis |
|---|---|---|
| 1A | Browser geprüft | Synthetische Tabelle mit nColor und dwFarbe, Zellzuordnung und Nullwert. Schwarz, Rot, Gelb, Cyan, Grün und fehlende Farbe gemäß Vorlage. Quittierung am Original noch abnehmen. |
| 1B | Browser geprüft | Log mit dwTextColor und dwBackgroundColor. Scrollen, Zeilenwechsel, Live-Update und Wiederverbindung ohne Sprung. Teiltransparenz, Geräte und LAN nach 3B prüfen. |
| 1C | Browser geprüft | Allgemeines Thermostat-Werkzeug mit Temperatur und optionaler Rückmeldung. EG und OG mit Heizkreis-Frame und direktem Messwert am Original vergleichen. |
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
| 3A | Browser geprüft | Lokale Einstellungen pro Projekt. Adresse, Port, Netz, Transport, Anmeldung, Start/Stopp, aktive URL mit Kopieren. Zweites physisches Gerät ausstehend. |
| 3B | Testziel geprüft | Ableitung von Lesepfaden aus der Veröffentlichung, inklusive verschachtelter Frames und Tabellen. Sonderausdrücke und importierte Seiten separat abnehmen. |
| 3C | Browser geprüft | HTTPS mit eigenen Konten, Passwortwechsel, Deaktivierung und Rollen Anzeigen/Bedienen. Netz, Host und Origin werden am Viewer geprüft. |
| 3D | Testziel geprüft | Explizite Bedienfreigabe, Rücklesen, Indexgrenzen, Abbruch beim Taster und Rollenprüfung. Langzeitbetrieb, automatische ADS-Wiederverbindung, Zweitgerät und vollständige importierte Funktionsabnahme stehen aus. |

## 4 · Werkzeuge und Designs

| ID | Stand | Aufgabe und Nachweis |
|---|---|---|
| 4A | Teilweise geprüft | Vorschaukacheln, Suche, Klick und Ziehen. Passende Werkzeuge für aufgelöste Variablentypen, inklusive Tabelle aus Struktur-Array. Gemeinsame Anzeige von Pflichtbindung und optionalen Rückmeldungen offen. |
| 4B | Teilweise geprüft | BOOL/ENUM-Statusfeld, ausstehender Schreibbefehl und fehlende Rückmeldung sichtbar. Getrennte Leuchtrückmeldung und Tasterabbruch auf einem Touchgerät abnehmen. |
| 4C | Browser geprüft | Rundinstrument, Halbkreis, Balken und Füllstand mit bearbeitbaren Skalen, Farbzonen und fester oder gebundener Sollwertmarke. Tests aus einem neuen, veröffentlichten Projekt. |
| 4D | Testziel geprüft | Thermostat, Jalousie, Live-Trend, Logtabelle, Register, Seitenmenü und Klapppanel in eigenen HMI-Projekten. Zweitgerät und Anlagenvergleich bleiben offen. |
| 4E | Browser geprüft | Modern, Classic und Retro global oder pro Element. Projektstil rückgängig machen und wiederholen. Lokale Ausnahme, Skala und Bindung in der veröffentlichten Runtime geprüft. |
| 4F | Begonnen | Einzelvorlage zu deklarativem Paket erweitern. Manifest und Beispieldatei dokumentieren. Vorschau, stabile ID, Version, Kategorie, Hilfe, DUTs, Parameter, Richtungen, Vorgaben, Elemente und Frames. Konflikte und Abhängigkeiten prüfen, atomar importieren. Version fixieren, Update vorab anzeigen, zurückrollen. Visueller Werkzeugbaukasten erst später. |

## 5 · Einstieg und responsive Seiten

| ID | Stand | Aufgabe und Nachweis |
|---|---|---|
| 5A | Begonnen | Einführung überspringen, separat dauerhaft ausblenden und über Hilfe erneut öffnen. Direkter Einstieg jederzeit möglich. Projektbaum, Ordner für Seiten, Frames und DUTs, Position im Projekt, DUT-Vorlagen und verstellbare Bereiche auf Verständlichkeit prüfen. |
| 5B | Begonnen | Zeile, Spalte, Raster, Breitenwechsel und verschachtelte Container. Fester Grundriss im flexiblen Bereich. Freie Breite, Tablet, Smartphone. Reihenfolge editierbar, Bindungen gemeinsam, Wechsel zurück verlustfrei. |
| 5C | Offen | Gemeinsame Darstellung von Designer und Runtime, gezielte Live-Aktualisierung, Importsonderregeln durch Eigenschaften ersetzen. Fünf-Minuten-Test mit und ohne Hilfe, Wiederveröffentlichung eines Altprojekts. |

Die konkrete Reihenfolge für A3 und 5C steht in [SOL_LOW.md](SOL_LOW.md). Aktuelles Paket siehe [PROGRESS.md](PROGRESS.md).

## Fortlaufende Abnahme aus „Bisheriger Entwicklungsstand“ im PLAN

- **A1 Typen und Frames** · Online-Typen auf weiteren Runtime-Versionen und Sondertypen prüfen. IEC-Varianten, Konstantenausdrücke, DUT-Versionen und Konflikte erweitern. Typ, Richtung, Pflichtparameter und Umbenennungen bis zum Unterfeld prüfen. Neuaufbau mit zwei DUTs gemäß TESTING.
- **A2 Betrieb** · Zyklus und Notifications, Rückfall, Last, Mehrfachzugriff, Protokollierung und Wiederanlauf im Langzeittest. Anlagenspezifische Schaltwirkung und Ausfallverhalten gesondert abnehmen.
- **A3 Vollständigkeit** · Originalseiten einzeln gegen Geometrie, Farben, Aktionen, Indexwahl und Sonderfälle vergleichen. Nach dem unabhängigen Aktorbeispiel Zeitprogramme, Mehrfachaktionen, Service-Dialoge und Diagnose aus leerem Projekt aufbauen. Lokale Vergleichsliste ausschließlich unter data/ führen.
- **A4 Auslieferung** · EXE, Webvisu ohne Editor, LAN und Paket aus sauberer Installation prüfen. Hilfe für alle Werkzeuge mit Eingängen, Bedienung und Fehlerzuständen. Keine privaten Daten ins Paket.
