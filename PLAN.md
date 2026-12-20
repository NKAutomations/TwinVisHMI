# TwinVis Studio · Entwicklungsstand

Ziel ist ein allgemeiner HMI-Designer. Eine Anlage mit der Komplexität von HomeAutomation soll sich in einem leeren Projekt aufbauen, veröffentlichen und bedienen lassen.

## Nächster Ausbau · Entwurf zur Umsetzung

Die folgenden Arbeitspakete beschreiben geplante Funktionen. Bestehende Projekte behalten ihr Koordinatenlayout und ihre Bindungen. Neue Funktionen kommen schrittweise hinzu. Der Browser bleibt die gemeinsame Oberfläche für Designer und Runtime, die Windows-EXE startet die lokale Installation.

### 1. Zustände und Lesbarkeit zuerst

- **Meldungen vor Logs.** Der Tabellenrenderer blendet Farbspalten aus und liest bei `.arrLog` nur `sText`. Farbwerte als unsichtbare Bindungen pro sichtbarer Zeile mitlesen. `nColor` auf den Meldungstext, `dwFarbe` gemäß Zellvorlage und `dwTextColor` sowie `dwBackgroundColor` auf Logzellen anwenden. Farbformat, Bytefolge, Alpha und den gültigen Wert null mit Referenzwerten prüfen. Hover und Auswahl über Rand oder Markierung darstellen. Zeit, Quittierung und Priorität bleiben eigenständig. Bei fehlenden Werten auf das Design zurückfallen. Freigegebene Lesepfade des LAN-Viewers beim Veröffentlichen prüfen.
- **Temperatur und Thermostat.** Große, gleich formatierte Istwerte mit Einheit. Boost, Antriebsbewegung, Fehler und fehlende Daten getrennt und zusätzlich zur Farbe mit Symbol oder Text anzeigen. Die Heizkreis-Struktur und direkt gebundene Temperaturwerte als zwei Eingangsvarianten testen. Nur tatsächlich vorhandene Signale anzeigen.
- **Typografie.** Gemeinsame Stile für Messwerte, Beschriftungen, Tabellen und Überschriften. Aktive Kopfanzeigen bekommen einen zum Hintergrund passenden Vordergrund. Für normalen Text mindestens 4,5 zu 1 Kontrast anstreben. Individuelle Vorgaben bleiben editierbar.
- **Abnahme.** Farbtests mit Schwarz, Rot, Gelb, Cyan und Grün. Auswahl, Scrollen, wechselnde Zeilen, fehlende Werte und Wiederverbindung in Vorschau, lokaler Runtime und LAN prüfen. Alle Zustände mit Testdaten auslösen. Reale Anlage lesend vergleichen.

### 2. Grundriss und Bildschirmfläche

- Der Schnellzugriff ist absolut positioniert, ebenso der Tasterumschalter. Ein gemeinsamer Seitenbereich bekommt eine feste Kopfzeile mit den Ansichten Übersicht, Aktor und Taster. Beim Einblenden der Taster wechselt der Inhalt, die Auswahl bleibt erhalten. Der Schalter zum Einblenden der Symbole im Grundriss bleibt unabhängig bedienbar. Schmale Geräte öffnen den Bereich als verschiebbares Blatt am unteren Rand.
- Die untere Navigation bekommt einen sichtbaren Griff und eine Schaltfläche. Ein- und Ausklappen per Klick, Tastatur oder Wischgeste mit kurzer Animation. Vertikales Scrollen und Tasterbetätigung dürfen keine Wischaktion auslösen. Reduzierte Bewegung berücksichtigen. Als allgemeines ausklappbares Panel anbieten.
- Den derzeitigen 16-Pixel-Arbeitsrand in der Runtime entfernen. Bei gleichem Seitenverhältnis füllt der Inhalt den Bildschirm. Abweichende Formate bieten proportional einpassen, flächig füllen mit Beschnittvorschau oder optional responsive Anordnung. Wichtige Bedienelemente vor Beschnitt warnend markieren. Für Grundrisse bevorzugt proportional skalieren und freie Fläche für Bedienfelder nutzen.
- **Abnahme.** Desktop, Tablet in beiden Ausrichtungen und Smartphone testen. Alle Tasten erreichbar, kein überdeckter Text, keine ungewollte Verzerrung, keine verlorene Auswahl und keine Positionssprünge bei Live-Daten.

### 3. LAN-Betrieb im Editor konfigurieren

Unter **Runtime → Netzwerk** pro Veröffentlichung Adresse, Port, Transport, Anmeldung und Bedienrechte separat einstellen. Adresse zum Kopieren und aktiven Modus anzeigen. Bestehende Installationen behalten zunächst HTTPS, Anmeldung und Lesemodus.

