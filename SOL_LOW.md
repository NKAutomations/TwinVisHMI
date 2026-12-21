# TwinVisHMI mit Sol Low weiterentwickeln

## Arbeitsweise

Ziel ist ein allgemeiner Designer. Eine neue Person soll die Funktionen des Referenzprojekts aus einem leeren Projekt über die Oberfläche aufbauen können. Die private Anlage dient als lokaler Vergleich. Dieser Leitfaden ergänzt A3 und 5C der ROADMAP. Die Reihenfolge ist eine Empfehlung nach technischen Abhängigkeiten. H00 ist der erste Auftrag. Alle H-Pakete sind bei Übergabe ungeprüft.

1. Im Projektordner arbeiten. Lies AGENTS.md und den Kopf von PROGRESS.md bis zum ersten historischen Eintrag. Prüfe git status -sb und git log -1 --oneline. Grundlage dieser Anleitung ist 37efa01. Neuere Änderungen erhalten.
2. Lies nur das aktuelle H-Paket mit dem untenstehenden Befehl, die passende Roadmapzeile und relevante Funktionen. Suche nach Funktionsnamen, Zeilennummern ändern sich. Prüfe vor jedem Paket, was schon funktioniert. Vermeide vollständige Ausgaben von studio.js, Projektdateien und Testlogs.
3. Reproduziere die Lücke, ergänze einen Test, ändere die kleinste zusammenhängende Funktion und führe den Test erneut aus. Prüfe auch Altprojekte. Ein fehlschlagender Test bleibt sichtbar. Keine Wartezeit erhöhen, um einen Fehler zu verdecken.
4. Aktualisiere nach jedem Paket oben in PROGRESS.md den aktuellen Einstieg und füge einen kurzen Nachweis an. Bei einem Gesamtauftrag direkt weiterarbeiten. Ist ein Gerät nicht verfügbar, Geräteprüfung offen markieren und unabhängige Arbeiten fortsetzen. Nur bei echter Blockade oder ausdrücklich angefordertem Halt unterbrechen.
5. Dokumentiere neue Bedienwege im README und Änderungen unter Unveröffentlicht im CHANGELOG. Bei neuer Datei prüfen, ob package_studio.py sie mitliefert und server.py sowie viewer.py sie ausliefern. Kein Release, Push, Issue-Abschluss oder Live-Schalten allein aufgrund dieser Übergabe.

~~~powershell
$paket = 'H00'
$teile = (Get-Content -Raw -Encoding utf8 SOL_LOW.md) -split '(?m)(?=^## H[0-9]{2} )'
$teile | Where-Object { $_.StartsWith("## $paket ") }
~~~

## Entwicklungs- und Testregeln

- Browser, EXE, bestehende Formate, optionale Einführung und feste Koordinaten erhalten. Neue Eigenschaften optional mit dokumentierten Standardwerten anlegen. Ein altes Projekt ohne diese Felder darf sein Verhalten nicht ändern. Kein Umbau des gesamten Renderers.
- Projektdefinition, Entwurf, veröffentlichte Version und flüchtige Werte unterscheiden. Änderungen am Entwurf erreichen Runtime und LAN erst mit Veröffentlichung. Alte Veröffentlichungen müssen weiterhin starten. Anonyme LAN-Rechte bleiben wie vom Betreiber eingestellt.
- Datenflüsse in web/studio.js verfolgen. add, inspect und field erzeugen Eigenschaften, snapshot und rememberEdit verwalten Änderungen, saveProject speichert. resolve, valueAt, paint, interaction und table benutzen sie. Auch Vorschau, Veröffentlichung, projects.py, server.py, viewer.py, read_scope.PublishedReads und operation.project_rules prüfen. Nur die tatsächlich betroffenen Pfade ändern.
- Testbasis in test_instruments.py und test_instruments.cjs für Playwright mit Edge und leerem Projekt. Für ADS-Simulation test_actuator.py und test_building.py lesen. Temporärer Ordner, Loopback, freier Port und garantierter Shutdown. Keine echten ADS-Routen, produktiven Schreibvorgänge oder Änderungen am laufenden Studio. Testdaten nur erfunden. Keine privaten Daten in Screenshots, Diffs, Paketen oder Git.
- Geprüfte Projekte im Browser über Neu erstellen. Erlaubt sind simulierte SPS-Daten und künstliche DUT-Dateien. Kein vorbereiteter Seitenbaum, keine internen Objektmanipulationen als Beweis der Bedienbarkeit. Tests über sichtbare Steuerelemente, stabile accessible names und echte Klicks. Auf beobachtbare Zustände warten. Browserfehler und fehlgeschlagene Requests prüfen.
- Pro Paket Syntax und passende Tests ausführen. Beispiel für PowerShell im Projektordner. Die Variable tests auf den jeweiligen Fall anpassen. Für die Schlussabnahme zusätzlich den Basislauf in TESTING.md ausführen.

