# TwinVisHMI · Übergabe an Sol Low

## Aktueller Einstieg

### v1.0.0-rc.2 · Lesefreigabe für Tabellen über GVL-Aliase

- Die Runtime berücksichtigt die Arraygrenzen des globalen ADS-Symbols bei qualifizierten Aliasen. Keine zusätzlichen Schreibrechte. Direkte Symbole haben Vorrang.
- Vorher fehlten die Lesepfade einer Logtabelle. Nach der Korrektur blieben bei der Prüfung der dynamischen Arraypfade keine weiteren derartigen Ausfälle. Fünf Aktorbereiche im eigenständigen Viewer mit simulierter SPS getestet, jeweils erstes und letztes Gerät sowie Scrollen bis zur letzten Logzeile.
- Tests für tiefe und gemeinsame Frames, Editorbindungen, Projekttransfer, LAN-Start, Netzwerk, Tabellenfarben sowie Paketstart bestanden. Reale Anlage nicht betätigt. Laufende Runtime zum Aktualisieren neu starten.


### Lokales Referenzprojekt im RC-Editor

- Ein Arbeitsprojekt für die weitere Pflege. Bestehende Stände unverändert. Vier kompakte, reguläre Detail-Frames, positive Sichtbarkeitsvariable, DUT-Ordner und elf verknüpfte Projekttextlisten. Keine produktseitigen Sonderfälle ergänzt.
- Aus leerem Projekt lokal generiert und über die Studio-Oberfläche importiert. Entwurf nach Import identisch. DUT- und Textlistensuche im Editor geprüft. Alle 118 Seiten aufgerufen, 58 Detailkacheln geöffnet, Taster auf beiden Geschossen aus- und eingeblendet. Simulation mit 28 Hauptansichten in zwei Größen, alle 2643 beobachteten Lesepfade freigegeben.
- Offen bleiben der vollständige manuelle Aufbau über die Oberfläche und die Abnahme an der Anlage. Keine echte SPS bedient.


### v1.0.0-rc.1 · Neuaufbau und Abnahme

- Gerätebilder, getrennte Befehle und Rückmeldungen, Ausdrucksauswertung und Leserechte verschachtelter Tabellen erweitert. Altprojekte behalten ihre bisherigen Darstellungsadapter.
- Separates lokales Leerprojekt automatisiert aus den ursprünglichen Quelldaten aufgebaut und wieder importiert. Keine Hausdaten oder Verbindungsprofile im Paket.
- Browserprüfung über 114 Seiten, zwei erwartungsgemäß ausgeblendete Meldungsansichten und 58 angeklickte Kacheln. Desktop und Tablet mit simulierter SPS, 28 Hauptansichten, 2643 beobachtete Lesepfade ohne fehlende Freigabe. Tastendruck, Loslassen, Umschalten, Parameter und Log stichprobenartig geprüft.
- Regressionen für Eigenschaften, gemeinsame und verschachtelte Frames, Eingaben, Instrumente, Tabellenfarben, Netzwerk, Projekttransfer, Runtime-Start, Meldungen, Aktoren und Gebäudetechnik bestanden.
- Vor der stabilen Freigabe fehlen ein vollständiger manueller Nachbau über die Oberfläche, der Funktionsvergleich aller Bedienpfade und die reale Anlagen- und Dauerprüfung. Automatisches Erzeugen aus Quelldaten ersetzt diese Prüfungen nicht.


### v0.2.0 · Windows-Paket