| Auswahl | Geplantes Verhalten |
|---|---|
| HTTP ohne Anmeldung | Direkter Aufruf im gewählten LAN, wahlweise Anzeigen oder nach ausdrücklicher Freigabe Bedienen. Jeder erreichende Client besitzt dieselben Rechte. |
| HTTPS ohne Anmeldung | Verschlüsselte Übertragung, gemeinsame konfigurierte Rechte. |
| HTTPS mit Konten | Eigene lokale Benutzer anlegen, Passwort ändern, Konto deaktivieren, Rolle Anzeigen oder Bedienen zuweisen. Passwörter mit einer etablierten Passwort-Hashfunktion speichern. |

Der aktuelle Viewer akzeptiert nur Leseanfragen. Für Bedienung ausschließlich veröffentlichte Aktionen über die bestehende ADS-Prüfung ausführen. Projekt, Ziel, Datentyp, Indizes, Wertebereich und Tasterrücknahme serverseitig kontrollieren. Zugriffe auf das gewählte lokale Netz beschränken, Host und Origin prüfen. Editor und Konfiguration bleiben lokal. Keine Passwörter über unverschlüsseltes Basic Auth senden. Zugangsdaten, Zertifikate, Zieladressen und Protokolle bleiben außerhalb des Git-Repos.

**Abnahme.** Zweites Gerät im LAN, zwei parallele Clients, gesperrte Pfade, Rollenwechsel, abgebrochene Tasterbetätigung und Wiederanlauf prüfen. Schreibtests am isolierten ADS-Ziel mit Rücklesen. Auf bestehende Lesesitzungen und die Trennung von Entwurf und Veröffentlichung achten.

### 4. Werkzeugbibliothek und Designs

Die vorhandene Werkzeugliste erhält aufklappbare Kategorien, Suche, Vorschaukacheln und eine kurze Bedienhilfe pro Werkzeug. Klick oder Ziehen erzeugt eine Instanz. Beim Ablegen einer SPS-Variablen schlägt der Designer kompatible Werkzeuge vor. Die Instanz zeigt notwendige Eingänge, optionale Rückmeldungen, Einheit und die Vorschau der Zustände.

| Kategorie | Werkzeug | Bindungen und Funktion |
|---|---|---|
| Schalten | Dreh- und Wippschalter | BOOL-Befehl umschalten, separate BOOL-Rückmeldung für tatsächliche Stellung, unbestätigten Zustand kenntlich machen. |
| Schalten | Druck- und Leuchttaster | Beim Drücken setzen, beim Loslassen zurücknehmen. Leuchtring über eigene Rückmeldung steuern. Abbruch und Verbindungsverlust prüfen. |
| Anzeigen | Signallampe und Statusfeld | BOOL oder ENUM auf Symbol, Text und Farbe abbilden. Unbekannt getrennt von Aus darstellen. |
| Messinstrumente | Rundinstrument, Halbkreis, Balken und Füllstand | Numerischen Istwert mit Minimum, Maximum, Einheit, Nachkommastellen und frei konfigurierbaren Farbzonen verbinden. Optional Sollwertmarke. Ungültige Werte als fehlend kennzeichnen. |
| Gebäude | Thermostat und Jalousie | Istwert, optionaler Sollwert, Status sowie getrennte Befehle über typisierte Parameter. Fehlende optionale Funktionen ausblenden. |
| Daten | Meldungstabelle, Log und Trend | Array oder Messreihe binden, Zeit, Text, Statusfarben, Auswahl und bei Bedarf Indexziel konfigurieren. |
| Navigation | Klapppanel, Register und Seitenmenü | Inhalt oder Frame zuweisen, Öffnungsrichtung, Griff, Bewegung und Standardzustand wählen. |

**Design und Version getrennt wählen.** Modern, Classic und Retro als Projektstile mit Farben, Schrift, Abständen und Instrumentengestaltung. Jede Instanz erbt den Projektstil oder erhält eine lokale Abweichung. Beispiel: Ein Retro-Tacho behält beim globalen Wechsel seine Skala und Bindung. SPS-Meldungsfarben haben Vorrang. Werkzeugversionen projektbezogen fixieren und Aktualisierungen mit Vorschau, Kompatibilitätsprüfung und Rückkehr zur vorherigen Version anbieten.

**Eigene Werkzeuge importieren.** Geplantes Paket mit Manifest, stabiler ID, Version, Kategorie, Vorschau, Hilfetext, benötigten DUTs, Parametern, Bindungsrichtungen, Standardwerten und deklarativem Aufbau aus vorhandenen Elementen und Frames. Beim Import Inhalt, Typen, Abhängigkeiten, Namenskonflikte und Versionskompatibilität anzeigen. In einem Schritt übernehmen oder vollständig abbrechen. Keine Skriptausführung aus importierten Paketen. Ein visueller Werkzeugbaukasten ist eine spätere Erweiterung.

