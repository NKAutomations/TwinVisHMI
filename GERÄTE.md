# Von der leeren Seite zur Gerätebedienung

## Ein Gerät mit Rückmeldung

1. Erstelle ein Projekt und wähle auf der leeren Seite **Gerätebaustein einfügen**. Unter **Werkzeuge → Gerätebausteine** findest du außerdem einen Taster und eine Schaltzeit.
2. Wähle den eingefügten Frame. Verbinde **Command** mit dem BOOL-Befehl, **Feedback** mit der tatsächlichen Rückmeldung und **Fault** mit der Störmeldung. Bei einem Taster gibt es nur die ersten beiden Felder.
3. Öffne **Bindungsweg** am Parameter. Der Pfad zeigt, welche Verknüpfungen die übergeordneten Frames übergeben. Er beschreibt die Projektkonfiguration. Die Typprüfung allein bestätigt keine Schreibrechte.
4. Mit **Unterseite öffnen** bearbeitest du die gemeinsam verwendete Vorlage. Über den Pfad oberhalb der Zeichenfläche kommst du zurück. Eine Änderung der Vorlage betrifft alle Instanzen.

## Mehrere Geräte mit einer Detailseite

Angenommen, die SPS liefert `Demo.Motoren` als `ARRAY[1..3] OF ST_Motor`. Der Typ enthält die Felder `Name`, `Start` und `Aktiv`. Verwende für die ersten Versuche eine Simulation.

1. Übernimm die Typen und die Arrayvariable in den Variablenkatalog. Lege eine Seite **Motordetail** an. Erstelle in der Seitenschnittstelle den Parameter **Motor** vom Typ **ST_Motor**. Wähle für eine reine Anzeige nur Lesen. Für einen Befehl muss die Schnittstelle Schreiben erlauben.
2. Verbinde innerhalb der Seite eine Beschriftung mit `Motor.Name`, eine Statusanzeige mit `Motor.Aktiv` und den Befehl mit `Motor.Start`. Wähle je nach tatsächlicher SPS-Funktion Tasten oder Umschalten.
3. Füge auf der Startseite eine Tabelle ein. Verbinde die Variable `Demo.Motoren`, setze den ersten Index auf 1 und die Zeilenzahl auf 3. Wähle die Spalten Name und Aktiv.
4. Klicke **Eigene Auswahl pro Fenster anlegen**. Die Auswahl wird lokal als Ganzzahl geführt. Ein zweites Tablet kann ein anderes Gerät anzeigen.
5. Öffne **Detail-Frame verknüpfen**, wähle **Motordetail · Motor** und klicke **Verknüpften Frame einfügen**. Platziere ihn neben der Tabelle. Verbinde gegebenenfalls weitere Parameter. Bei leerer Trefferliste prüfe zuerst Typ, Arraygrenzen und Parameterzugriff.
6. Prüfe jede Zeile mit eindeutig unterschiedlichen Gerätenamen. Teste danach zwei Fenster und kontrolliere das Ziel jedes Befehls vor dem Betrieb an echten Geräten.

## Schaltzeit und Aktionen

Der Baustein **Schaltzeit** verwendet zwei INT-Werte für Stunde und Minute und ein BOOL für die Freigabe. Verwende pro Zeitprofil eine Instanz. Der Eingabedialog prüft die Bereiche 0 bis 23 und 0 bis 59. Die eigentliche Zeitsteuerung bleibt in der SPS.

Unter **Lokale Aktion hinzufügen** kannst du lokale Werte setzen und eine Zielseite öffnen. Das optionale Feld **Nur wenn** begrenzt einen Schritt auf TRUE oder FALSE. Die Bedingungen werden vor dem Schalten ausgewertet. Ein unbekannter Bedingungswert bricht die Folge ab. Mit **Vor den Schritten → Umschalten** wird die gebundene BOOL-Variable zuerst umgeschaltet. In der verbundenen Runtime müssen Schreibzugriff und Rücklesen erfolgreich sein, bevor die lokalen Schritte übernommen werden. Das Rücklesen des Befehls ersetzt keine mechanische Rückmeldung. Für einen gehaltenen Taster verwende die eigenständige Aktion **Tasten**.

Speichere und veröffentliche das Projekt. Nach einem Transfer müssen ADS-Ziel und lokale Berechtigungen auf dem Zielrechner eingerichtet werden.

## Schnellzugriff und Grundriss