- Gemeinsame Eigenschaften für Temperatur, Position, Navigationsrahmen, Menü, getrennte Registerzustände, Zeitprofile, Statuszellen und Kartenraster. Die importierte Visu nutzt entsprechende Vorgaben. Kompatibilitätslogik für die historische Raum- und Geräteauswahl bleibt erhalten.
- Parameterumbenennung im Formular passt direkte Verweise und Übergaben über Frame- und Registergrenzen an. Der Test aus dem leeren Projekt ändert den Parameter in der mittleren Ebene und bedient drei Geräte über denselben Detail-Frame.
- Erfolgreich getestet mit test_shared_frame, test_properties, test_instruments, test_runtime_input, test_network, test_write, test_lan_start, test_deep_frames, test_project_transfer, test_editor_bindings, test_notifications und test_table_colors. Beide Windows-Starter gebaut und das entpackte Paket auf Loopback ohne Projekt- und ADS-Daten geprüft.
- Vor 1.0 offen bleiben A1–A4 der ROADMAP, insbesondere weitere TwinCAT-Versionen, Dauerbetrieb, der fachliche Funktionsvergleich aller Geräte und ein beobachteter Einsteigertest. Der Aufruf aller Seiteneinträge belegt keine vollständige Übereinstimmung der Schaltfunktionen. Keine produktive ADS-Schaltung.


### Allgemeine Gerätebedienung

- Modusschalter mit frei benanntem numerischem Feld im selben Struct. test_write und test_deep_frames prüfen Lesen, Rücksetzen bei Moduswechsel, unbekannten Wert, Konflikte und Bereichsgrenzen. Nur simulierte Geräte.
- Eigene Detailkacheln und Temperaturanzeige mit drei Rückmeldungen über den Inspektor. Leerprojekt-Test in test_properties.cjs ergänzt.


### Nachbau ab Leerprojekt

- P00/P01 · Lokales Inventar erzeugt. Isolierter Export und Import mit 77 Schnittstellen in Entwurf und Veröffentlichung geprüft. Keine Anlagenabnahme.
- P02/P03 · test_deep_frames.py prüft vier Ebenen, verschachtelte lokale Indizes, Leserechte, Schreibregeln und INPUT-Sperre im übertragenen Projekt. test_editor_bindings.py bestanden.
- P04–P06 · Schalten vor lokalen Aktionen ergänzt. LAN-Eingabedialog mit Grenzprüfung im simulierten Drei-Geräte-Test bestanden. Im leeren Projekt sind vier Ebenen (Startseite, Gruppe, Karte, Detail), die verknüpfte Zeilenauswahl mit Undo, BOOL-Bedingung, Umschalten, bestätigtes Rücklesen und Navigation mit simuliertem ADS getestet. Lokale Schritte werden vor dem Schalten validiert. Beliebige SPS-Befehlsfolgen sind nicht freigegeben.
- P07–P09 · Drei Gerätevorlagen, gemeinsame Komponenten, Positionspfad sowie mitübertragene Layoutvorgaben für Altprojekte. test_properties prüft 22 Vorlagen, 33 Inspektoren, die Referenz auf Desktop und Tablet und den Aufruf von 115 Einträgen in der importierten Kopie. Bestehende Spezialdarstellungen für ältere Projekte bleiben als Kompatibilitätspfad erhalten.
- P10 · Separate lokale Projektkopie mit 15 Ordnerpfaden, 27 expliziten Lichtzuständen und Grundrisstiteln erstellt. Import in temporärem Verzeichnis geprüft. Kein produktives Projekt ersetzt. Alle 70 ST-Zuweisungsfolgen mit den konvertierten lokalen Aktionen nach Normalisierung verglichen. Reihenfolge und Ausdrücke stimmen überein. Das ist keine Live-Abnahme.
- P11/P12 · test_project_transfer, test_deep_frames, test_editor_bindings, test_write, test_network, test_shared_frame, test_instruments, test_runtime_input, test_table_colors und test_properties bestanden im Entwicklungsverlauf. Keine produktive ADS-Verbindung. Für die Vollabnahme fehlen die manuelle Reproduktion aller Hausseiten, die geräteseitige Prüfung und ein beobachteter Einsteigertest. Weitere Arbeit an generischen Bedienkarten, Raum- und Zeitprofilwahl und an der Ablösung der verbleibenden importabhängigen Sonderfälle. Anleitung in GERÄTE.md.


### Nach 0.1.9 · Studio und LAN getrennt starten