### 5. Optionaler Einstieg und responsive Seiten

- Auf einer leeren Seite eine kurze Einführung anbieten. **Überspringen**, **Nicht erneut anzeigen** und später **Hilfe → Einführung** vorsehen. Der direkte Einstieg in die Arbeitsfläche bleibt verfügbar.
- Den festen Designer um optionale Container für Zeile, Spalte, Raster und Breitenwechsel erweitern. Ein fester Grundriss kann in einem flexiblen Container liegen. Gemeinsame Bindungen über Bildschirmvarianten hinweg nutzen. Vorschau für freie Breite, Tablet und Smartphone anbieten.
- Für neue Bausteine dieselbe Darstellung in Designer und Runtime verwenden. Bestehende Sonderregeln für einzelne Importseiten schrittweise durch konfigurierbare Eigenschaften ersetzen. Bei Live-Änderungen nur betroffene Elemente aktualisieren.
- **Abnahme.** Eine unerfahrene Person erstellt eine Seite mit BOOL-Schalter, separater Rückmeldung, Temperaturinstrument und ausklappbarem Menü. Ziel sind fünf Minuten bis zur Vorschau bei eingerichteter Route. Den Ablauf mit und ohne Einführung prüfen. Ein älteres Projekt muss sich öffnen, bearbeiten und erneut veröffentlichen lassen.

## Bisheriger Entwicklungsstand

| Bereich | Aktueller Stand | Nächste Lücke |
|---|---|---|
| Targetbrowser | TMC und projektweite DUTs, aufklappbare Struktur-Arrays, verschachtelte Felder, negative Untergrenzen, mehrdimensionale Indizes und Typaliase | Online-Upload nutzt die veröffentlichte ADS-Typtabelle. Exotische Typen und weitere Runtime-Versionen sollen separat abgenommen werden. |
| Frame-Schnittstellen | Die Unterseite deklariert ihre Parameter. Die Instanz verdrahtet sie. Importierte VISUs übernehmen vorhandene Deklarationen. Der Frame löst Pfade bis zum Unterfeld auf. | Typkompatibilität an jeder Verbindung anzeigen, Richtungen und Pflichtparameter prüfen sowie Referenzen bei Umbenennungen nachführen |
| DUT-Katalog | Mehrfach- und Ordnerimport, eigene Deklarationen, Bearbeiten bestehender Typen. Unterstützt Strukturen, Arraygrenzen, Aliase und einfache Enums. | Weitere IEC-Varianten und Konstantenausdrücke abdecken. Typänderungen mit Versionsverlauf und einem Konfliktdialog verbinden. |
| ADS-Laufzeit | Festes Intervall, echte ADS-Notifications, zyklische Rückfallwerte, skalarer Schreibbetrieb | Lastgrenzen, mehrere Clients, Protokollierung und Wiederanlauf in einer längeren Laufzeitprüfung abnehmen |
| Visuelle Bedienung | Helle Bedienoberfläche, vorhandene Schnellzugriffe und getrennte Runtime ohne Editorleiste | Originalansichten seitenweise auf Geometrie, Zustandsfarben und Sonderfälle vergleichen. Bedienbarkeit auf Geräten abnehmen. |
| Neuprojekt und Veröffentlichung | Leeres Projekt, Layout, Revisionen, Typkatalog, Bindung, Frame, Laufzeit und Veröffentlichung sind verzahnt. | Der neu aufgebaute Aktorbereich ist geprüft. Darauf aufbauend komplexe Zeitprogramme, Mehrfachaktionen, Service-Dialoge und Diagnosefunktionen von Grund auf nachbauen. |
| Anlagenbetrieb | Lesen und Schreiben auf isolierten Testzielen geprüft, lesender ADS-Notification-Test auf originaler Steuerung | Schaltwirkung, Sicherheitsgrenzen und Ausfallverhalten für die freigegebenen Anlagenfunktionen prüfen |

## Abnahmetest für den Neuaufbau

Eine Seite als Frame anlegen. Zwei DUTs importieren, einen davon über ein Array im anderen verwenden. Den Strukturparameter auf der Unterseite deklarieren, ein untergeordnetes Feld binden und den Frame in einer zweiten Seite instanziieren. Das gewünschte Arrayelement muss in der Vorschau bis zum Unterfeld aufgelöst werden. Ein Browser-Test deckt diesen Ablauf ab. Ein unabhängiges Aktorprojekt prüft zusätzlich Auswahl, Freigabe, Sollwert, Rückmeldung und Störung in der veröffentlichten Runtime.

Prüfprotokolle mit lokalen Anlageninformationen liegen ausschließlich unter **data/**.