~~~powershell
$env:NODE_PATH = (Resolve-Path "$(Split-Path (Get-Command node).Source)/../node_modules").Path
$env:PYTHONPATH = (Get-Location).Path
Remove-Item Env:TWINVIS_BROWSER_TEST -ErrorAction SilentlyContinue
foreach ($file in 'web/studio.js','web/widgets.js') {
    node --check $file
    if ($LASTEXITCODE) { throw $file }
}
$tests = 'test_editor_bindings','test_instruments'
foreach ($name in $tests) {
    & .runtime/python.exe -X utf8 "$name.py"
    if ($LASTEXITCODE) { throw $name }
}
git diff --check
~~~

Fortschrittseintrag pro Paket mit Datum, ID, geänderten Dateien, reproduziertem Fehler, Ergebnis, Testnamen und Exitcodes, offenen Geräteprüfungen und nächstem konkreten Arbeitsschritt. Bei Abbruch auch letzten Fehler und kleinstes Reproduktionsbeispiel nennen. Die erste Zeile unter „Aktueller Einstieg“ immer ersetzen.

## H00 · Nachweisplan und Ausgangszustand

A3, PLAN Abschnitt Abnahmetest für den Neuaufbau. Kein Produktumbau in diesem Schritt.

1. Basis mit test_editor_bindings, test_instruments, test_projects, test_actuator und test_project_transfer messen. Prüfen, ob das simulierte Ziel aktiv ist. Fehler getrennt als Umgebung, bestehender Produktfehler oder neue Regression einordnen.
2. Prüfe lokal, welche Version verglichen wird. data/project.json ist die importierte Basis. Änderungen und Veröffentlichungen getrennt über vorhandene Ladewege einbeziehen. Die letzte Basiszählung von 115 Seiten, 1179 Elementen und 24 Typen ist ein Anhaltspunkt. Seitenzahl allein ist kein Abnahmekriterium.
3. Vor dem Anlegen mit git check-ignore data/abnahme-hmi.md prüfen. Nur lokal eine Matrix führen. Eine Zeile pro Seite und Bedienfall mit Referenz, Element, Eingabe, Indexquelle, Rückmeldung, Ergebnis, Editorweg, Status, Test und Rest. Statuswerte sind ungeprüft, nur importiert, teilweise, aus Neuaufbau belegt und Gerät offen. Wiederholte Frames einmal ausführlich testen und alle unterschiedlichen Parameterbelegungen zuordnen.
4. Suche in web/studio.js nach homeautomation, Grundriss, floorOverview, quickControls, applyLocalActions, tableOwner, localPaths, db.lists und props. Ordne jeder Sonderregel ein allgemeines Gegenstück oder eine Lücke zu. Prüfe ebenso Lese- und Schreibregeln. Keine echten Daten ausgeben.
5. Lege als erstes reproduzierbares Beispiel in einem temporären Projekt eine Seite „Maschinen“ an. Versuche über die UI eine lokale ganze Zahl „Auswahl“ mit Startwert 1 zu deklarieren. Dokumentiere die erste Lücke. Wenn bereits möglich, prüfe Speichern, Publizieren und Verwendung als Arrayindex. H01 daran anschließen.

Fertig bei nachvollziehbarer Matrix, Basisbefund und erstem reproduzierten Fall. Fehlen private Dateien, synthetischen Test fortsetzen und Anlagenvergleich offen lassen.

