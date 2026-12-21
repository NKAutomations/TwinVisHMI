# Testanleitung

PowerShell im Projektordner. Die lokale Python-Umgebung, Node mit Playwright und Edge sowie für einige Tests lokale Basisdateien werden vorausgesetzt. Fehlende Anlagenfixtures auf einem frischen Checkout als fehlend melden. Keine echten Projektdaten ins Repo kopieren.

## Wiederholbarer Basislauf

```powershell
$env:NODE_PATH = (Resolve-Path "$(Split-Path (Get-Command node).Source)/../node_modules").Path
$env:PYTHONPATH = (Get-Location).Path
Remove-Item Env:TWINVIS_BROWSER_TEST -ErrorAction SilentlyContinue
foreach ($file in 'web/studio.js','web/widgets.js') {
    node --check $file
    if ($LASTEXITCODE) { throw $file }
}
foreach ($test in 'test_projects.py','test_actuator.py','test_notifications.py','test_merge.py','test_write.py','test_viewer.py') {
    .runtime/python.exe -X utf8 $test
    if ($LASTEXITCODE) { throw $test }
}
```

| Änderung | Passender Einstieg |
|---|---|
| Editor, Veröffentlichung, Frame | test_projects.py startet test_projects.cjs und test_interfaces.cjs mit temporären Kopien aus data/. Prüft unter anderem leeres Projekt, Routenwahl, Vollbild, DUTs und Vorschau. |
| Meldungen, Logs und Thermostat | test_table_colors.py erzeugt ein veröffentlichtes Projekt mit synthetischen Browser-Antworten. Prüft echte Zellfarben, Scrollposition, Auswahl, Leseabbruch, Temperaturzustände und Beschnittwarnung. |
| Messinstrumente und Start | test_instruments.py prüft das Initialisieren der EXE-Startlogik per HTTP und legt im Browser ein leeres Projekt an. Umfasst Einfügen, Speichern und Veröffentlichen aller vier Messinstrumente, Sollwert, Farbzonen sowie fehlende und außerhalb liegende Istwerte. |
| Gebäude und Trend | test_building.py erstellt Thermostat, Jalousie und Trend in einem neuen HMI-Projekt. Prüft Sollwertgrenzen, Schreiben und Rücklesen, Auf, Ab und Stopp mit Rücknahme am isolierten ADS-Ziel sowie Messlücken. |
| Eingaben in der Runtime | test_runtime_input.py löst ein ADS-Update zwischen Drücken und Loslassen aus. Prüft Maus und Touch, die Zeilenauswahl, genau einen Schaltbefehl und die Navigation bei einer verzögerten ADS-Antwort. |
| Schalten, Status, Online-Typen | test_actuator.py mit test_actuator.cjs nutzt simuliertes ADS. test_write.py prüft Speichertransport, Umschalten, Impuls, Rücknahme, Ablehnung, Token und Timeout. |
| Live-Daten, Speichern | test_notifications.py für künstliche Ereignisse, test_merge.py für konkurrierende Änderungen. Langzeitbetrieb separat prüfen. |
| Viewer | test_viewer.py prüft bisheriges HTTPS auf Loopback, Zugriff und gefilterte Daten. Benötigt lokale Basis und Zertifikat oder OpenSSL. Mit TWINVIS_BROWSER_TEST=1 zusätzlich test_tablet.cjs. |
| Netzwerk im Editor | test_network.py prüft im Browser Veröffentlichung, HTTP, HTTPS, Start und Stopp, zwei Clients, Lesepfade, Schreibfreigabe und Kontoänderungen mit Testdaten. test_actuator.py deckt zusätzlich echte Gateway-Logik mit simuliertem ADS ab, einschließlich Rücklesen und Taster-Timeout. |
| TwinCAT-Installation und Routen | test_routes.py prüft ältere und neuere Installationspfade, x64-DLL, Routenliste, beide PowerShell-Parametervarianten und die Übergabe an den Routenmanager. Keine Route am echten Router ändern. |

