# Übergabe an Sol Mittel

## Nachprüfung nach 0.1.5 · Issues 11–15

Die neun Tests test_editor_bindings, test_routes, test_projects, test_instruments, test_actuator, test_building, test_runtime_input, test_table_colors und test_project_transfer liefen erfolgreich. Edge prüft im neuen Projekt auch Größenänderung, ausgeblendeten Zustand, dynamische Texte und die drei ergänzten Grundelemente. ADS-Ziele waren simuliert. Die vier TwinCAT-2-Ports sind im Editor und Backend zugelassen. Symbolupload, Lesen und Schreiben auf einem realen TwinCAT-2-Ziel bleiben als Gerätetest offen.

### Aufbau ohne Import

Der lokale Vergleich der Elementtypen mit dem Werkzeugkatalog und der Laufzeit ergibt noch keine vollständige Funktionsgleichheit. Der Katalog bietet jetzt auch Array-Verlauf, Kippschalter und Potentiometer (als Schieberegler). Abgerundete Rechtecke entstehen über den Eckradius. Freie Polygone und echte Elementgruppen sind als eigenständige Werkzeuge offen. Eine Gruppenbox ersetzt keine gemeinsame Transformation.

Vor der vollständigen Abnahme folgende Aufgaben in einem leeren Projekt ohne spezielle Seiten- oder Variablennamen prüfen und umsetzen.

1. Schnellzugriff mit frei zugeordneten Kategorien, Status, Detail-Frame und Rückkehr. In studio.js hängen floorOverview, quickControls und Teile von paint an Importkonventionen.
2. Lokale Variablen und geordnete Aktionen im Inspektor anlegen. Mit einer Betätigung Index setzen und Detailansicht öffnen. applyLocalActions wertet importierte Folgen aus, der Inspektor bietet bisher eine Einzelaktion.
3. Zellvorlagen für Tabellen frei anlegen und bearbeiten. Eigene Textlisten, Statusfarben und Schaltflächen je Zeile mit korrektem Index testen. Vorhandene importierte Zellen auswählen zu können reicht dafür nicht.
4. Danach als eigenständiges Projekt exportieren, neu importieren und im LAN mit simulierten Werten gegen die Referenzabläufe prüfen. Die bestehende Planung 4F bleibt erhalten.

## Hier fortsetzen

**Nächste Aufgabe 4F · Werkzeugpakete.** Den bisherigen Import einzelner Vorlagen um zusammengesetzte Komponenten, typisierte Parameter und DUT-Abhängigkeiten erweitern. Validierung, Vorschau, Versionswechsel und Rückkehr zur vorherigen Version abnehmen. Geräteabnahmen zu 1 bis 3 sowie Leuchtrückmeldung und Tasterabbruch auf einem Touchgerät separat führen. Abnahmekriterien stehen in [PLAN](PLAN.md), [ROADMAP](ROADMAP.md) und [TESTING](TESTING.md).

## Release 0.1.0

- VERSION steuert Paketnamen, Launcher-Dateiversion und Versionsausgabe. Die README enthält Schnellstart, ADS-Inbetriebnahme, LAN-Betrieb und Update-Anleitung. Änderungen und Grenzen stehen im Changelog.
- Das portable Windows-Paket enthält eine leere Installation mit Runtime und Python. Der Starttest aus der Entpackung prüft unter anderem Editor, Werkzeugmodul und Netzwerkdialog. Die Anlage und alle Betriebsdaten bleiben lokal.

## Patch 0.1.2 · TwinCAT-Pfade und Routen

- Gemeinsame Erkennung für Routenmanager, StaticRoutes.xml, TcXaeMgmt und x64-ADS-DLL. Sie berücksichtigt registrierte Pfade und Standardinstallationen für 4024 und 4026.
- Routenanlage verwendet die verfügbaren Beckhoff-Parameter. Wenn der lokale Cmdlet-Aufruf ohne Zugangsdaten nicht unterstützt wird, öffnet TwinVis den Routenmanager und zeigt die weiteren Schritte.
- Tests verwenden temporäre Installationspfade, ein simuliertes PowerShell-Cmdlet und den isolierten ADS-Routertest. Der zweite Rechner muss separat abgenommen werden.

## Patch 0.1.1

- Reproduziert mit 0.1.0. Das Neuzeichnen nach einem ADS-Update hat die Elemente zwischen Drücken und Loslassen ersetzt. Die Runtime wartet jetzt mit dem Neuzeichnen, bis der Browser die Eingabe abgeschlossen hat.
- Beim Seitenwechsel bleibt das Ziel sofort sichtbar und bedienbar. Der Ladehinweis fängt keine Eingaben ab. Der Browser-Test prüft Maus, Touch, Zeilenauswahl, Schaltanforderung und zügige Navigation bei wartender ADS-Antwort.

## Gebäude, Trend und Designs

