# TwinVis · Wegweiser durch den Code

## Laufwege

| Aufgabe | Einstieg und Datenfluss |
|---|---|
| Start und Auslieferung | `TwinVisLauncher.cs`, `Build-Launcher.ps1`, `launch.py`, `Start.cmd` und `Setup.ps1` für Windows. `package_studio.py` baut das Paket. Startanleitung in README. EXE und ZIP sind lokale Artefakte. |
| Entwurf | `server.py` → `Studio` bedient den lokalen Editor. `web/index.html` definiert die Bereiche, `web/studio.js` verwaltet Projekt, Auswahl, Bindungen und Zeichnen, `web/style.css` die Darstellung. Suche per Funktionsname. |
| Speicherung | `projects.py` → `directory/create/document/atomic/publish`. Basis in project.json, gespeicherter Entwurf in changes.json, Typkatalog in types.json. Standardprojekt unter data/, eigene Projekte unter data/projects/<ID>/. `merge.py` unterstützt Zusammenführen. |
| Vorschau und Veröffentlichung | `/run?draft=1` übernimmt Seiten und Einstellungen aus sessionStorage. Veröffentlichung validiert Revision und Startseite, schreibt published.json. Aktuell gehen Seiten und Projektstil in die Veröffentlichung, die Vorlagenliste bleibt im Entwurf. `Webvisu.cmd`, `runtime.py`, `/runtime` für Bedienung ohne Editor. |
| Netzwerk | Studio → `/runtime/network` → `lan.py` → `viewer.create`. Pro Projekt ein eigener Listener mit Start/Stopp und einer Momentaufnahme der Veröffentlichung. `read_scope.py` leitet lesbare Pfade ab. Die Schreibfreigabe verwendet die Gateway-Regeln aus derselben Veröffentlichung. `lan_accounts.py` verwaltet lokale HTTPS-Konten. `Tablet.cmd` verwendet weiterhin eine explizite Leseliste und ein Startkennwort. |
| Typen | `dut.py` für ST-Deklarationen, `ads_types.py` für Online-Typen, `routes.py` für Routen. Frame deklariert interface auf der Unterseite, Instanz verknüpft args. Der Renderer löst Pfade im jeweiligen Kontext auf. |
| ADS | `ads.py` → `Gateway.connect/call/read_many/write_rule/write_one`, Haltebefehle über begin_hold/expire_hold/end_hold. `notifications.py` für Änderungen. `operation.py` leitet project_rules aus Dokument oder Veröffentlichung und action_rules aus Importdaten ab. Beide Quellen bei Rechteänderungen beachten. |
| Import und Beispiele | `inspect_tc.py`, `inventory.py`, `import_tc.py`, `bindings.py` für die lokale TwinCAT-Auswertung. `actuator_example.py` und `demo.py` für Beispiele. Kein Neuimport zur bloßen Orientierung. |

## Kurze Suchwege im begonnenen Ausbau

- Werte und Farbe in studio.js über `refreshBindings`, `tableColorFields`, `table`, `plcColor`, `contrastingText`, `paint`. Vom sichtbaren Feld über den aufgelösten Pfad bis zur Zelle verfolgen. Auch der Viewer filtert Eigenschaften und Lesepfade.
- Grundriss über `floorOverview`, CSS `.floorActions` und `.temperatureBadge`. Navigation über `addRuntimeNavigation` und `collapsible`. Bei Überdeckung zuerst Layout und Ereignisempfänger prüfen.
- Layout über `flowLayout`, `paint`, `draw` und deviceWidth. Rechenpositionen sind temporär. Originalkoordinaten müssen beim Wechsel zurück erhalten bleiben.
- Bibliothek über `web/widgets.js` → widgets, readWidget, measurement, drawGauge. In studio.js nach library, settings.tools, applyTheme und emptyPageGuide suchen. Neue Module müssen lokal, im Viewer und im Paket verfügbar sein.
- Schreiben aus Frames folgt einem zweiten Weg im Backend. `operation.project_rules.visit` erkennt Frame und TabControl. Drawer fehlt hier noch. Bloßes Freischalten der Oberfläche genügt nicht.
