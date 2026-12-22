# TwinVis Studio

[Erste Geräte, Tabellen, Zeitprofile und Detailseiten anlegen](GERÄTE.md)

**LAN ohne Designer starten** · Einmal im Studio das Projekt veröffentlichen und unter Runtime die LAN-Einstellungen speichern. Anschließend Studio einschließlich seiner LAN-Runtime beenden. Im selben Ordner **TwinVis Runtime.exe** öffnen. Bei mehreren gespeicherten Veröffentlichungen die Projektnummer eingeben. Die Konsole zeigt die Adresse und gegebenenfalls das temporäre Kennwort. Mit Eingabe beenden. Für einen direkten Start ist auch `"TwinVis Runtime.exe" PROJEKT-ID` möglich.

**Projekt speichern und weitergeben** · Die ADS-Auswahl und der gewünschte Bedienmodus bleiben lokal. Für LAN gilt der eigene Bedienmodus unter Runtime. Beim Export öffnet der Browser nach Möglichkeit die Dateiauswahl, sonst verwendet er seinen Downloadordner. Die alten Startskripte für Entwicklungszwecke liegen im Quellcode unter tools/legacy.

**Datentypen und Textlisten** · Im Bereich Datentypen zwischen beiden Reitern wechseln. Textlisten mit numerischen IDs lassen sich als TwinCAT-TcTLO oder JSON-Objekt wie `{"0":"Aus","1":"Ein"}` importieren, zeilenweise bearbeiten und mit dem Projekt speichern.

Die LAN-Runtime kann in Webseiten eingebettet werden, etwa mit einer iframe-Karte in Lovelace. Verwende die im Editor angezeigte LAN-Adresse. Wenn Bedienung aktiviert ist, kann auch die eingebettete Runtime schalten. Jede erreichbare Webseite kann die Runtime einbetten. Bei HTTPS muss auch die Runtime per HTTPS erreichbar sein, damit der Browser sie lädt.

TwinVis Studio ist ein Windows-Editor für TwinCAT-HMIs. Die fertige Visualisierung läuft im Browser, im Vollbild oder im lokalen Netz.