- **4D** · Trend aus einem numerischen ADS-Wert mit 10 bis 3600 Sekunden Zeitfenster, begrenztem Puffer und sichtbaren Lücken. Er läuft pro Browsersitzung und zeichnet während der Anzeige auf. Keinen persistenten Historian voraussetzen.
- **4D** · Jalousie mit optionaler Position, Fahrt- und Störmeldung sowie separaten BOOL-Befehlen für Auf, Ab und Stopp. Jeder belegte Befehl erzeugt einen 100-ms-Impuls. Der Thermostat bietet eine optionale numerische Sollwertvariable mit Grenzen, Schrittweite, Schreiben und Rücklesen. Das neue Projekt prüft die Werteänderung, die Ablehnung eines Werts außerhalb der Grenzen sowie Impuls und Rücknahme am isolierten ADS-Ziel.
- **4D** · Seitenmenü mit frei beschrifteten Zielen. Klapppanel unterstützt Griff oben oder unten und den gespeicherten Anfangszustand.
- **4E** · Projektstil lässt sich rückgängig machen und wiederholen. Die lokal gewählte Designfamilie bleibt vom Projektstil unabhängig. Unabhängige Werkzeugversionen und deren Aktualisierung gehören zu 4F.
- **Prüfungen** · test_building.py und test_instruments.py bestanden nach den Änderungen. Letzterer prüft zusätzlich Seitenmenü, unteren Panelgriff, Anfangszustand und Classic-Instanz im globalen Retro-Design. Weitere Browserläufe prüften Tabellenfarben, Netzwerk, Aktoren, Projekte und den HTTPS-Viewer. Der vorhandene Desktop-Hintergrundprozess konnte wegen der automatischen Ausführungsprüfung nicht neu gestartet werden. Ein regulärer Neustart lädt Studio-Protokoll 3 und die erweiterten ADS-Regeln.

## Windows-Start, Instrumente und Navigation

- **EXE-Start** · Der alte lokale Python-Hintergrundprozess lieferte widgets.js mit HTTP 404. Neuer Server gestartet und Bedienbarkeit am echten lokalen Editor in Edge geprüft. Der Launcher erkennt künftig das Studio-Protokoll eines laufenden Servers und meldet veraltete Versionen. Das Testskript prüft beide Starteinstufungen auf Loopback.
- **4C** · Tachometer, Halbkreis, Balken und Füllstand haben eine gemeinsame Skala mit editierbarer Grundfarbe, bis zu zwölf Farbzonen, Istwert und optionaler fester oder gebundener Sollwertanzeige. Speichern, Publikation, Wiederöffnen, Null, fehlende Werte und beide Skalenüberschreitungen in einem über den Editor angelegten Projekt geprüft. Der bisherige importierte Meter360-Typ behält seine Darstellung.
- **4D** · Logtabelle als Vorlage mit getrennten SPS-Feldern für Text und Hintergrund. Register lassen sich im Editor anlegen, benennen, entfernen und einzeln verdrahten. Wechsel zwischen zwei Unterseiten in der veröffentlichten Runtime geprüft. Verbleibende Werkzeuge stehen oben unter der nächsten Aufgabe.
- **Regression** · test_instruments.py, test_table_colors.py, test_network.py, test_actuator.py, test_projects.py und der HTTPS-Browsertest aus test_viewer.py bestanden. Die abschließende Instrumentenprüfung umfasst zusätzlich exakt Minimum, Null und Maximum. Der Browser-Test mit der lokal gestarteten EXE öffnete die Werkzeugbibliothek ohne JavaScript-Fehler.

## Netzwerk und Werkzeugbibliothek

