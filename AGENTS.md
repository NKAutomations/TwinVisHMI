# TwinVis Studio · Einstieg für die nächste Sitzung

Arbeite auf Deutsch. Der Nutzer will einen allgemeinen HMI-Designer, mit dem sich auch eine komplexe Hausvisualisierung von null aufbauen lässt. Die importierte Anlage ist ein Vergleichsfall. Bestehende Projekte und Bedienabläufe erhalten. Der Browser bleibt, die EXE startet die lokale Installation.

1. Lies zuerst [PROGRESS.md](PROGRESS.md) und prüfe `git status -sb`. Im ursprünglichen Arbeitsordner liegt begonnener Produktcode. Bewahre ihn einschließlich `web/widgets.js`. Ein Checkout von `beafaec` allein enthält diesen Stand noch nicht.
2. Nimm bei „weiter“ den dort genannten nächsten Schritt. Für H00 bis H08 lies die Arbeitsweise und Testregeln in [SOL_LOW.md](SOL_LOW.md) sowie nur das aktuelle Paket über den dortigen PowerShell-Befehl. Lies nur dessen Zeile in [ROADMAP.md](ROADMAP.md), den entsprechenden Abschnitt in [PLAN.md](PLAN.md) und die passenden Tests in [TESTING.md](TESTING.md). Für Codeorte siehe [ARCHITECTURE.md](ARCHITECTURE.md), für Projektregeln [DEVELOPMENT.md](DEVELOPMENT.md). Der vollständige PLAN bleibt maßgeblich. Neuere Nutzerwünsche gehen vor.
3. Beginne mit einem reproduzierbaren Beispiel. Implementiere und prüfe kleine, zusammenhängende Änderungen. Arbeite bei einem Gesamtauftrag ohne Zwischenfreigabe weiter. Bei einer reinen Analyse oder Übergabe bleibt der Produktcode unverändert.
4. Aktualisiere PROGRESS nach jedem geprüften Paket mit Befund, Beleg, Rest und nächster Aktion. Markiere Gerätetests und Anlagentests getrennt. Melde tatsächliche Grenzen.

Hausdaten, Routen, Kennwörter, Schlüssel, Protokolle und lokale Testausgaben bleiben lokal. Keine echten Schaltvorgänge für Regressionstests. Kein automatischer LAN-Start. Bei einem gewünschten Push nur geprüfte Dateien explizit auswählen und privaten Zielort prüfen.
