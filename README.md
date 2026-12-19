# TwinVis Studio

## Einstieg

**Start.cmd** öffnet den Editor unter [127.0.0.1:8765](http://127.0.0.1:8765/). Beim ersten Start läuft die Simulation. Ein zuvor gestarteter Editor kann im Browser neu geladen werden. Ungespeicherte Änderungen davor über **Speichern** sichern. Für eine portable Installation das komplette ZIP entpacken. Die beigefügte Windows-x64-Laufzeit lädt keine Browserbibliotheken aus dem Internet.

**Vorschau** öffnet einen getrennten Tab mit dem aktuellen Entwurf. Die Hauptnavigation unten führt zu den importierten Bedienseiten. Die Auswahl im Kopf enthält zusätzlich alle Einzelkomponenten. Änderungen am Projekt haben keine Wirkung auf die TwinCAT-Quelldateien.

## HMI-Projekte und Vollbild

Über den Projektnamen in der Kopfleiste ein vorhandenes Projekt öffnen oder ein neues Projekt mit leerer Startseite erstellen. Projekte speichern Layout, Versionsverlauf, importierten TMC-Katalog und Bilder getrennt. Beim Aufruf ohne Projekt-ID öffnet TwinVis das lokale Standardprojekt. Neue Bilder lassen sich an einem Bildelement importieren.

Zum Veröffentlichen zuerst speichern. Im Projektdialog die Startseite auswählen und **Veröffentlichen** wählen. **Runtime im Browser** öffnet den veröffentlichten Stand unter **/runtime** ohne Editor- und Statusleisten. **Runtime im Vollbild** startet einen eigenen Microsoft-Edge-Kiosk. Ein zuvor im Editor gewähltes ADS-Ziel kann dabei lokal übernommen werden. Die Runtime-Einstellung liegt im Projekt-Datenordner. Spätere Änderungen greifen erst bei einer erneuten Veröffentlichung. Die lokale veröffentlichte Ansicht kann mit einer aktiven ADS-Verbindung aus dem Editor geöffnet werden.

Für die HTTPS-Ansicht im LAN kann die veröffentlichte Version eines Projekts mit **Tablet.cmd --project PROJEKT-ID** gestartet werden. Die Projekt-ID steht in der Editor-URL. Die HTTPS-Ansicht verwendet bei diesem Aufruf ausschließlich den veröffentlichten Stand.

## Designer

Links zwischen Seiten, Targetbrowser, Ebenen und Werkzeugen wechseln. Zwischen den Seitenfenstern und der Arbeitsfläche die Trennlinie ziehen. Mit × das Fenster ausblenden. Der Schalter rechts oben öffnet die Eigenschaften erneut. Über das Pfeilsymbol können die Eigenschaften gelöst, an der Titelleiste bewegt und unten rechts in der Größe geändert werden. Unten links lässt sich das Layout zurücksetzen.

| Bedienung | Wirkung |
|---|---|
| F8 | Beide Seitenfenster aus- oder einblenden |
| F, Strg + Mausrad, 100 % | Einpassen, am Mauszeiger zoomen, Originalgröße |
| H, V oder Leertaste beim Ziehen | Hand, Auswahl oder vorübergehendes Verschieben |
| Werkzeug auf die Seite ziehen | Neues Element platzieren |
| Eck- und Seitenpunkte | Größe ändern, mit Umschalt am rechten unteren Griff proportional |
| Strg + Klick oder Umschalt + Klick | Mehrere Elemente auswählen |
| Pfeiltasten, Umschalt + Pfeiltasten | Auswahl um einen oder zehn Pixel verschieben |
| Strg + D, Strg + C/V, Entf | Duplizieren, kopieren, einfügen, löschen |
| Strg + Z/Y, Strg + S | Rückgängig, wiederholen, speichern |

Bei einer Mehrfachauswahl stehen Ausrichtung und gleiche Abmessungen zur Verfügung. Eigenschaften lassen sich gruppenweise aufklappen und durchsuchen. Über **…** neben einer Bindung öffnet sich die Variablenauswahl. Parameter von Frames und Tabellenindizes sind getrennt konfigurierbar. Die Ebenenliste erreicht auch verdeckte Elemente. Der Schnellzugriff der beiden Grundrisse kann in den Seiteneigenschaften ausgeschaltet werden.

## ADS und Rechte

Im Dialog **TwinCAT ADS** erscheinen installierte Routen. Dort den SPS-Port und eine Route wählen. Auf älteren TwinCAT-Installationen lässt sich der AMS Route Manager direkt aus dem Dialog öffnen. **Routen aktualisieren** liest die lokal installierten Routen erneut. Der lokale Schreibmodus und die Prüfungen sind in [ADS-Freigaben.md](ADS-Freigaben.md) beschrieben.

## Lokale Installation und Daten

**Setup.ps1** richtet die Python-Laufzeit ein. Ohne PLC-Import beginnt TwinVis mit einer leeren Startseite. Für einen Import **Setup.ps1 -SourcePath <PLC-Projektordner>** verwenden. Der Import liest die Quelldateien und hält seine Ergebnisse unter **data/**. Alternativ kann ein Importpfad in **data/import-source.txt** gespeichert werden.

Der Ordner **data/** enthält Projekte, Bilder, Entwürfe, Betriebseinstellungen, ADS-Schreibprofile und Prüfprotokolle. Diese Daten gehören zum jeweiligen Arbeitsplatz und sind vom Repository ausgeschlossen. Sicherung, Austausch und Verteilung eines Projekts erfolgen getrennt vom Quellcode. Das lokale Windows-Paket kann Daten der Installation enthalten und ist ebenfalls vom Repository ausgeschlossen.

## Prüfung und Grenzen

Die ADS-Tests verwenden ein isoliertes Testziel im lokalen Windows-Router. Die Import- und Browser-Tests für bestehende Anlagen setzen lokal importierte Testdaten voraus. Die Python-Laufzeit wird beim Setup eingerichtet. Für die Browser-Tests werden Node.js, Playwright und Microsoft Edge benötigt. Die vollständige Funktionsabnahme eines importierten Anlagenprojekts erfolgt separat.

## Struktur-Arrays und wiederverwendbare Frames

Im Targetbrowser ein Array und dann sein Element aufklappen. Strukturfelder erscheinen unter dem Element. Mehrdimensionale Arrays werden je Dimension aufgeklappt. Bei einer ADS-Verbindung lädt der Editor veröffentlichte Typinformationen direkt vom Ziel. Offline stehen der TMC- und der DUT-Katalog zur Verfügung. Nichtexportierte Typen benötigen einen passenden lokalen Typkatalog.

1. Auf der zukünftigen Unterseite den leeren Seitenhintergrund wählen und **Schnittstelle bearbeiten** öffnen.
2. Mit **Parameter hinzufügen** Name und Zugriff wählen. Über **Datentyp auswählen** sind importierte DUTs, Online-Typen und TMC-Typen durchsuchbar. Die Vorschau zeigt die Felder. Weitere DUTs können an dieser Stelle nachgeladen werden. Die ST-Deklaration bleibt im aufklappbaren Bereich verfügbar.
3. In der übergeordneten Seite einen Frame einfügen, die Unterseite auswählen und die angebotenen Parameter verbinden. TwinVis prüft den Typ und die Arraygrenzen. Ein als Eingang deklarierter Parameter ist innerhalb des Frames lesbar. Bestehende Frame-Verknüpfungen bleiben beim Laden älterer Projekte sichtbar.

Im Projektdialog können mehrere **DUT-Dateien** oder ein ganzer **DUT-Ordner** ausgewählt werden. Im **DUT-Katalog** lassen sich eigene ST-Typen erstellen und vorhandene Definitionen bearbeiten. Unterstützt sind unter anderem Strukturen, einfache Enums, Aliase und Arrays. Initialisierungen und PLC-Anweisungen werden nicht ausgeführt. Bei fehlenden Strukturinformationen sind untergeordnete Felder erst nach einem passenden Typimport verfügbar.

## ADS-Aktualisierung

Der ADS-Dialog bietet ein festes Intervall von **100 bis 2.000 ms** und **ADS Notifications**. Beim Notification-Modus sind die unmittelbar verfügbaren Skalarwerte abonniert, während TwinVis den Zustand regelmäßig prüft und fehlende Werte zyklisch nachliest. Im Browser wird der Zwischenspeicher in kurzen Abständen abgefragt. Für weitere gleichzeitig geöffnete Ansichten derselben Sitzung wird bei Bedarf auf zyklisches Lesen zurückgefallen.


## Beispiel ohne Anlagenimport

`.runtime\python.exe actuator_example.py` erstellt ein eigenständiges, veröffentlichtes Projekt mit einer Aktortabelle und einem wiederverwendbaren Detailframe. Es enthält keine Hausdaten und keine ADS-Zieladresse. Der erzeugte Link führt zum Editor dieses Projekts. Das Beispiel lässt sich ohne SPS betrachten. Für den vollständigen Browser-Test mit einem lokal simulierten ADS-Ziel dient `test_actuator.py`. Der Test schaltet einen Aktor, schreibt einen Sollwert, liest dessen Rückmeldung und prüft die Störanzeige. Ein separates Projekt im selben Test benutzt ausschließlich ADS-Online-Typen.