## H01 · Lokale HMI-Variablen deklarieren

A3. Zuerst wiederverwendbare Datenbasis für Aktionen und Tabellen. Beispielprojekt „Werkstatt“ mit Seite „Maschinen“, Auswahl INT 1, DetailsOffen BOOL FALSE und Titel STRING „Station“. Alle Namen sind Testdaten.

1. Untersuche settings, saveProject, Veröffentlichung, projects.export_project und Import. Prüfe, welche Einstellungen bisher in den Snapshot gelangen. Lege eine optionale Liste typisierter Deklarationen mit stabiler ID, Anzeigename, Typ und Anfangswert an. Vorschlag für Referenzen ist ein reservierter Namensraum außerhalb gültiger ADS-Pfade. Prüfe ihn in Parser, resolve und Indexauflösung vor Festlegung. Bestehende symbolische lokale Schlüssel behalten.
2. Links unter Variablen die Bereiche „HMI lokal“ und „SPS“ unterscheiden. Neu, bearbeiten, suchen und löschen. Startwert passend zum Typ eingeben. BOOL, INT, DINT, REAL und STRING als erste Auswahl. Leerzeichen, doppelte Namen unabhängig von Großschreibung, ungültige Zahlen, Überlauf und falsche Typen verständlich melden. Keine stille Umwandlung von FALSE in wahr.
3. Im Bindungsbrowser lokale Werte auch ohne ADS anbieten. Der Anzeigename darf umbenannt werden, ohne Referenzen zu verlieren. Bei Löschen Verwendungen in Seiten, Frames, Tabellen und Aktionen zeigen. Abbruch lässt alles unverändert. Rückgängig und Wiederholen schließen Deklarationen ein.
4. Definitionen mit Entwurf, Veröffentlichung und Projekttransfer übernehmen. Laufende Werte nur im jeweiligen Runtime-Fenster halten. Beim Start initialisieren, beim Seitenwechsel und Neuzeichnen behalten. Zwei Browserfenster müssen verschiedene Auswahlen haben können. Alte Veröffentlichung bleibt bis zur erneuten Freigabe gleich.
5. valueAt, localSet, resolve und Bedingungen prüfen. Lokale Referenzen nie als ADS-Abfrage oder Schreibziel senden. Unbekannte Referenz als Fehler anzeigen. Keine stillschweigende Weiterleitung an die SPS.

Abnahme mit neuem Browserfall test_local_hmi.py und .cjs, Namen sind Vorschläge. Deklarieren, an Text binden, ändern, Undo/Redo, speichern, neu laden, veröffentlichen, zweites Fenster, exportieren und reimportieren. Requests auf unerwünschte lokale Pfade prüfen. Zusätzlich test_projects, test_editor_bindings, test_project_transfer.

## H02 · Aktionen und lokale Auswahl

A3. Bestehendes Format localActions mit Paaren aus Pfad und Ausdruck und die bisherigen Einzelaktionen erhalten. interaction enthält frühe Rückgaben. Keine zweite Klickbehandlung neben einem bestehenden Schaltbefehl installieren.

1. Unter Verhalten eine optionale Aktionsliste mit Hinzufügen, Quelle, Ziel, Entfernen und Reihenfolge anbieten. Einfache Einzelaktion bleibt der kurze Standardweg. Erste Aktionen sind lokalen Wert setzen, BOOL invertieren, Index übernehmen und Seite öffnen. Bei Bedarf vorhandene freigegebene Schaltaktionen über denselben Dispatcher nutzen. Keine frei ausführbaren Skripte.
2. Quelle als Konstante, Variable, Frameparameter oder Tabellenindex wählen. Typ und Bereich vor Ausführung prüfen. Bestehende importierte Aktionen mit ihrer bisherigen Auswertungsreihenfolge ausführen. Für neue Folgen die lokale Änderung zunächst in einer Arbeitskopie berechnen. Folgeaktionen sehen die vorherigen Ergebnisse. Bei Fehler keine halbe lokale Auswahl. Navigation zuletzt, einmal neu zeichnen.
3. Bei echten ADS-Befehlen bestehende Freigaben, Rückmeldung und Fehlerbehandlung bewahren. Bereits gesendete Befehle sind nicht rückgängig zu machen. Kein automatischer Wiederholversuch, kein zweiter Schreibbefehl durch Touch und Click. Tasterfreigabe nach Abbruch beibehalten.
4. Im Beispiel zwei Schaltflächen anlegen. Ein Klick setzt Auswahl auf 2 oder 3 und öffnet Details. Der Zurück-Button schließt die Ansicht und erhält den Index. Falschen Typ, fehlendes Ziel, Mehrfachbetätigung und Seitenwechsel während Datenaktualisierung testen.