- #19 · TwinVis Runtime.exe startet eine gespeicherte LAN-Veröffentlichung ohne Designer. Bei mehreren Projekten erfolgt die Auswahl in der Konsole. Webvisu.cmd bleibt der lokale Browserstart. Alte Startvarianten liegen unter tools/legacy. Das Speichern übernimmt das lokale ADS-Profil und geänderte LAN-Einstellungen. Der Export enthält diese Einstellungen nicht.
- #20 · Datentypen und Textlisten haben getrennte Reiter. Ordnerimport öffnet die betreffenden Baumzweige. DUT-Löschen prüft Verweise. Textlisten werden zeilenweise bearbeitet und aus TcTLO mit numerischen IDs oder JSON eingelesen. Unter Seiten ist der Seiteninhalt direkt erreichbar.
- test_properties.py prüft Ordnerimport mit Suchfilter, Löschen, TcTLO, Ausrichtung, Speichern und Export mit nachgebildetem Dateidialog. test_shared_frame.py prüft die gespeicherten Schreiboptionen sowie die eingebettete Runtime mit simuliertem ADS. test_network.py bestand separat nach einem Timeout beim parallelen HTTPS-Test. test_lan_start.py prüft den separaten Einstieg auf Loopback. Paketstart und test_projects.py bestanden. Keine echte SPS geschaltet.


### Runtime in Webseiten einbetten

Der LAN-Viewer erlaubt die Einbettung allgemein. Der Editor behält seine bisherige Sperre. test_shared_frame.py prüft einen iframe zwischen zwei lokalen Webservern einschließlich zweier Schaltbefehle auf einem simulierten ADS-Ziel. test_viewer.py prüft die HTTP-Sicherheitsrichtlinie. Keine echte SPS geschaltet.

### W01 bis W06 · lokaler Stand nach 0.1.7

[Arbeitsplan und Abnahmekriterien](WERKZEUGE.md) und Bedienwege in README.md. Die Änderungen liegen lokal vor.

- W01 · test_instruments.py prüft vier Messinstrumente, Beschriftungen, Ausrichtung, Leuchtkreis und Fläche. Ein, Aus, fehlende Rückmeldung, ungültige Farbe, Schwarz, negative Farbwerte und Rückkehr der Quelle bestanden.
- W02 · test_properties.py öffnet die Inspektoren aller 33 Grundtypen und fügt alle 19 Vorlagen in einem leeren Projekt ein. Gemeinsame Breite, unterschiedliche Werte, Undo, Redo und individuelle Variablen nach erneutem Öffnen bestanden. Der Test prüft keine vollständige Kombination aller Einzelfelder.
- W03 · 24 Kombinationen aus Größe, Position und Ausrichtung am Rechteck bestanden. Ausgeblendeter Titel erhält Wertformat und Einheit. Separate Flächen für Bild und betitelte Frames. Kleine Gerätegrößen und lange Texte weiterhin pro Anwendung prüfen.
- W04 · Abhängige Aktionsfelder, Werterhalt, Suche und Schnellzugriff auf frei benannter Seite in Edge geprüft. test_projects.py und test_runtime_input.py prüfen Schnittstellen, Arrays, Touch und Seitenwechsel.
- W05 · test_table_colors.py prüft Meldungen und Log nach Wiederverbindung. test_editor_bindings.py prüft veröffentlichte Lesequellen für Farben und Rahmenzustand samt Ablehnung eines ungebundenen Pfads.
- W06 · test_shared_frame.py erstellt im Editor drei Lampen, Aktortabelle, gemeinsamen Detail-Frame, Meldungstabelle, Stunden- und Minuteneingaben, Aktivierung und Diagnosetaster. Lokaler LAN-Viewer mit Speicherziel. Quittierung der zweiten Zeile und Reset jeweils TRUE und FALSE protokolliert. test_building.py, test_write.py und test_project_transfer.py bestanden. Getrennte Fenster und lokale Indizes in test_instruments.py.
- Hausvergleich · Beide Geschosse, Funktionen, Meldungen, EtherCAT und Zeitprogramme in lokaler Vorschau bei 1920 × 1080 und 1024 × 768 geladen. Der Test blockiert Schreibanfragen und prüft das Rendern. Er belegt weder vollständige Funktionsgleichheit aller importierten Seiten noch die Bedienung auf einem physischen Tablet. Keine echte SPS geschaltet.

