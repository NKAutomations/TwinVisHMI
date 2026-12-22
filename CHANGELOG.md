# Changelog

## 1.0.0-rc.2

- Die eigenständige Runtime liest auch verschachtelte Logtabellen über GVL-Aliase mit lokalem Geräteindex. Zuvor konnten Meldungstext und Farben leer bleiben.
- Die Grenzen für Gerät und Tabellenzeile bleiben wirksam. Direkt vorhandene ADS-Symbole behalten Vorrang. Schreibfreigaben bleiben unverändert.
- Nach dem Update die Runtime neu starten. Bestehende Projekte mit hinterlegten Aliasen müssen nicht erneut veröffentlicht werden.

## 1.0.0-rc.1

- Gerätekacheln mit eigenem Bild, Detail-Frame, dynamischem Titel und Ersatztext konfigurieren.
- Tasten und Umschalter können Befehl und Rückmeldung getrennt binden.
- Verschachtelte Tabellen berücksichtigen Geräteauswahl und Zeilengrenzen bei der Lesefreigabe.
- Gruppierte Bedingungen mit UND, ODER und Negation sowie lokale Konstantenauflösung verbessert.
- Bestehende Projektformate bleiben lesbar. Die Anlagenabnahme steht noch aus.

## 0.2.0

- Gerätebausteine für Schalter, Taster und Schaltzeiten sowie Registervorlagen für Werktag, Wochenende und Sondertag.
- Detailkacheln im Schnellzugriff, Temperatur- und Positionsanzeigen sowie einklappbare Navigation für eigene Projekte.
- Frei benannte Modusschalter mit serverseitiger Prüfung der Betriebsart. Bedingte lokale Schritte nach bestätigtem Umschalten.
- Lokale Auswahl pro Fenster und verknüpfte Detail-Frames. Verschachtelte Arrayindizes werden innerhalb der bekannten Grenzen aufgelöst.
- Umbenennen von Schnittstellenparametern im Formular aktualisiert Verknüpfungen. Der Projekttransfer übernimmt geerbte Schnittstellen.
- Touch-Eingabe mit Grenzprüfung, Statusdarstellung und relative Spaltenbreiten. Kartenraster mit Platz für Kopf- und Fußzeile.

- Separater LAN-Starter und lokale ADS- und LAN-Einstellungen je Projekt.
- Seiteninhalt unter Seiten, überarbeiteter Schnittstellendialog, getrennte Datentypen und Textlisten mit Import und Löschfunktion.
- Projektdatei per Speicherdialog in unterstützten Browsern.


## 0.1.9

- Die LAN-Runtime kann in Webseiten wie Lovelace eingebettet werden.
- Einbettung und Schaltbefehle mit simuliertem ADS getestet.

## 0.1.8

- Überarbeitete Werkzeugeigenschaften, Mehrfachauswahl und anpassbare Beschriftungen.
- Signallampenfarben und SPS-Farbvariablen für Flächen, Text und Rahmen.
- Konfigurierbarer Schnellzugriff, Rahmenzustände und Quittierimpulse in Tabellen.
- Erweiterte Tests für eigene Projekte, LAN-Betrieb und den Vergleich mit der Hausvisualisierung.

## 0.1.7

- Variablentypen erscheinen direkt im Eingabefeld und als Tooltip. Die Beschriftungsposition lässt sich unter Darstellung wählen.
- Lange Seitennamen überlappen sich nicht mehr. Das Reitermenü schließt alle, andere oder rechts liegende Reiter.
- Gemeinsame Funktionstasten für Tast- und Schaltbetrieb berücksichtigen den aktuellen SPS-Modus bei der Schreibfreigabe.

## 0.1.6

- Typisierte lokale HMI-Variablen, Aktionsfolgen und indizierte Detail-Frames.
- Kategorien und Rückmeldungen im Seitenmenü sowie BOOL-Schalter, Zahleneingaben mit Grenzen und Textlisten in Tabellen.
- Projekttextlisten, editierbare Polygone und Elementgruppen.
- Deklarative Werkzeugpakete für wiederverwendbare Frame-Seiten mit Versionswechsel bei identischer Schnittstelle.

