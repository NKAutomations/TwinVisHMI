# Changelog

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