Nächster Vergleich vor 1.0 · Importierte Dialogaktionen und die genaue Quittierlogik der Anlage einzeln mit dem verwendeten SPS-Vertrag abgleichen. Die neue Tabellenaktion erwartet ein separates BOOL-Befehlsfeld mit 100-ms-Impuls. Die automatische Detailansicht des importierten Grundrisses nutzt noch projektspezifische Zuordnungen. Eigene Seiten verwenden konfigurierbare Kategorien und Aktionen.

### Feinschliff nach 0.1.6

- Typanforderungen stehen im Variablenfeld und im Tooltip. Für Beschriftungen stehen unter Darstellung vier Positionen und der bisherige Standard Automatisch zur Wahl. Lange Seitennamen werden gekürzt. Im Reitermenü lassen sich alle, andere oder rechts liegende Seiten schließen und offene Seiten direkt auswählen.
- Die Freigabe für Funktionstasten entfiel bisher, weil Taster und Drehschalter auf dasselbe BOOL schreiben. Der Import und die Projektregeln erkennen jetzt das wechselseitig gesperrte Paar. Der Server liest vor dem Schalten den aktuellen Modus und erlaubt das Loslassen auch nach Moduswechsel. Die lokale Prüfung ergab 20 konkrete Funktionsbindungen einschließlich des gemeldeten Falls.
- Bestanden sind test_write.py mit simuliertem ADS und die Edge-Tests instruments, projects, shared_frame und runtime_input. Beschriftungspositionen wurden an einer Lampe geprüft. Keine echte SPS geschaltet. Offen bleiben der Gerätetest der Funktionstasten mit neuer ADS-Sitzung und die Sichtprüfung weiterer Elementgrößen.

**Nächster Schritt Referenzfälle aus der Hausvisu einzeln abnehmen.** Priorität haben die importierten Tabellenaktionen für Quittierung und Dialoge sowie Zeitprogramme und Diagnose. Die erweiterte synthetische Kette aus leerem Projekt ist erneut vollständig durchgelaufen. Einzelbelege und verbleibende Grenzen stehen unten.

## Laufender Stand H00 und H01

- H00 Basisprüfung erfolgreich. test_editor_bindings, test_instruments, test_projects, test_actuator und test_project_transfer jeweils Exitcode 0. Die lokale Matrix unter data/abnahme-hmi.md erfasst die vorhandenen Definitionen. Einzelabgleich und Ausgangs-Reproduktion am alten Stand stehen noch aus. Der Editor hatte im gelesenen Code nur den SPS-Variablenbaum und importierte lokale Schlüssel.
- H01 begonnen. Neue lokale Variablen erhalten stabile Referenzen. Variablenliste, Typprüfung für Startwerte, Bearbeitung, Löschschutz, Verlauf und veröffentlichte Definition ergänzt. Edge bestätigt das Anlegen von Auswahl als INT mit Startwert 1 sowie den veröffentlichten Snapshot. Die vollständige H01-Abnahme steht aus. Insbesondere veröffentlichte dynamische Arraygrenzen prüfen, bevor lokale Indizes Schreibziele steuern.
- H01 Erweiterung · Im Edge-Test setzt eine Tabellenzeile den lokalen Index. Die Arrayanzeige wechselt von Zeile 1 zu Zeile 2. Ein gleichzeitig geöffnetes Runtime-Fenster bleibt bei Zeile 1. test_project_transfer prüft den Erhalt der Deklaration und des symbolischen Indexes beim Export und Import. Die ADS-Testdaten kamen aus einer Browser-Fixture. Die LAN-Freigabe für Arraypfade muss unabhängig gegen die veröffentlichten Grenzen geprüft werden.
- H02 begonnen · Aktionsliste im Inspektor mit lokalem Ziel, Konstante oder Variable, Invertieren, Navigation, Reihenfolge und Entfernen. Laufzeit prüft alle Schritte vor Übernahme der lokalen Änderungen. Im Edge-Test stellt eine konfigurierte Aktion den Index von 2 auf 0, das zweite Fenster bleibt bei 1. test_instruments, test_project_transfer und test_editor_bindings bestanden. test_runtime_input und test_actuator melden erfolgreiche Eingabe- und Aktorabläufe. H03 bis H08 bleiben offen.