Abnahme über H01-Browserfall plus test_runtime_input, test_actuator und test_write. Pro Geste genau ein erwarteter Vorgang. In der lokalen Auswahl null SPS-Schreibzugriffe.

## H03 · Parametrierbare Detailansicht und Schnellzugriff

A3 und 5C. H01 und H02 verwenden. floorOverview und quickControls zuerst als Referenz lesen. Ihre Sonderfälle für bestehende Importe erhalten.

1. Leere Frame-Seite „Detail“ mit innen deklarierter Schnittstelle anlegen. Synthetische Struktur mit Name, Istzustand, Fehler und Befehl verwenden. Name als Beschriftung, Lampe für Rückmeldung und Schalter für Befehl. INPUT nur lesen, IN_OUT für schreibbare Parameter. Prüfen, ob die aktuelle Typprüfung verschachtelte und dynamisch indizierte Pfade akzeptiert.
2. Außen Demo.Motoren[Auswahl] über den Variablenbrowser verknüpfen. Unter- und Obergrenze prüfen. Unbekannter Index verhindert Bedienung. Bei Wechsel keine alte Rückmeldung dem neuen Gerät zuordnen. In read_scope.py und operation.py begrenzte gültige Elemente prüfen, keine pauschale Arrayfreigabe.
3. Einen allgemeinen Schnellzugriff als konfigurierbares Werkzeug oder wiederverwendbaren Frame ergänzen. Eigenschaften für Titel, Kategorien, Reihenfolge, Einträge, Symbol, Beschriftung, Rückmeldung, Auswahlwert, Detailziel und Rückkehr. Keine Auswertung von Namenspräfixen in neuen Projekten. Aktiver Eintrag hat Text und sichtbaren Zustand.
4. Grundrisssymbol und Listeneintrag müssen dieselbe Aktion nutzen. Liste scrollt unabhängig. Alternative Tasteransicht bekommt eigenen Platz. Bei enger Breite unterhalb oder als aufklappbare Fläche anzeigen. Navigation bleibt erreichbar. Keine Überlagerung, keine versteckten aktiven Klickflächen.
5. Vorschau und Runtime aus derselben Definition erzeugen. Tablet quer, schmale Breite und Desktop prüfen. Nach Umbenennen von Kategorie, Seite und Frame weiterhin korrekte Auswahl. Gegenprobe ohne Verbindung und bei verzögerten Antworten.

Abnahme mit zwei Kategorien, drei Geräten und einem gemeinsam verwendeten Detail-Frame in einem leeren Projekt. Gerät 2 wählen, Status simulieren, nur Gerät 2 reagiert, zurück, Gerät 3 wählen. test_projects, test_actuator, test_building, test_runtime_input und test_table_colors ergänzen.

## H04 · Tabellen und Zellvorlagen

A3. table, tableColorFields, tableOwner, Indexziel, PublishedReads und project_rules gemeinsam prüfen. Bestehende importierte Zellvorlagen und einfache Spaltenlisten lesbar halten.