Für den gesonderten Routertest werden der lokale TwinCAT-Router, die ADS-.NET-Bibliothek, der C#-Compiler und lokale Daten benötigt. test_router.py startet TestTarget.cs auf einem dynamischen Port. Ausschließlich dieses Speicherziel verwenden. Mit der Umgebungsvariable laufen auch test_designer.cjs und test_write_project.cjs.

```powershell
$env:TWINVIS_BROWSER_TEST = '1'
try {
    foreach ($test in 'test_router.py','test_viewer.py') {
        .runtime/python.exe -X utf8 $test
        if ($LASTEXITCODE) { throw $test }
    }
} finally { Remove-Item Env:TWINVIS_BROWSER_TEST -ErrorAction SilentlyContinue }
```

## Noch zu ergänzende Prüfungen

1. **1A–1D** · Kleine synthetische Tabelle mit bekannter Vorlage und ADS-Werten erzeugen. Tatsächliche Vorder- und Hintergrundfarbe im Browser auslesen. Null gegen fehlenden Wert, Farbwechsel, Zeilenauswahl, Hover, Scrollposition, Wiederverbindung und Seitenwechsel prüfen. Geänderte Zeile darf Nachbarn nicht einfärben. Thermostatzustände einzeln und kombiniert auslösen.
2. **2A–2C, 5B** · Desktop 1920×1080, Tablet 1024×768 und hochkant, Telefon 390×844 als Prüfformate. Mit echter Bedienung auf Tablet ergänzen. Rand, Beschnitt, Bildverhältnis, Scrollen, Aktorname, Taster, Menügriff, Tastatur, Wischrichtung und reduzierte Bewegung prüfen. Bei Live-Updates Auswahl und Fokus erhalten.
3. **3A–3D** · Altmodus sowie HTTP und HTTPS ohne Konto jeweils lesend und bedienend testen. HTTPS mit zwei Rollen, Passwortwechsel und deaktiviertem Konto. Zwei Clients, Neustart, Verbindungsabbruch beim Drücken, falscher Index, falsches Ziel, Fremdursprung und unveröffentlichte Änderung. Zulässige Befehle am isolierten Ziel rücklesen, abgelehnte dürfen dort nichts ändern. Zweites Gerät im LAN separat nachweisen.
4. **4A–4F** · Pro Werkzeug Klick und Drag-and-drop, zulässige und falsche Typen, fehlende Rückmeldung, Grenzwerte, Projektstil und lokale Ausnahme testen. Nach Speichern, Publikation und Neustart vergleichen. Paket mit fehlendem DUT, Konflikt oder unzulässigem Inhalt ablehnen. Abbruch und Versionsrückkehr ohne Datenverlust prüfen.
5. **5A–5C, A1** · Bei eingerichteter Route in leerem Projekt BOOL-Schalter mit separater Rückmeldung, Temperaturinstrument und Klappmenü bis zur Vorschau bauen. Ziel fünf Minuten mit Einsteiger, einmal mit und einmal ohne Hilfe. Separat zwei DUTs importieren, einen als Array im anderen verwenden, Unterseite mit Strukturparameter deklarieren, Unterfeld binden, Frame auf zweiter Seite mit Arrayelement verbinden. Vorschau und veröffentlichte Runtime prüfen. Negativen Index, mehrdimensionale Felder, Umbenennung und falsche Richtung einbeziehen. Altprojekt als Kopie öffnen, bearbeiten und erneut veröffentlichen.

Pro Test den geprüften Commit, Umgebung, erwartetes und beobachtetes Verhalten sowie offene Grenzen notieren. Geräte- und Anlagennachweise mit privaten Daten ausschließlich lokal unter data/ ablegen.


## Werkzeugkatalog

Mit der oben eingerichteten Umgebung prüft `.runtime\python.exe test_properties.py` ein leeres Projekt, den Werkzeugkatalog und die Mehrfachauswahl. Wenn die lokale Importdatei vorhanden ist, folgt ein lesender Vergleich von sechs Seiten bei Desktop- und Tabletgröße. Die ergänzenden Tests test_instruments.py, test_shared_frame.py, test_editor_bindings.py und test_table_colors.py prüfen Farbwechsel, Zeilenbefehle, Leseumfang und Zeitprogramme mit simulierten Daten.
