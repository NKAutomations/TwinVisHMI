# ADS-Schreibmodus

**Start-Schreibmodus.cmd** startet den lokalen Editor und seine Vorschau mit Unterstützung für ADS-Schreibbefehle. Vor dem Start den bisherigen lokalen TwinVis-Server beenden. **Start.cmd** und die Tablet-Ansicht starten im Lesemodus.

Das Standardprojekt verwendet **data/ads-permissions.json**. Eigene Projekte verwenden **data/projects/PROJEKT-ID/ads-permissions.json**. Die Projekt-ID steht in der Editor-URL. Er verlangt eine Übereinstimmung von AMS-Net-ID, Port, Pfad, Typ und Aktion. Der Pfad muss dem nach der Frame- und Indexauflösung angezeigten Bindungspfad entsprechen. Das folgende Beispiel stammt aus dem isolierten Testziel.

```json
{
  "target": "127.0.0.1.1.1:851",
  "symbols": {
    "Fixture.Sample": { "type": "INT", "min": 0, "max": 50 },
    "Fixture.Bool": { "type": "BOOL" }
  }
}
```

Numerische Freigaben enthalten den fachlich zulässigen Bereich. Bei Texten kann `maxBytes` die maximale Bytezahl einschließlich Terminator begrenzen. Umschalten liest den aktuellen Zustand serverseitig unmittelbar vor dem Schreiben. Nach dem Schreiben liest der Server den Wert zurück und meldet Abweichungen. Die Annahme eines Auftrags bestätigt die ADS-Übertragung. Eine physische Rückmeldung kommt aus dem jeweiligen Statussignal.

Für die Original-Tastaktion verwendet TwinVis **Drücken** und **Loslassen**. Ein eigener Button erhält dieselbe Funktion über **Verhalten → Aktion → Tasten**. Ein freigegebener BOOL-Pfad bekommt den Modus **hold**, eine **maxHoldMs**-Grenze zwischen 100 und 3000 sowie **plcTimeoutVerified** mit dem Wert true. Der Server gibt den Taster bei Ablauf zurück. Die PLC muss für den Fall eines Prozess- oder Leitungsabbruchs ebenfalls eine Rücknahme besitzen.

Für Funktionen, die einen definierten Impuls erwarten, gibt es **pulse**, **durationMs** und **plcTimeoutVerified**. Die Impulslänge kann zwischen 50 und 500 ms liegen. Die passende Betriebsart bestimmt die PLC-Auswertung.

Eigene Tabellen können unter **Datenbindung → Indexziel** zwischen **Lokal** und **ADS** wählen. Ein ADS-Index wird erst nach Rücklesen als neuer Zeilenindex übernommen. Die importierte Auswahlnavigation arbeitet standardmäßig lokal.

Versuche und Rückleseergebnisse werden in **data/ads-audit.jsonl** protokolliert. Für die Haus-SPS ist im Paket keine Schreibfreigabe hinterlegt. Bei einem Fehler beim Loslassen oder einem ADS-Timeout wird die Sitzung beendet. Es erfolgt kein automatischer erneuter Schreibversuch.

## Gemeinsame Freigabe der Originalbedienung

Eine vorbereitete Installation ordnet die Sammelfreigabe in **data/operation-target.json** einem ADS-Ziel zu. In **TwinCAT ADS** einmal **Originalbedienung für diese Verbindung aktivieren** auswählen und mit **Bedienbetrieb verbinden** verbinden. Die Vorschau übernimmt die Sitzung. Eine laufende Lesesitzung vorher trennen. Die Freigabe endet mit der Sitzung.

Der Server leitet zulässige Skalarpfade aus den importierten Aktionen und ihren aufgelösten Bindungen ab. Bei jedem Befehl überprüft er den aufgelösten Pfad, den ADS-Typ, die aktuelle Symbolversion und vorhandene Eingabegrenzen. Freie Schreibzugriffe auf den gesamten SPS-Variablenbaum werden dadurch nicht aktiviert.

Für die übernommenen Taster verwendet TwinVis Drücken, Loslassen und eine Rücknahme nach spätestens 750 ms im laufenden TwinVis-Prozess. Ein Ausfall des PCs oder eine unterbrochene ADS-Verbindung kann die Rücknahme verhindern. Der tatsächliche Empfang und die Schaltwirkung werden über den SPS-Status beurteilt. Die Diagnoseansicht bleibt ausschließlich lesend, bis sie mit einer passenden Freigabe verbunden wird.