- **3A** · Unter Runtime → Netzwerk pro Projekt IP, Subnetz, Port und HTTP/HTTPS speichern und die veröffentlichte Runtime starten oder stoppen. Die aktuelle URL, Revision, Zugangsmethode und ADS-Rechte erscheinen im Editor. Den gestarteten Stand behält die Runtime auch bei erneuter Veröffentlichung bis zum Neustart. Tablet.cmd behält seinen bisherigen HTTPS-Lesepfad.
- **3B** · Der Editorstart leitet die ADS-Lesepfade aus der veröffentlichten HMI ab und verwendet die aktuelle SPS-Verbindung oder ein lokal gespeichertes Ziel. Getestet sind Tabellenfelder einschließlich Farbspalte und gültigem Zeilenbereich, verschachtelte Parameter, dynamische Indizes und zwei Clients. Weitere Sonderausdrücke und importierte Seiten mit dynamisch erzeugten Widgets einzeln abnehmen. Der Altstart über Tablet.cmd nutzt weiter die explizite Leseliste.
- **3C** · Eigene HTTPS-Konten mit Anzeigen/Bedienen, Kennwortwechsel und Deaktivierung. Lokaler PBKDF2-HMAC-SHA256-Speicher. Passwortwechsel, Rollenfreigabe und Deaktivierung sind während der Laufzeit geprüft. Netzwerk, Host und bei ADS-Anfragen Origin werden serverseitig geprüft.
- **3D** · „Bedienen erlauben“ aktiviert freigegebene Aktionen der gestarteten Veröffentlichung am ausgewählten ADS-Ziel. Lokale Einzelfreigaben werden nicht übernommen. Browser und Gateway-Tests decken lesende Rolle, schreibende Rolle, Rücklesen, gesperrte Pfade, Indexgrenzen und Rücknahme eines Tasters ohne Loslass-Anfrage ab. Ausstehend sind ein zweites physisches LAN-Gerät, der vollständige Vergleich aller importierten Aktionen und der automatische Wiederanlauf nach Verlust der ADS-Verbindung.
- **4A** · Werkzeugkacheln mit Vorschau, Suche nach Name und Kategorie sowie passende Vorschläge beim Ablegen einer Variablen. Ein eindimensionales Struktur-Array erzeugt eine Tabelle mit dem erkannten Indexbereich und skalaren Spalten. Tachometer und Array-Ziehen im Editor geprüft. Die gemeinsame Anzeige von Pflichtbindung und optionalen Rückmeldungen ist noch offen.
- **4B** · Statusfeld für BOOL und ENUM mit editierbaren Statustexten. Ausgewählte ENUM-Namen können als Teil des Elements in die Veröffentlichung übernommen werden. Schalter zeigen ausstehende Schreibbestätigung zusätzlich zur tatsächlichen Rückmeldung. Für fehlende Werte erscheint ein eigener Zustand.

**Prüfungen dieses LAN-Ausbaus** · Browser mit temporären Projekten, simulierter ADS-Transport, isoliertes Ziel am lokalen TwinCAT-Router und Paketsmoke-Test aus einer frischen Entpackung. Die bisherigen HTTPS-Tablet-Tests liefen im Browser in Hoch- und Querformat. Haus-SPS und Windows-Firewall wurden bei diesem Ausbau nicht verändert.

## Fortschritt seit der Übergabe

- **1A und 1B** · Meldungshintergrund aus nColor, Historienhintergrund aus dwFarbe, Logtext und -hintergrund aus dwTextColor und dwBackgroundColor. Produktionsnaher Browser-Test unterscheidet Null, ausstehende und fehlende Werte und prüft Schwarz, Rot, Gelb, Cyan und Grün. Tabellen melden nur sichtbare Zeilen und die Nachbarzeilen als Lesepfade an. Auswahl, Scrollposition und Wiederkehr nach Leseabbruch sind geprüft. Die lokale Referenz verwendet sowohl 00RRGGBB als auch FFRRGGBB für deckende Farben. Zwischenwerte des oberen Bytes sind noch zu prüfen. LAN-Freigaben folgen in 3B.
- **1C** · Werkzeug Thermostat aus „Gebäude“ mit Istwert und drei frei bindbaren BOOL-Rückmeldungen. Der importierte Heizkreis und die direkt gebundene Temperatur teilen die Darstellung. Browser-Test für Null, fehlende Temperatur und Statuswechsel am synthetischen Ziel. Live-Vergleich EG und OG ausstehend. Die optionale Sollwertbedienung bleibt Teil von 4D.
- **1D** · Gemeinsame Schriftstufen für zusätzliche Beschriftungen, Messwerte und Überschriften in der Haus-Runtime. Die eigenen Messwert-Werkzeuge verwenden weiterhin ihre editierbare Schriftgröße. Kontrast und Typografie über alle Designs und bestehenden Seiten noch abnehmen.
- **2A** · Auf schmalen Bildschirmen sitzt der Schnellzugriff unten. Der Tasterbereich ersetzt die Aktoransicht. Die ausgewählte Aktoransicht kehrt beim Schließen zurück. Im Browser bei 390 × 844 mit Zeigerbewegung am Griff geprüft. Reales Tablet, Touch und unabhängige Grundriss-Sichtbarkeit noch prüfen.
- **2B** · Drawer wird bei veröffentlichten Schaltregeln wie ein Frame traversiert. Browser-Test klappt per Tastatur zu und auf, schreibt aus dem Panel und liest die Rückmeldung am simulierten Ziel. Navigation und Wischgesten auf Geräten prüfen.
- **2C** · Beschnitt bei „Ausfüllen“ ist in der Vorschau sichtbar. Die Warnung wurde in Vorschau und veröffentlichter Runtime geprüft. Bei 1280 × 800 liegt der Canvas randlos am Viewport. Gerätevergleich und Sonderformate stehen aus.

**Tests dieses Entwicklungsstands** · Node-Syntax, test_table_colors.py, test_projects.py, test_actuator.py, test_viewer.py, test_write.py, test_notifications.py und test_merge.py bestanden im Entwicklungsdurchlauf. Die neuen Tests verwenden synthetische Antworten oder das vorhandene simulierte ADS-Ziel.

## Historischer Stand beim Modellwechsel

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
