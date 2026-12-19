# TwinVis Studio · Entwicklungsstand

Ziel ist ein allgemeiner HMI-Designer. Eine Anlage mit der Komplexität von HomeAutomation soll sich in einem leeren Projekt aufbauen, veröffentlichen und bedienen lassen.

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