- H01 und H02 · Der erweiterte Edge-Test im neu angelegten Projekt ist erfolgreich. Nach Anlegen der lokalen INT-Variable greifen Undo/Redo und erneutes Laden. Zwei Fenster behalten getrennte Indizes. Eine Folge setzt einen Wert und öffnet die Zielseite. Eine Folge mit ungültigem INT lässt Wert und Seite unverändert. Projekttransfer bestanden. Ein separater Test für die LAN-Leseregel bestätigt den Zugriff auf die sichtbaren Tabellenzeilen und die Sperre außerhalb der Grenzen. Vollständiger LAN-Browsertest und einheitlicher Editorweg für dynamische Frame-Pfade stehen aus.
- H03 · Seitenmenü mit Kategorien, BOOL-Rückmeldung und Verweis auf die Aktionsfolge eines Elements derselben Seite ergänzt. Edge bestätigt sichtbare Rückmeldung, Navigation und das Wiederverwenden derselben Aktion über Schaltfläche und Menü. Belege in test_instruments.py, test_editor_bindings.py und test_project_transfer.py, alle Exitcode 0. Der Drei-Geräte-Fall mit parametrischem Detail-Frame, Grenzen und Breitenwechsel bleibt offen. H04 bis H08 stehen aus.

- H03 · test_shared_frame.py und test_shared_frame.cjs. Projekt und Geräteseite im Edge-Editor neu erstellt. Drei durch eine lokale Auswahl gesteuerte Instanzen derselben Detailseite sind an die festen Arrayelemente 1, 2 und 3 gebunden. Der lokal konfigurierte HTTP-Viewer zeigt Zuluft, Abluft und Umluft nacheinander. Der Test schaltet nur Gerät 2. Die ADS-Fixture bestätigt [False, True, False]. Exitcode 0. Der Test läuft auf Loopback. Prüfung über ein physisches Zweitgerät und die Variante mit einer einzigen dynamisch indizierten Instanz bleiben offen.
- H04 begonnen · Ein Editor für vorhandene Tabellenspalten unterstützt Feldwahl, Titel, Reihenfolge und Entfernen. Die Spalten verwenden weiterhin das bestehende Bindungsformat. test_instruments prüft Hinzufügen, Titel und Reihenfolge an einer publizierten Logtabelle aus dem leeren Projekt. Noch offen sind Zellvorlagen, Eingabewerkzeuge je Zelle und die entsprechenden Berechtigungstests.

### Neue Nachweise H04 bis H08