1. Im Inspektor „Spalten bearbeiten“ mit Vorschau einer Musterzeile. Spalten hinzufügen, verschieben, löschen und duplizieren. Titel, Breite, Ausrichtung, Typ, Datenfeld, Format und Farbe bearbeiten. Feldauswahl relativ zum Arrayelement. Interne Platzhalter automatisch erzeugen.
2. Zuerst Text, Zahl, BOOL-Status und Lampe. Danach Taster, Umschalter, Auswahl und numerische Eingabe mit explizitem Ziel und optionaler getrennter Rückmeldung. Wiederverwendbare Darstellung mit den Einzelwerkzeugen teilen. Inline-Bedienung darf nicht gleichzeitig die Zeile auswählen.
3. Testarray mit Grenzen -2 bis 2. Sichtbare Position, tatsächlichen SPS-Index und selektierten Datensatz trennen. Lokale Auswahl und ADS-Index getrennt konfigurieren. Bei Sortierung oder Filterung am echten Index festhalten. Falsche Spalte, außerhalb liegende Zeile und INPUT-Schreiben backendseitig ablehnen.
4. Vorder- und Hintergrund aus SPS-Feldern je Zeile oder Zelle unterstützen. Vorhandene Farbkonvertierung verwenden. Null ist ein gültiger Wert. Markierte Zeile darf Alarmfarbe nicht verdecken. Fehlende Werte kenntlich machen. Auswahl, Fokus und Scrollposition bei Live-Updates erhalten.
5. Beim Veröffentlichen dieselben Spalten und Grenzen für Lesen und Schreiben berücksichtigen. Neue Felder in Export, Import und Undo/Redo prüfen. Entwurfsänderung darf LAN-Berechtigungen des veröffentlichten Stands nicht erweitern.

Abnahme im leeren Projekt mit Status-, Log- und Meldetabelle. Erste, mittlere und letzte Zeile wählen. Ein Klick in die letzte Schaltzelle schreibt genau einmal auf Index 2. Gegenprobe Index 3 verweigert. test_table_colors, test_actuator, test_editor_bindings, test_viewer und test_write.

## H05 · Eigene Textlisten

A3. db.lists, ComboBoxInteger, StatusField, statusLabels und i.options vergleichen. Importierte Zuordnungen erhalten.

1. Projektbaum um Textlisten mit Ordner, Suche und Referenzanzeige erweitern. Listen mit stabiler ID, Name und Zuordnung aus ganzzahligem Wert und Text erstellen. Doppelte Werte und ungültige Eingaben melden. Negative Werte und Null zulassen.
2. Gemeinsame Liste an Auswahl, Status und Tabellenzellen binden. Entscheiden und dokumentieren, wann der veröffentlichte Stand die Liste auflöst. Umbenennen bricht keine Bindung. Löschen verwendeter Listen mit Fundstellen abfangen.
3. Unbekannte Werte als unbekannt mit Rohwert zeigen. Kein automatisches Schreiben des ersten Eintrags. Auswahl schreibt nur den zugeordneten Wert nach expliziter Bedienung.

Abnahme mit -1, 0, 10 und ungültigem 99, zwei Verwendungen, Undo/Redo, geänderter Liste im Entwurf, Veröffentlichung und Projekttransfer. test_instruments, test_projects, test_project_transfer und LAN-Lesetest.

## H06 · Freies Zeichnen und echte Gruppen

5B und A3. Vorhandene Mehrfachauswahl, move, geometry, Duplizieren, Ebenen und Ausrichten prüfen. GroupBox bleibt optischer Rahmen.

1. Polygon aus mindestens drei Punkten zeichnen, abschließen und abbrechen. Punkte verschieben, hinzufügen und entfernen. Füllung, Rand und Deckkraft. Lokale Koordinaten proportional zur Elementfläche speichern. Bei Zoom, Skalierung und Touch dieselbe Geometrie verwenden. Keine fremden SVG-Skripte übernehmen.
2. Mehrfachauswahl gruppieren, gemeinsam verschieben, skalieren, duplizieren, sperren und auflösen. Kindpositionen, relative Größen und Ebenenreihenfolge erhalten. Doppelklick oder sichtbarer Befehl öffnet Gruppe. Pfad und Zurück zeigen die aktive Ebene. Neue IDs beim Kopieren vergeben und interne Verweise anpassen.
3. Verschachtelte Gruppen gegen Zyklen absichern. Enthaltene Bindungen, Frames und Aktionen müssen in der veröffentlichten Lese- und Schreibprüfung sichtbar bleiben. Beim Auflösen absolute Position erhalten. Eine abgeschlossene Geste entspricht einem Undo-Schritt.

