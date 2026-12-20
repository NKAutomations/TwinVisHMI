# Leitlinien für die Weiterentwicklung

## Produktentscheidungen

- Vorhandene Funktionen ergänzen. Alte Projekte ohne neue Felder öffnen, editieren und veröffentlichen. Feste Koordinaten bleiben Standard. Responsive Seiten und Einführung sind optional.
- Der Nutzer soll den aktuellen Ort sehen und direkt zwischen Projekt, Seiten und Frames, DUTs, ADS, Werkzeugen, Eigenschaften und Runtime wechseln können. Ordner, Suche, sichtbare Auswahl, aufklappbare und verstellbare Bereiche sowie Rückgängig/Wiederholen bei Änderungen prüfen. Keine Pflichtkenntnisse in ST, JSON oder ADS für den Standardweg.
- Wiederverwendung zuerst am leeren Projekt erproben. Parameter innen deklarieren und außen verdrahten. Arraygrenzen, Typen, Richtungen und Indexziele erhalten. Wo eine importierte Seite eine Sonderregel braucht, einen allgemeinen konfigurierbaren Ersatz einplanen.
- Keine zusätzlichen Schaltgesten erfinden. Befehl, tatsächliche Rückmeldung, ausstehende Bestätigung und fehlender Wert müssen unterscheidbar bleiben. Ein Taster muss auch nach Abbruch zurückgenommen werden. SPS-Farben haben bei Meldungen Vorrang. Status zusätzlich erkennbar beschriften.
- Editor, Vorschau, lokale Runtime und LAN getrennt prüfen. Entwurfsänderungen dürfen eine laufende Veröffentlichung nicht still ändern. Editor und Konfiguration bleiben lokal.

## Änderungen absichern

1. Vor dem Editieren den Arbeitsbaum und bestehende Tests ansehen. Kleine Testdaten ohne Anlagenbezug verwenden. Fehler zuerst nachstellen und den zugehörigen Test ergänzen.
2. Beim Ändern eines Elements Einfügen, Eigenschaften, Speichern, erneutes Öffnen, Vorschau, Publikation, Rendering sowie Lese- und Schreibregeln gemeinsam prüfen. Neue Eigenschaften mit kompatiblen Vorgaben laden. Bei Versionswechseln Rückkehr vorsehen.
3. ADS-Rechte serverseitig kontrollieren. Für LAN-Bedienung nur veröffentlichte Aktionen mit passendem Ziel, Typ, Index, Bereich und Rolle zulassen. Keine allgemeine Freigabe auf Basis eines vom Browser gesendeten Pfads. Keine Verbindung zur Haus-SPS für automatisierte Schreibtests.
4. Keine importierten Skripte ausführen. Paketfehler und Konflikte vor dem Übernehmen zeigen. Bei Abbruch bleibt das Projekt unverändert.
5. Tests und Grenzen nach TESTING festhalten. Bedienhilfe und README erst an tatsächlich nutzbare Funktionen anpassen. Vor einem Commit `git diff --cached --stat` und Inhalt prüfen. Auch ignorierte Daten dürfen nicht in Screenshots, Beispielprojekte oder Dokumentation gelangen.

## Übergabeformat

Pro Paket in PROGRESS genügen Kennung, getestetes Verhalten, Befehl und Ergebnis, offene Abnahme und nächster Einstieg. Bei Widersprüchen zählen der aktuelle Code und reproduzierbare Befunde für den Iststand und PLAN für das Ziel. Frühere Testerfolge sind kein Beleg für neue Funktionen.