- TwinCAT-2-Ports 801, 811, 821 und 831 sind auswählbar.
- Signallampen skalieren mit der Fläche. Anzeigeelemente erhalten Optionen für Beschriftung, Zustandstext und Ausrichtung.
- Typangaben an Variablenfeldern sowie dynamische Namen und Beschriftungen ergänzt.
- Array-Verlauf, Kippschalter und Potentiometer in den Grundelementen ergänzt.

## 0.1.5

- Projekte lassen sich samt Entwurf, Veröffentlichung, Typkatalog und Bildern als Projektdatei übertragen. ADS-Ziele und lokale Zugangsdaten bleiben am jeweiligen PC.
- „Studio beenden“ steht in der Titelleiste des Editors.

## 0.1.4

- Korrigiert das Anlegen leerer Seitenordner aus der Seitenleiste.

## 0.1.3

- Einstellbare Schaltertexte, Symbolgröße und Ausrichtung. Schreibbestätigungen bleiben im Hintergrund.
- Gerätebreite für feste und responsive Arbeitsflächen, Hinweise auf erwartete Bindungstypen, leere Seitenordner und Aktionen für Seiten und Elemente.
- Studio lässt sich aus dem Editor beenden.

## 0.1.2

- TwinVis findet TwinCAT unter dem klassischen Installationspfad, unter `Program Files (x86)\Beckhoff` und über die in Windows hinterlegten TwinCAT-Pfade. Das gilt für Routenmanager, Routenliste und x64-ADS-Bibliothek.
- Routenanlage berücksichtigt verschiedene Versionen des Beckhoff-Cmdlets. Falls die installierte Version Zugangsdaten oder den manuellen Dialog benötigt, öffnet TwinVis den Routenmanager.

## 0.1.1

- Runtime-Klicks und Fingertipps bleiben auch dann erhalten, wenn in derselben Zeit neue ADS-Werte ankommen.
- Beim Wechsel auf eine Seite mit verzögerten ADS-Werten bleibt die Navigation nutzbar. Ein kleiner Ladehinweis zeigt, dass Werte noch eintreffen.
- Regressionstest für Maus, Touch, Auswahl, Seitenwechsel und einmalige SPS-Schaltanforderung.

## 0.1.0

Erste Ausgabe von TwinVis Studio für Windows x64.

### Designer

- Eigene HMI-Projekte mit Seiten, Ordnern, Frames und getrenntem Veröffentlichungsstand.
- Optionale Einführung, feste oder responsive Seiten, verstellbare Bereiche und Modern-, Classic- und Retro-Designs.
- Werkzeugbibliothek mit Schaltern, Tastern, Statusfeld, Rundinstrument, Halbkreis, Balken und Füllstand. Messinstrumente unterstützen Farbzonen und Sollwertmarken.
- Thermostat mit Sollwertbedienung, Jalousie mit einzelnen Impulsbefehlen, Live-Trend, Meldungs- und Logtabelle, Register, Seitenmenü und Klapppanel.

### TwinCAT und Runtime

- ADS über den lokalen TwinCAT-Router, Online-Typen und TMC-/DUT-Import. Der Variablenbaum löst verschachtelte Strukturen und Arrays auf.
- Veröffentlichte Runtime im Browser oder Vollbild. LAN-Betrieb aus dem Editor mit HTTP oder HTTPS und optionalen lokalen Konten.
- Schreiben über projektbezogene Freigaben mit Rücklesen, Wertebereichsprüfung und Tasterrücknahme.
- Portables Windows-Paket mit eingebetteter Python-Laufzeit. Der Launcher erkennt inkompatible laufende Studio-Prozesse.

### Bekannte Grenzen

- Der Trend hält seine Messreihe für die laufende Browsersitzung. Zusammengesetzte Werkzeugpakete mit verwalteten DUT-Abhängigkeiten sind noch in Arbeit.
- ADS- und LAN-Funktionen wurden automatisiert mit isolierten Zielen geprüft. Die vollständige Abnahme importierter Projekte und der Betrieb auf einem zweiten physischen LAN-Gerät stehen noch aus.
- Hausprojekte, Routen, Kennwörter, Zertifikate und Anlagenprotokolle gehören in die lokale Installation.