Abnahme mit Polygon, Bild, Lampe und Schalter in zwei Gruppenebenen. Bei unterschiedlichem Zoom verschieben, skalieren, kopieren, auflösen, rückgängig machen, speichern und veröffentlichen. Prüfen, dass ein Klick nur das richtige Kind betätigt. test_runtime_input, test_projects und test_actuator.

## H07 · Wiederverwendung und verbleibende Referenzfälle

Jetzt 4F gemäß ROADMAP und PLAN abarbeiten. Vorhandenen Einzelimport in web/widgets.js und settings.tools erhalten. Schritte einzeln testen.

1. Deklaratives Manifest mit stabiler ID, Version, Kategorie, Vorschau, Hilfe, typisierten Parametern, Richtung, Vorgaben, Elementen, Frames und DUT-Abhängigkeiten dokumentieren. Kleines künstliches Motorbeispiel verwenden. Keine ausführbaren Inhalte. Der visuelle Werkzeugbaukasten bleibt späterer Ausbau.
2. Import in temporärem Zustand prüfen. Fehlende Typen, Namenskollisionen, unbekannte Werkzeuge, Zyklen und ungültige Größen melden. Vorschau vor Übernahme. Abbruch und Fehler lassen Projekt unverändert. Erfolgreicher Import ist ein rückgängig machbarer Vorgang.
3. Instanzen an Version binden. Upgrade mit sichtbaren Unterschieden und Rückkehr testen. Veröffentlichte Instanzen ohne lokale Bibliothek auf einem zweiten leeren Projekt ausführen. Gleiche Prüfungen für .tvproject.
4. A3-Matrix nach Restfällen filtern. Zeitprogramm mit Tageswahl, Service-Dialog, Diagnose und mehrere Aktionen aus Neuaufbau nachweisen. Nur Funktionen ergänzen, die laut Vergleich oder Plan fehlen. Für jede Lücke eine kleine eigene Reproduktion erstellen.
5. 5A bis 5C und A1 bis A4 mit dem tatsächlichen Stand abgleichen. Bereits bestandene Fälle erhalten. Ausstehende Aufgaben aus Paketen 1 bis 4 nicht aus der Übersicht entfernen. Festes Layout und optionale responsive Container, überspringbare Einführung und reine Runtime prüfen.

## H08 · Schlussabnahme und Übergabe

1. Im frischen Projekt mit erfundenen SPS-Daten über den Editor eine komplette Bedienkette anlegen. Seite, Navigation, lokale Auswahl, DUT, indiziertes Array, Frame, Lampe, Befehl, Rückmeldung, Tabelle, Alarm, Verlauf und Rückkehr. Ohne Wissen über das Hausprojekt müssen alle Schritte über beschriftete Bedienelemente möglich sein.
2. Speichern, Editor neu laden, veröffentlichen, Runtime separat öffnen, exportieren, in leere Umgebung importieren und erneut starten. Zwei Clients mit getrennten lokalen Auswahlen. Viewer im isolierten Testbetrieb mit und ohne Schreibrecht. Keine automatischen produktiven LAN-Starts.
3. Basislauf TESTING.md, alle neuen Tests, test_editor_bindings, test_routes, test_instruments, test_building, test_table_colors, test_project_transfer, test_runtime_input und test_network durchführen. Prüfen, welche Tests lokale Fixtures nutzen. Fehlende Hardware, reale TwinCAT-2-Verbindung, Tablet und Langzeittest getrennt ausweisen.
4. Lokale Vergleichsmatrix vollständig durchgehen. Kein offener oder nur importierter Bedienfall darf als allgemein nachbaubar bezeichnet werden. Auch bei bestandener synthetischer Kette die reale Anlage getrennt beurteilen. Offene Fälle als nächste kleine Pakete konkret beschreiben.
5. Hilfe, PROGRESS, ROADMAP und CHANGELOG abgleichen. Bei ausdrücklich beauftragter Veröffentlichung privaten Zielort und Dateiliste prüfen. Nur explizit ausgewählte Dateien aufnehmen. Keine lokalen Projekte, ADS-Konfigurationen, Bilder der Anlage, Schlüssel oder Testausgaben. Paket aus sauberer Installation testen. Versionsnummer und Release erst dann aktualisieren.