- H04 · Zahleneingabe je Tabellenzeile, BOOL-Leuchte und Dezimaldarstellung ergänzt. Edge schreibt 35 in den Sollwert von Gerät 3, verwirft 41 in der Zelle und erhält HTTP 400 bei direktem Schreibzugriff über dem konfigurierten Maximum 40. Die Werte der Geräte 1 und 2 bleiben unverändert. Frei platzierbare Zellelemente, Sortierung und die speziellen importierten Dialog- und Befehlsaktionen stehen aus.
- H05 · Projekttextlisten lassen sich auch einer Anzeigespalte zuweisen. Ein gemeinsamer Eintrag erscheint im LAN-Browser in Status, Auswahlliste und Tabellenwert. Ordnerpfad und Suche über den Datentypfilter ergänzt. Die Oberfläche zeigt den Ordnerpfad als Text. Ein verschachtelter Textlistenbaum bleibt offen.
- H06 · Polygonpunkte können auf der Entwurfsfläche gezogen, über den Inspektor ergänzt oder entfernt werden. Edge prüft Ziehen und Undo. Verschachtelte Gruppierung hält die innere Gruppe beim Auflösen der äußeren Gruppe zusammen. Gruppenbewegung und Skalierung über verschiedene Zoomstufen sowie der Einstieg in die innere Ebene und Sperren bleiben gesondert abzunehmen.
- H07 · Installierte Paketversionen sind pro Frame wählbar. Bei identischer Schnittstelle bleiben Verdrahtungen erhalten. Edge prüft Wechsel von 1.0.0 auf 1.1.0 und Rückkehr. Vorschau zeigt Versionen, Maße und Elementtypen. Mehrseitige Pakete, mitgelieferte DUTs und die Migration geänderter Schnittstellen stehen aus.
- H08 · Der erweiterte Browserlauf test_shared_frame mit simuliertem ADS und Loopback-LAN ist bestanden. Ebenfalls erfolgreich waren test_editor_bindings, test_project_transfer, test_instruments, test_table_colors, test_runtime_input und test_network. Der Abgleich mit der lokalen Referenz erfasst 115 Seiten, 1179 Elemente, 20 Tabellen und 68 importierte Zellvorlagen. Die Matrix unter data/ hält Zellen und Aktionsmerkmale lokal fest. Der Produktvergleich pro Bedienfall und Tests am physischen Zweitgerät bleiben offen. Die vollständige H08-Abnahme ist damit noch nicht erreicht.

### Durchgehender Test und Restumfang

- H03 · Ein einziger Detail-Frame bindet ein Array über einen lokalen INT-Index. Die drei Geräte wurden im veröffentlichten HMI aufgerufen und die Freigabe am simulierten zweiten Gerät verifiziert. Lese- und Schreibregeln erweitern solche Bindungen nur für deklarierte INT- und DINT-Variablen und einen katalogisierten eindimensionalen Arraystamm. Für weitere Arrayformen fehlen Abnahmen. Viewer-Test auf Loopback. Physisches Tablet und LAN-Zweitgerät offen.
- H04 · Spalteneditor und BOOL-Umschalter pro Zeile. Die Auswahl der Detailansicht bleibt bei einem Klick auf den Zellschalter unverändert. Zwei Betätigungen erzeugen genau zwei Schreibvorgänge am richtigen Symbol. Zugriff auf Zeile 4 scheitert im Viewer mit HTTP 403. Weitere Zellwerkzeuge, frei gestaltbare Zellvorlagen und Sortierung stehen aus.
- H05 · Gemeinsame Projekttextlisten mit stabiler ID, Eingabeprüfung und Schutz vor Löschen verwendeter Listen. Auswahl und Statusanzeige wurden mit -1, 0 und 20 in der veröffentlichten HMI geprüft. Ordner, Suche und Textlisten in Tabellen bleiben offen.
- H06 · Freie Polygonpunkte als Prozentkoordinaten im Inspektor und Elementgruppen auf einer Ebene. Edge prüft Polygonpunkte, gruppierte Auswahl, Auflösen und Undo sowie die veröffentlichte Form. Gemeinsames Ziehen und Skalieren sind implementiert. Deren Browser-Abnahme, verschachtelte Gruppen und direkte Punktbearbeitung auf der Fläche stehen aus.
- H07 · Schema 2 für deklarative Werkzeugpakete mit einer Frame-Seite und vorhandenen DUTs. Import mit Zusammenfassung, typisierten Parametern, Maßeprüfung und Wiederverwendung einer Seite je Paketversion. Zwei Instanzen im Edge-Test binden jeweils eigene Werte. Mehrseitige Pakete, mitgelieferte DUTs, Vorschau von Versionsunterschieden, Upgrade und Rückkehr sowie Zeitprogramme und Servicefälle stehen aus.
- H08 · test_shared_frame.py baut die HMI im leeren Projekt auf, veröffentlicht sie, prüft sie im HTTP-Viewer, überträgt die Veröffentlichung und öffnet das übertragene Projekt erneut. Exitcode 0. Die lokale Referenzmatrix ist noch nicht vollständig abgearbeitet. Reale ADS-Ziele, Langzeitbetrieb und zweites Gerät bleiben getrennte Abnahmen.

