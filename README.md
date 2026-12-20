# TwinVis Studio

## Einstieg

**TwinVis Studio.exe** öffnet den Editor unter [127.0.0.1:8765](http://127.0.0.1:8765/). Die EXE bleibt neben `web`, `.runtime` und `data` im TwinVis-Ordner. Für einen Desktop-Start lässt sich eine Verknüpfung zur EXE anlegen. **Setup.ps1** richtet die Laufzeit ein und baut die EXE. Mit **Build-Launcher.ps1** lässt sich nur die EXE neu bauen. Beim ersten Start läuft die Simulation.

**Vorschau** öffnet einen getrennten Tab mit dem aktuellen Entwurf. Die Hauptnavigation unten führt zu den importierten Bedienseiten. Die Auswahl im Kopf enthält zusätzlich alle Einzelkomponenten. Änderungen am Projekt haben keine Wirkung auf die TwinCAT-Quelldateien.

## HMI-Projekte und Vollbild

Unter **Projekte** ein vorhandenes Projekt öffnen oder ein neues Projekt mit leerer Startseite erstellen. Auf einer leeren Seite führt der Editor zur ersten Schaltfläche und zur SPS-Verbindung. Projekte speichern Layout, Versionsverlauf, importierten TMC-Katalog und Bilder getrennt. Beim Aufruf ohne Projekt-ID öffnet TwinVis das lokale Standardprojekt. Neue Bilder lassen sich an einem Bildelement importieren.

Links unter **Runtime** die Startseite auswählen und **Veröffentlichen** wählen. **Im Browser öffnen** startet den veröffentlichten Stand unter **/runtime** ohne Editorleisten. **Im Vollbild starten** öffnet einen eigenen Microsoft-Edge-Kiosk. Beide übernehmen bei einer aktiven Verbindung das ADS-Ziel und den Bedienmodus aus dem Editor. Die Runtime-Einstellung liegt im lokalen Projektordner. Änderungen am HMI-Layout greifen nach der nächsten Veröffentlichung.

### Webvisu direkt öffnen

1. Die HMI einmal im Editor unter **Runtime** veröffentlichen. Für einen lokalen Start mit SPS-Verbindung einmal bei aktiver ADS-Verbindung **Im Browser öffnen** oder **Im Vollbild starten** wählen. Dabei wird das Runtime-Ziel lokal gespeichert.
2. **Webvisu.cmd** öffnet die veröffentlichte HMI direkt. Wenn TwinVis schon läuft, führt auch [127.0.0.1:8765/runtime](http://127.0.0.1:8765/runtime) dorthin. Ein eigenes Projekt lässt sich mit `Webvisu.cmd --project PROJEKT-ID` öffnen. Die Projekt-ID steht im Editor hinter `?project=`.

### Webvisu im LAN

1. Auf dem Windows-PC **Tablet.cmd** doppelklicken. TwinVis erkennt die LAN-IPv4 und zeigt die HTTPS-Adresse mit Benutzer `tablet` und einem Kennwort für diesen Start an. Das Fenster muss geöffnet bleiben. Beim ersten Start erzeugt TwinVis mit OpenSSL ein eigenes Zertifikat. Falls ein Gerät das Zertifikat nicht kennt, kann das öffentliche Zertifikat `data/<IPv4>.crt` auf diesem Gerät als vertrauenswürdig eingerichtet werden.
2. Auf dem Handy, Tablet oder einem anderen PC die angezeigte Adresse im Browser öffnen und sich mit den angezeigten Zugangsdaten anmelden. Der Viewer zeigt die veröffentlichte HMI. Der Editor bleibt an die lokale Adresse `127.0.0.1:8765` gebunden.
3. Für ein eigenes Projekt `Tablet.cmd --project PROJEKT-ID` verwenden. Bei mehreren Netzwerkkarten lässt sich die Adresse mit `--ip LAN-IP` angeben. TwinVis nutzt ein vorhandenes ADS-Leseprofil aus `data/tablet.json` oder dem jeweiligen Projektordner unter `data/projects/`. Es enthält `net`, `port` und das Feld `read` mit den freigegebenen Symbolpfaden. `--offline` startet die Anzeige ohne ADS. Die Bedienung mit ADS-Schreiben steht in der lokalen Runtime zur Verfügung.

Falls der Port nur auf dem Windows-PC erreichbar ist, kann eine Administratorin oder ein Administrator im vertrauenswürdigen Heimnetz den Zugriff für das private Windows-Profil auf TCP 8766 und das lokale Subnetz eingrenzen. Der Befehl wird im TwinVis-Ordner ausgeführt. [Microsoft Learn – New-NetFirewallRule](https://learn.microsoft.com/powershell/module/netsecurity/new-netfirewallrule)

```powershell
New-NetFirewallRule -DisplayName 'TwinVis Webvisu (LAN)' -Direction Inbound -Action Allow `
  -Profile Private -Protocol TCP -LocalPort 8766 -RemoteAddress LocalSubnet4 `
  -Program (Resolve-Path '.runtime/python.exe').Path
```

## Designer

Die linke Leiste öffnet **Projekte**, **Seiten**, **Werkzeuge**, **Ebenen**, **ADS**, **Variablen**, **Datentypen** und **Runtime**. Die Trennlinie neben einem Seitenfenster ändert seine Breite. Mit × lässt sich das Fenster ausblenden. Der Schalter rechts oben öffnet die Eigenschaften erneut. Über das Pfeilsymbol lassen sich die Eigenschaften lösen, an der Titelleiste bewegen und unten rechts in der Größe ändern. **Ansicht** unten links setzt das Layout zurück.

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

Unter **ADS** die installierte Route und den SPS-Port auswählen oder eine Route hinzufügen. **Routen aktualisieren** liest die lokal installierten Routen erneut. Für Änderungen an SPS-Werten **Schreiben für dieses Projekt aktivieren** wählen und mit **Lesen & Schreiben verbinden**. Die Vorschau übernimmt die Verbindung. Einzelheiten zur Freigabe und Rückleseprüfung stehen in [ADS-Freigaben.md](ADS-Freigaben.md).

## Lokale Installation und Daten

**Setup.ps1** richtet die Python-Laufzeit ein. Ohne PLC-Import beginnt TwinVis mit einer leeren Startseite. Für einen Import **Setup.ps1 -SourcePath <PLC-Projektordner>** verwenden. Der Import liest die Quelldateien und hält seine Ergebnisse unter **data/**. Alternativ kann ein Importpfad in **data/import-source.txt** gespeichert werden.

Der Ordner **data/** enthält Projekte, Bilder, Entwürfe, Betriebseinstellungen, ADS-Profile und Prüfprotokolle. Diese Daten gehören zum jeweiligen Arbeitsplatz und sind vom Repository ausgeschlossen. Das mit **package_studio.py** gebaute Windows-Paket enthält Programmdateien, die EXE und die Laufzeit. Projekte und Einstellungen lassen sich separat über den Datenordner sichern.

## Prüfung und Grenzen

Die ADS-Tests verwenden ein isoliertes Testziel im lokalen Windows-Router. Die Import- und Browser-Tests für bestehende Anlagen setzen lokal importierte Testdaten voraus. Die Python-Laufzeit wird beim Setup eingerichtet. Für die Browser-Tests werden Node.js, Playwright und Microsoft Edge benötigt. Die vollständige Funktionsabnahme eines importierten Anlagenprojekts erfolgt separat.

## Struktur-Arrays und wiederverwendbare Frames

Im Targetbrowser ein Array und dann sein Element aufklappen. Strukturfelder erscheinen unter dem Element. Mehrdimensionale Arrays werden je Dimension aufgeklappt. Bei einer ADS-Verbindung lädt der Editor veröffentlichte Typinformationen direkt vom Ziel. Offline stehen der TMC- und der DUT-Katalog zur Verfügung. Nichtexportierte Typen benötigen einen passenden lokalen Typkatalog.

1. Auf der zukünftigen Unterseite den leeren Seitenhintergrund wählen und **Schnittstelle bearbeiten** öffnen.
2. Mit **Parameter hinzufügen** Name und Zugriff wählen. Über **Datentyp auswählen** sind importierte DUTs, Online-Typen und TMC-Typen durchsuchbar. Die Vorschau zeigt die Felder. Weitere DUTs können an dieser Stelle nachgeladen werden. Die ST-Deklaration bleibt im aufklappbaren Bereich verfügbar.
3. In der übergeordneten Seite einen Frame einfügen, die Unterseite auswählen und die angebotenen Parameter verbinden. TwinVis prüft den Typ und die Arraygrenzen. Ein als Eingang deklarierter Parameter ist innerhalb des Frames lesbar. Bestehende Frame-Verknüpfungen bleiben beim Laden älterer Projekte sichtbar.

Unter **Datentypen** können mehrere DUT-Dateien oder ein ganzer DUT-Ordner ausgewählt werden. **DUTs ansehen und erstellen** öffnet den ST-Katalog des Projekts. Unterstützt sind unter anderem Strukturen, einfache Enums, Aliase und Arrays. Bei fehlenden Strukturinformationen zeigt der Variablenbaum die untergeordneten Felder nach einem passenden Typimport an.

## ADS-Aktualisierung

Unter **ADS → Aktualisierung** stehen ein festes Intervall von **100 bis 2.000 ms** und **ADS Notifications** zur Auswahl. Beim Notification-Modus sind die unmittelbar verfügbaren Skalarwerte abonniert, während TwinVis den Zustand regelmäßig prüft und fehlende Werte zyklisch nachliest. Im Browser wird der Zwischenspeicher in kurzen Abständen abgefragt. Weitere gleichzeitig geöffnete Ansichten derselben Sitzung lesen bei Bedarf zyklisch.


## Beispiel ohne Anlagenimport

`.runtime\python.exe actuator_example.py` erstellt ein eigenständiges, veröffentlichtes Projekt mit einer Aktortabelle und einem wiederverwendbaren Detailframe. Es enthält keine Hausdaten und keine ADS-Zieladresse. Der erzeugte Link führt zum Editor dieses Projekts. Das Beispiel lässt sich ohne SPS betrachten. Für den vollständigen Browser-Test mit einem lokal simulierten ADS-Ziel dient `test_actuator.py`. Der Test schaltet einen Aktor, schreibt einen Sollwert, liest dessen Rückmeldung und prüft die Störanzeige. Ein separates Projekt im selben Test benutzt ausschließlich ADS-Online-Typen.