Aktiviere auf der Seite **Schnellzugriff**. Verbinde einen Frame mit einer Unterseite und deren Parametern. Aktiviere am Frame **Details im Schnellzugriff** und trage Kategorie und Menütitel ein. Sowohl die Kachel auf dem Plan als auch der Eintrag in der Liste öffnen dieselbe Detailseite. Über **Übersicht** kehrst du zur Liste zurück.

Für eine kompakte Anzeige ohne Detailkachel wählst du im Bereich **Rahmenzustand** die **Darstellung in Runtime**. Position erwartet einen Prozentwert. Temperatur erwartet einen Zahlenwert in °C und hat optionale BOOL-Rückmeldungen für Störung, Boost und Antrieb. Navigation zeigt einen eigenen Titel und öffnet die gewählte Seite. Mit **Dynamik → Mit Menü einklappen** lassen sich auch andere Elemente gemeinsam ausblenden.

Bei einem Kartenraster kannst du den Platz für Kopf- und Fußzeile in den Seitenkoordinaten reservieren. Markiere einen gemeinsamen Navigationsrahmen als **Außerhalb des Rasters**. Dann bleibt seine selbst gewählte Position erhalten.

## Betriebsart eines Befehls

Wähle an einer Schaltfläche **Verhalten → Aktion → Modusschalter**. Für den BOOL-Befehl `Demo.Motoren[1].Start` und das ganzzahlige Feld `Demo.Motoren[1].Betriebsart` trägst du als Modusfeld nur `Betriebsart` ein. Die beiden Variablen müssen in derselben Struktur liegen. 0 bedeutet Tasten und 1 Umschalten. Alle anderen Werte sperren die Bedienung. Die Runtime prüft den Wert vor dem Befehl erneut. Eine laufende Taste darf auch nach dem Wechsel losgelassen werden.

## Profile, Tabellen und Änderungen

Füge ein leeres **Register** ein und klicke **Zeitprofile anlegen**. Trage für jedes Profil eigene Werte für Hour, Minute und Enabled ein. **Register duplizieren** kopiert auch die Bindungen. Ändere sie, wenn das neue Profil andere Daten verwenden soll. Eine solche Seite kannst du je Raum mit eigenen Schnittstellenparametern aufrufen.

Unter **Tabellenspalten → Breite und Status** bestimmt 0 die Breite automatisch. Werte von 1 bis 12 legen relative Anteile fest. Wähle **Störung** für eine rote Anzeige bei TRUE oder **Ein/Aus** für die Betriebsanzeige.

Zum Umbenennen eines Schnittstellenparameters verwende die bestehende Zeile im Formular. TwinVis passt direkte Bindungen und Aufrufe in Frames und Registern zusammen an. Die freie Bearbeitung der ST-Deklaration ordnet gelöschte und neue Namen nicht automatisch einander zu. Prüfe danach die Bindungswege.

## Gerätekachel mit Symbol oder Messwert

Lege eine Seite für die Gerätebedienung an und verbinde sie auf dem Grundriss über einen Frame. Aktiviere den Schnellzugriff der Seite und **Details im Schnellzugriff** am Frame. Wähle anschließend im Bereich **Inhalt** ein Bild oder importiere ein PNG. Die Kachel zeigt das Symbol, die Seitenleiste den Menütitel. Für eine Temperaturkachel wähle stattdessen **Darstellung in Runtime → Temperatur** und verbinde Messwert und Rückmeldungen. Eine Kachel öffnet auf einem schmalen Bildschirm auch das geschlossene Detailmenü.

Über **Eingeschaltet wenn** und **Störung wenn** legst du die Zustände der Kachel fest. Ein fehlender Anzeigewert kann bei formatierten Texten einen Ersatztext erhalten. Für einen Taster, der gleichzeitig einen Messwert oder Gerätenamen zeigt, verbinde **Variable** mit der Anzeige und **Schaltvariable** mit dem BOOL-Befehl. Die zweite Variable gilt bei den Aktionen Tasten und Umschalten. Eine leere Schaltvariable verwendet die Anzeigevariable selbst.

## Verschachtelte Tabellen

Eine Detailseite kann eine Tabelle mit der Bindung `Motor.Meldungen` enthalten, während der aufrufende Frame den Motor über die lokale Zeilenauswahl bestimmt. Lege den ersten Index und die Anzahl der Meldungen in der inneren Tabelle fest. Die Runtime berücksichtigt die Arraygrenzen beider Ebenen. Teste die erste und letzte Zeile pro Gerät und prüfe nach einem Wechsel, ob die Meldungen zum neuen Gerät gehören.