- Regression H08 · Alle 15 Skripte mit Exitcode 0. test_shared_frame, test_instruments, test_projects, test_actuator, test_notifications, test_merge, test_write, test_viewer, test_editor_bindings, test_routes, test_building, test_table_colors, test_project_transfer, test_runtime_input und test_network. Der aktualisierte dynamische Detail-Frame lief zusätzlich separat erfolgreich. Syntaxprüfungen und git diff --check erfolgreich.

- Basis mit simuliertem ADS. Geräte- und Anlagenprüfungen stehen aus.

Reihenfolge H00 Bestandsaufnahme → H01 lokale Variablen → H02 Aktionen → H03 Schnellzugriff → H04 Tabellen → H05 Textlisten → H06 Grafiken und Gruppen → H07 Werkzeugpakete 4F und Restfälle → H08 Abnahme. Fortschritt hier nach jedem Paket ersetzen. Frühere Einträge weiter unten sind historisch.

## Nachprüfung nach 0.1.5 · Issues 11–15

Die neun Tests test_editor_bindings, test_routes, test_projects, test_instruments, test_actuator, test_building, test_runtime_input, test_table_colors und test_project_transfer liefen erfolgreich. Edge prüft im neuen Projekt auch Größenänderung, ausgeblendeten Zustand, dynamische Texte und die drei ergänzten Grundelemente. ADS-Ziele waren simuliert. Die vier TwinCAT-2-Ports sind im Editor und Backend zugelassen. Symbolupload, Lesen und Schreiben auf einem realen TwinCAT-2-Ziel bleiben als Gerätetest offen.

### Aufbau ohne Import

Der lokale Vergleich der Elementtypen mit dem Werkzeugkatalog und der Laufzeit ergibt noch keine vollständige Funktionsgleichheit. Der Katalog bietet jetzt auch Array-Verlauf, Kippschalter und Potentiometer (als Schieberegler). Abgerundete Rechtecke entstehen über den Eckradius. Freie Polygone und echte Elementgruppen sind als eigenständige Werkzeuge offen. Eine Gruppenbox ersetzt keine gemeinsame Transformation.

Vor der vollständigen Abnahme folgende Aufgaben in einem leeren Projekt ohne spezielle Seiten- oder Variablennamen prüfen und umsetzen.

1. Schnellzugriff mit frei zugeordneten Kategorien, Status, Detail-Frame und Rückkehr. In studio.js hängen floorOverview, quickControls und Teile von paint an Importkonventionen.
2. Lokale Variablen und geordnete Aktionen im Inspektor anlegen. Mit einer Betätigung Index setzen und Detailansicht öffnen. applyLocalActions wertet importierte Folgen aus, der Inspektor bietet bisher eine Einzelaktion.
3. Zellvorlagen für Tabellen frei anlegen und bearbeiten. Eigene Textlisten, Statusfarben und Schaltflächen je Zeile mit korrektem Index testen. Vorhandene importierte Zellen auswählen zu können reicht dafür nicht.
4. Danach als eigenständiges Projekt exportieren, neu importieren und im LAN mit simulierten Werten gegen die Referenzabläufe prüfen. Die bestehende Planung 4F bleibt erhalten.

## Früherer Einstieg vor dem Nachbauvergleich

**4F · Werkzeugpakete, jetzt Teil von H07.** Den bisherigen Import einzelner Vorlagen um zusammengesetzte Komponenten, typisierte Parameter und DUT-Abhängigkeiten erweitern. Validierung, Vorschau, Versionswechsel und Rückkehr zur vorherigen Version abnehmen. Geräteabnahmen zu 1 bis 3 sowie Leuchtrückmeldung und Tasterabbruch auf einem Touchgerät separat führen. Abnahmekriterien stehen in [PLAN](PLAN.md), [ROADMAP](ROADMAP.md) und [TESTING](TESTING.md).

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