[Windows-Paket unter GitHub Releases](https://github.com/NKAutomations/TwinVisHMI/releases/latest) · [Changelog](CHANGELOG.md)

## Schnellstart ohne SPS

1. Das Windows-x64-ZIP aus dem [Release](https://github.com/NKAutomations/TwinVisHMI/releases/latest) vollständig in einen beschreibbaren Ordner entpacken. **TwinVis Studio.exe** daraus starten. Das ZIP enthält die benötigte Python-Laufzeit.
2. Unter **Projekte** ein neues Projekt anlegen. Unter **Werkzeuge** ein Element einfügen, etwa **Text**. Position und Beschriftung in den Eigenschaften bearbeiten und mit Strg+S speichern.
3. **Vorschau** öffnet den Entwurf in einem eigenen Tab. Unter **Runtime → Veröffentlichen** eine Startseite festlegen. **Im Browser öffnen** oder **Im Vollbild starten** zeigt anschließend die veröffentlichte HMI.
4. Für ein vollständigeres Beispiel aus dem entpackten Ordner `.runtime\python.exe actuator_example.py` ausführen und die angezeigte Editor-Adresse öffnen. Das Beispiel enthält eine Aktortabelle und eine Detailseite.

## Erste Verbindung zu TwinCAT

1. Auf dem Studio-PC muss der TwinCAT-ADS-Router verfügbar sein. Unter **ADS-Verbindung** eine installierte Route wählen oder anlegen und den ADS-Port der Ziel-Runtime eintragen.
2. Zuerst lesend verbinden. Unter **Variablen** die gewünschte Struktur oder das Array öffnen. Eine Variable auf die Seite ziehen oder sie über **Datenbindung → Variable** einem Element zuweisen.
3. Mit der Vorschau prüfen, ob Istwerte und Rückmeldungen stimmen. Erst danach **Schreiben für dieses Projekt aktivieren** und mit **Lesen & Schreiben verbinden**, wenn die HMI freigegebene Aktionen ausführen soll.
4. Für die Bedienung im Browser veröffentlichen. Für ein Tablet oder einen anderen PC zusätzlich die [Webvisu im LAN](#webvisu-im-lan) einrichten.

## Start aus dem Quellcode und Updates

Für einen Quellcode-Checkout richtet **Setup.ps1** die Laufzeit ein und baut die EXE. Beim Update das lokale `data/` sichern, den bisherigen Studio-Prozess beenden und die neue Version in einen eigenen Ordner entpacken. Projekte bei Bedarf aus der lokalen Sicherung übernehmen.

**TwinVis Studio.exe** öffnet den Editor unter [127.0.0.1:8765](http://127.0.0.1:8765/). Die EXE bleibt neben `web`, `.runtime` und `data` im TwinVis-Ordner. Für einen Desktop-Start lässt sich eine Verknüpfung zur EXE anlegen. **Setup.ps1** richtet die Laufzeit ein und baut die EXE. Mit **Build-Launcher.ps1** lässt sich nur die EXE neu bauen. Beim ersten Start läuft die Simulation.

Die EXE prüft die Version eines bereits laufenden Studio-Servers. Bei einer Meldung über einen älteren Hintergrundprozess den bisherigen Studio-Prozess beenden und die EXE erneut starten.

**Vorschau** öffnet einen getrennten Tab mit dem aktuellen Entwurf. Die Hauptnavigation unten führt zu den importierten Bedienseiten. Die Auswahl im Kopf enthält zusätzlich alle Einzelkomponenten. Änderungen am Projekt haben keine Wirkung auf die TwinCAT-Quelldateien.

## HMI-Projekte und Vollbild

Unter **Projekte** ein vorhandenes Projekt öffnen oder ein neues Projekt mit leerer Startseite erstellen. Auf einer leeren Seite führt der Editor zur ersten Schaltfläche und zur SPS-Verbindung. Projekte speichern Layout, Versionsverlauf, importierten TMC-Katalog und Bilder getrennt. Beim Aufruf ohne Projekt-ID öffnet TwinVis das lokale Standardprojekt. Neue Bilder lassen sich an einem Bildelement importieren.

Links unter **Runtime** die Startseite auswählen und **Veröffentlichen** wählen. **Im Browser öffnen** startet den veröffentlichten Stand unter **/runtime** ohne Editorleisten. **Im Vollbild starten** öffnet einen eigenen Microsoft-Edge-Kiosk. Beide übernehmen bei einer aktiven Verbindung das ADS-Ziel und den Bedienmodus aus dem Editor. Die Runtime-Einstellung liegt im lokalen Projektordner. Änderungen am HMI-Layout greifen nach der nächsten Veröffentlichung.

### Webvisu direkt öffnen

1. Die HMI einmal im Editor unter **Runtime** veröffentlichen. Für einen lokalen Start mit SPS-Verbindung einmal bei aktiver ADS-Verbindung **Im Browser öffnen** oder **Im Vollbild starten** wählen. Dabei wird das Runtime-Ziel lokal gespeichert.
2. **Webvisu.cmd** öffnet die veröffentlichte HMI direkt. Wenn TwinVis schon läuft, führt auch [127.0.0.1:8765/runtime](http://127.0.0.1:8765/runtime) dorthin. Ein eigenes Projekt lässt sich mit `Webvisu.cmd --project PROJEKT-ID` öffnen. Die Projekt-ID steht im Editor hinter `?project=`.

### Webvisu im LAN

1. Veröffentliche das Projekt und öffne links **Runtime → Netzwerk**. Wähle die IP-Adresse des Studio-PCs, das erlaubte Netz in CIDR-Schreibweise und einen Port. Für SPS-Werte zuerst unter **ADS-Verbindung** mit dem passenden Ziel verbinden und **SPS-Werte anzeigen** wählen.
2. Wähle **HTTP** für den direkten Aufruf ohne Anmeldung. Bei **HTTPS** stehen der Zugriff ohne Anmeldung, ein Kennwort pro Start und eigene Konten zur Wahl. Eigene Konten lassen sich anlegen, ändern und deaktivieren. Kennwörter für eigene Konten werden lokal mit PBKDF2-HMAC-SHA256 und individuellem Salt gespeichert. [OWASP Password Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)
3. Aktiviere **Bedienen erlauben**, wenn die veröffentlichten Schaltaktionen im LAN verfügbar sein sollen. Ohne Anmeldung gilt diese Wahl für alle erreichbaren Geräte im gewählten Netz. Mit eigenen Konten dürfen nur Benutzer mit der Rolle **Bedienen** schreiben. Der Server prüft jede Aktion gegen die laufende Veröffentlichung.
4. Wähle **LAN-Runtime starten**, kopiere die angezeigte Adresse und öffne sie auf dem Tablet oder PC. Der Studio-Prozess stellt die Runtime bereit. Für eine andere Veröffentlichung oder geänderte Netzwerkeinstellungen stoppe und starte die LAN-Runtime erneut. Zum erstmaligen Erzeugen des HTTPS-Zertifikats benötigt TwinVis OpenSSL, etwa aus Git für Windows. Das öffentliche Zertifikat `data/<IPv4>.crt` kann auf dem Gerät als vertrauenswürdig eingerichtet werden.

**tools/legacy/Tablet.cmd** bleibt als separater HTTPS-Start für den bisherigen Lesebetrieb verfügbar. `--project PROJEKT-ID` wählt ein eigenes Projekt, `--ip LAN-IP` die Netzwerkkarte und `--offline` die Anzeige ohne SPS. Das bisherige lokale `tablet.json` enthält `net`, `port` und die expliziten Lesepfade unter `read`. Der Editor bleibt an `127.0.0.1:8765` gebunden.

Falls der Port nur auf dem Windows-PC erreichbar ist, kann eine Administratorin oder ein Administrator im vertrauenswürdigen Heimnetz den Zugriff für das private Windows-Profil auf TCP 8766 und das lokale Subnetz eingrenzen. Der Befehl wird im TwinVis-Ordner ausgeführt. [Microsoft Learn – New-NetFirewallRule](https://learn.microsoft.com/powershell/module/netsecurity/new-netfirewallrule)

```powershell
New-NetFirewallRule -DisplayName 'TwinVis Webvisu (LAN)' -Direction Inbound -Action Allow `
  -Profile Private -Protocol TCP -LocalPort 8766 -RemoteAddress LocalSubnet4 `
  -Program (Resolve-Path '.runtime/pythonw.exe').Path
```

Diese Regel gilt für die mit **TwinVis Studio.exe** gestartete LAN-Runtime. Für den separaten Start mit **tools/legacy/Tablet.cmd** oder für **tools/legacy/Start.cmd** verwende `.runtime/python.exe`. Bei einem anderen Runtime-Port ersetze 8766 durch den eingestellten Wert.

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

### Messinstrumente

Unter **Werkzeuge → Messinstrumente** findest du Tachometer, Halbkreis, Balkenanzeige und Füllstand. Binde den Istwert unter **Datenbindung → Variable**. Unter **Messwert** legst du Einheit, Nachkommastellen und Skala fest. Die Grundfarbe gilt ab dem Skalenminimum. Jede Farbzone setzt ab ihrem Grenzwert eine neue Farbe für den restlichen Bereich bis zur nächsten Grenze. Die **Sollwertvariable** hat Vorrang vor einem **festen Sollwert**. Beide sind optional. Werte außerhalb der Skala bleiben im Klartext sichtbar, während die Markierung am jeweiligen Skalenende bleibt.

### Logtabelle und Register

Die **Logtabelle** unter **Daten** erwartet standardmäßig ein Array mit `sText`, `dwTextColor` und `dwBackgroundColor`. Die Spalten und Farbvariablen lassen sich in den Eigenschaften ändern. Unter **Navigation → Register** kannst du Unterseiten mit eigenen Titeln und Schnittstellen zusammenfassen. Über **Register hinzufügen** legst du jede Unterseite und ihre Bindungen einzeln fest.

### Gebäude und Trend

- **Thermostat** zeigt Isttemperatur und optionale Rückmeldungen. Eine gebundene numerische Sollwertvariable lässt sich innerhalb der eingestellten Grenzen ändern. Plus und Minus ändern den Eingabewert in der gewählten Schrittweite. **Setzen** schreibt ihn und zeigt die Bestätigung an.
- **Jalousie** zeigt die gebundene Position in Prozent und optionale Meldungen für Fahrt und Störung. Auf, Ab und Stopp können einzeln auf BOOL-Variablen gelegt werden. Jede konfigurierte Taste sendet beim Klick einen Impuls von 100 ms mit Rücknahme. Die Steuerlogik bleibt in der SPS.
- **Trend** zeichnet einen aktuellen numerischen Wert aus der SPS über ein Zeitfenster von 10 bis 3600 Sekunden auf. Fehlende Werte erscheinen als Lücken. Der Verlauf gehört zur aktuellen Browsersitzung.
- **Seitenmenü** verbindet beschriftete Schaltflächen mit HMI-Seiten. Beim **Klapppanel** kannst du die Griffposition und den Anfangszustand wählen.

## ADS und Rechte

Unter **ADS** die installierte Route und den SPS-Port auswählen oder eine Route hinzufügen. **Routen aktualisieren** liest die lokal installierten Routen erneut. Für Änderungen an SPS-Werten **Schreiben für dieses Projekt aktivieren** wählen und mit **Lesen & Schreiben verbinden**. Die Vorschau übernimmt die Verbindung. Einzelheiten zur Freigabe und Rückleseprüfung stehen in [ADS-Freigaben.md](ADS-Freigaben.md).

**TwinCAT öffnen** sucht den Routenmanager in den registrierten TwinCAT-Verzeichnissen und in den Standardpfaden für 4024 und 4026. **Route anlegen** verwendet das installierte Beckhoff-PowerShell-Modul. Wenn dessen Version die lokale Anlage ohne Zugangsdaten nicht unterstützt, öffnet TwinVis den Beckhoff-Dialog. Dort die Route anlegen und anschließend in TwinVis **Routen aktualisieren** wählen. Falls das Ziel eine Rückroute oder Secure ADS verlangt, richte dies im Beckhoff-Dialog ein. [Beckhoff · Add-AdsRoute](https://infosys.beckhoff.com/content/1033/tc3_ads_ps_tcxaemgmt/11223580171.html)

## Lokale Installation und Daten

**Setup.ps1** richtet die Python-Laufzeit ein. Ohne PLC-Import beginnt TwinVis mit einer leeren Startseite. Für einen Import **Setup.ps1 -SourcePath <PLC-Projektordner>** verwenden. Der Import liest die Quelldateien und hält seine Ergebnisse unter **data/**. Alternativ kann ein Importpfad in **data/import-source.txt** gespeichert werden.

Der Ordner **data/** enthält Projekte, Bilder, Entwürfe, Betriebseinstellungen, ADS-Profile und Prüfprotokolle. Diese Daten gehören zum jeweiligen Arbeitsplatz und sind vom Repository ausgeschlossen. Das mit **package_studio.py** gebaute Windows-Paket enthält Programmdateien, die EXE und die Laufzeit. Projekte und Einstellungen lassen sich separat über den Datenordner sichern.

## Versionierung

Die Datei [VERSION](VERSION) ist die Quelle für Produktversion, Windows-Dateiversion und Paketname. Git-Tags verwenden das Format `vMAJOR.MINOR.PATCH`. Solange TwinVis Studio bei `0.x` steht, sind Änderungen an Formaten und Schnittstellen möglich. Änderungen und Migrationshinweise stehen im [CHANGELOG](CHANGELOG.md).

Zum lokalen Paketbau zuerst `Build-Launcher.ps1` ausführen und dann `.runtime\python.exe package_studio.py`. Das versionsgebundene ZIP landet in `dist/`. Der Build prüft es aus einer frischen Entpackung.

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

### Ausgaben mit SPS-Texten gestalten

Wähle unter **Werkzeuge → Anzeigen** die Signallampe. Verknüpfe in **Datenbindung** die Variable mit einem BOOL. Über **Name aus Variable** legst du den Laufzeitnamen für Tooltip und Bedienhilfen fest. **Beschriftung aus Variable** liefert den sichtbaren Text. Beide Felder akzeptieren STRING oder WSTRING. Die statischen Texte dienen als Ersatz bei fehlenden Werten. Name und Beschriftung ändern keine SPS-Adresse.

Schalte **Zustandstext anzeigen** aus, wenn die Leuchte allein genügen soll. Über **B** und **H** vergrößerst du die Fläche. **Lampengröße %** regelt den Anteil des freien Platzes im Element.

Für bereits gespeicherte Messreihen wähle **Grundelemente → Array-Verlauf**. Verknüpfe den Arraynamen ohne Index und stelle ersten Index, Anzahl und Einheit ein. Für einzelne fortlaufende Messwerte verwende **Trend**.

### Tabellenschalter, Textlisten und Komponenten

Unter **Tabellenspalten** lassen sich sichtbare Felder beschriften und sortieren. Das Zellwerkzeug **Umschalter** schaltet das BOOL der jeweiligen Zeile. Der **Zeilenindex** bleibt dabei unverändert. Laufzeit-Schreibrechte und die veröffentlichten Zeilengrenzen gelten auch für diese Schalter. **Zahleneingabe** schreibt innerhalb des konfigurierten Zellminimums und Zellmaximums. Unter **Zelltextliste** kann eine Anzeigespalte ganzzahlige Werte als Text darstellen.

Unter **Datentypen → Projekttextlisten** eine Liste aus Ganzzahlwerten und Texten anlegen. Ein Auswahlelement oder Statusfeld verwendet die Liste über **Projekttextliste**. Beispielwerte sind -1=Service, 0=Aus und 20=Normal.

**Werkzeug importieren** akzeptiert auch deklarative Komponenten mit Schema 2. Die Komponente wird beim ersten Einfügen als Frame-Seite unter **Komponenten** angelegt. Weitere Instanzen derselben Version verwenden diese Seite. Schnittstellenparameter am eingefügten Frame verdrahten. Projektdateien übertragen die erzeugte Frame-Seite und die Werkzeugdefinition.

~~~json
{
  "schema": 2,
  "id": "geraeteschild",
  "version": "1.0.0",
  "name": "Geräteschild",
  "component": {
    "width": 170,
    "height": 70,
    "parameters": [
      {"name": "Titel", "type": "STRING", "direction": "INPUT"}
    ],
    "elements": [
      {"kind": "Label", "x": 0, "y": 0, "w": 170, "h": 70, "text": "%s", "bind": "Titel"}
    ]
  }
}
~~~

Das Paket unterstützt eine Komponentenseite und die Richtungen INPUT und IN_OUT. Verwendete DUTs müssen im Projekt verfügbar sein. Jede Paketversion erhält ihre eigene Frame-Seite. Am eingefügten Frame unter **Paketversion** eine installierte Version auswählen. Bei identischer Schnittstelle bleiben die Bindungen beim Wechsel und bei der Rückkehr zur vorherigen Version erhalten.


## Eigenschaften im Editor

- **Beschriftung** steuert Titel, Position und Textausrichtung. In einem Rechteck oder Textfeld kann unter **Wertformat** beispielsweise `%.1f °C` stehen. Dann bleibt der Messwert beim Ausblenden des Titels erhalten. `%s` gibt den Wert als Text aus.
- **Leuchtfläche** stellt am Kreis der Signallampe die Farben für Ein, Aus und fehlende Rückmeldung ein. **Darstellung → Fläche** ändert den Hintergrund des Elements. Eine gültige Leuchtfarbe aus der SPS überschreibt die Zustandsfarbe. Ohne gültigen Wert greift wieder die eingestellte Farbe. Farbvariablen verwenden die unteren 24 Bits als RGB.
- **Seitenlayout → Schnellzugriff** aktiviert das Seitenmenü. Bei einer Schaltfläche unter **Schnellzugriff** eine Kategorie, einen Menütitel und optional eine BOOL-Rückmeldung setzen. Der Menüeintrag führt die Klickaktion der Schaltfläche aus. Die Kategorie leeren, um den Eintrag zu entfernen.
- **Tabellenspalten → Zellwerkzeug → Quittieren** sendet in einer veröffentlichten eigenen HMI einen 100-ms-Impuls an das BOOL-Befehlsfeld der jeweiligen Zeile. Dafür eine separate Quittiervariable verwenden. Die Meldung selbst bleibt Aufgabe der SPS.
- **Rahmenzustand** am Frame zeigt den Einschaltzustand mit gelber Fläche und eine Störung mit rotem Umriss. Unter **Seitenlayout → Frames als Kartenraster** ordnet die Runtime die Frames einer festen Seite automatisch an.
