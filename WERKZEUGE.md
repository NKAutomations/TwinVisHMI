# Werkzeuge und Eigenschaften auf dem Weg zu 1.0

Ausgangspunkt sind [#17](https://github.com/NKAutomations/TwinVisHMI/issues/17) und [#18](https://github.com/NKAutomations/TwinVisHMI/issues/18). Der erste Prüfstand ist ein leeres Projekt. Die lokale Hausvisu dient anschließend zum Vergleich. Importdaten dürfen keine Voraussetzung für eine Funktion sein.

## Befund

Der Inspektor in web/studio.js erzeugt viele Felder für jedes Element. Der Renderer entscheidet unabhängig davon, welche Werte er nutzt. Darum kann ein Feld korrekt gespeichert sein und trotzdem auf der Fläche wirkungslos bleiben. Beispielhaft übersprang das ältere Messgerät die gemeinsame Positionierung. Beim Schalter bestimmte der verfügbare Platz im Flex-Layout, ob die Textausrichtung sichtbar wurde. Bei der Lampe liegt der Leuchtkreis innerhalb der separat eingefärbten Fläche.

Die meisten importierten Elemente sind Rechtecke und Frames. Rechtecke dienen auch als Wertanzeigen und Bedienflächen. Eine Beschriftung kann dort zugleich einen formatierten Messwert enthalten. Ein Frame benötigt dagegen vor allem eine Unterseite und deren Parameter. Ein identischer Katalog für beide erschwert den Nachbau. Auch Sonderbehandlungen nach Seitennamen im Renderer müssen durch konfigurierbare Eigenschaften ersetzbar werden.

## Reihenfolge und Abnahme

| Paket | Arbeit | Nachweis |
|---|---|---|
| W01 | Beschriftung, Zustand, Leuchtfläche und SPS-Farben trennen. Doppelte Aktionen entfernen. | Vier Instrumente, Schalter und Lampe im leeren Projekt geprüft. Auch Aus, fehlende Rückmeldung und ungültige Farbwerte sind geprüft. |
| W02 | Für jeden Typ in kinds und jede Vorlage die unterstützten Felder, Standardwerte und Abhängigkeiten gemeinsam definieren. Mit Rechteck, Textfeld, Schalter und Frame beginnen. Bei gemischter Auswahl nur gemeinsame Felder ändern und unterschiedliche Werte kennzeichnen. | Jedes angebotene Feld bewirkt eine sichtbare oder funktionale Änderung. Eine gemeinsame Größenänderung erhält individuelle Bindungen. Rückgängig, Speichern und erneutes Öffnen prüfen. |
| W03 | Statischen Titel, dynamischen Titel, formatierten Messwert und Rückmeldung getrennt behandeln. Für historische Textformate eine kompatible Voreinstellung erhalten. Messgerät, Histogramm, Bilder und überlagerte Titel einbeziehen. | Titel ausblenden erhält Wert und Einheit. Vier Positionen mit drei Ausrichtungen bei kleinen und großen Elementen prüfen. Keine verdeckten Eingaben oder Diagramme. |
| W04 | Eigenschaften nach Aufgabe ordnen. Bei Frames die Schnittstelle, bei Tabellen die Spalten, bei Tastern Befehl und Rückmeldung zuerst zeigen. Aktion bestimmt sichtbare Ziele und Datentypen. Erweiterte Felder einklappen. Suche öffnet Treffer und stellt anschließend die vorherige Ansicht wieder her. | Einsteiger legt eine Lampe und einen Taster ohne Kenntnis der internen Feldnamen an. Eine Anzeige benötigt keine Schaltkonfiguration. Versteckte Werte bleiben beim Umschalten erhalten. |
| W05 | Farbquellen für Fläche, Text, Rahmen, Leuchtkreis und Tabellenzellen prüfen. Quelle im Variablenbaum typgerecht filtern. Gültige SPS-Farbe hat Vorrang, bei fehlendem Wert auf Zustand und Grundfarbe zurückfallen. | Schwarz, vorzeichenbehaftete Werte, fehlende Werte und Wiederverbindung in Editor und Runtime prüfen. Meldung und Log mit unterschiedlichen Zeilenfarben nachbauen. |
| W06 | Einen Geschossbereich, eine Aktortabelle mit gemeinsamem Detail-Frame, Funktionstasten und Meldungen samt Quittierung aus leeren Seiten erstellen. Danach Zeitprogramme und Diagnose prüfen. Sonderregeln für Seitennamen einzeln durch Optionen ersetzen. | Frei gewählte Seitennamen, drei Geräte, lokale Auswahl pro Fenster, simuliertes ADS, Projekttransfer und LAN-Ansicht. Erst danach Vergleich mit dem bestehenden Projekt auf Desktop und Tablet. |

Pro Paket in PROGRESS.md festhalten, was im Editor gebaut und in der veröffentlichten Runtime geprüft wurde. Offene Abweichungen einzeln benennen. Eine erfolgreiche Darstellung des Imports allein belegt noch keinen vollständigen Nachbau.
