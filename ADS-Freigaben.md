# ADS-Schreibmodus

**Start.cmd** startet den lokalen Editor in der Simulation. Unter **ADS** kann die Verbindung lesend oder mit Schreibbetrieb hergestellt werden. Die Tablet-Ansicht läuft im Lesemodus.

Für ein selbst erstelltes Projekt **Schreiben für dieses Projekt aktivieren** und **Lesen & Schreiben verbinden** wählen. TwinVis leitet die Schreibpfade aus gespeicherten Schalt-, Eingabe- und ADS-Indexbindungen einschließlich eingebetteter Frames ab. Beim Speichern werden die Pfade der aktiven Sitzung aktualisiert. Die Vorschau übernimmt die Verbindung. Beim Starten der Runtime speichert Studio das gewählte Ziel und den Bedienmodus lokal.

Für explizite Symbolregeln unterstützt das Standardprojekt **data/ads-permissions.json**. Eigene Projekte können solche Regeln in **data/projects/PROJEKT-ID/ads-permissions.json** ablegen. Die Projekt-ID steht in der Editor-URL. Das Profil bindet die Regeln an AMS-Net-ID, Port, Symbolpfad, Typ und Aktion. Das folgende Beispiel stammt aus dem isolierten Testziel.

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

Für die Tastaktion verwendet TwinVis **Drücken** und **Loslassen**. Ein eigener Button erhält diese Funktion über **Verhalten → Aktion → Tasten**. Der Projektmodus setzt den BOOL-Wert beim Ablauf von 750 ms zurück. Für eine explizite Symbolregel gehören der Modus **hold**, **maxHoldMs** zwischen 100 und 3000 und **plcTimeoutVerified** mit dem Wert true zum Profil. Die PLC behandelt die Rücknahme bei einem Prozess- oder Leitungsabbruch.

Für Funktionen, die einen definierten Impuls erwarten, gibt es **pulse**, **durationMs** und **plcTimeoutVerified**. Die Impulslänge kann zwischen 50 und 500 ms liegen. Die passende Betriebsart bestimmt die PLC-Auswertung.

Eigene Tabellen können unter **Datenbindung → Indexziel** zwischen **Lokal** und **ADS** wählen. Ein ADS-Index wird erst nach Rücklesen als neuer Zeilenindex übernommen. Die importierte Auswahlnavigation arbeitet standardmäßig lokal.

Versuche und Rückleseergebnisse werden in **data/ads-audit.jsonl** protokolliert. Für die Haus-SPS ist im Paket keine Schreibfreigabe hinterlegt. Bei einem Fehler beim Loslassen oder einem ADS-Timeout wird die Sitzung beendet. Es erfolgt kein automatischer erneuter Schreibversuch.

## Gemeinsame Freigabe der Originalbedienung

Eine vorbereitete Installation ordnet die Sammelfreigabe des Imports in **data/operation-target.json** einem ADS-Ziel zu. Unter **ADS** dieses Ziel wählen, **Schreiben für dieses Projekt aktivieren** und mit **Lesen & Schreiben verbinden** verbinden. Eine laufende Lesesitzung vorher trennen. Die Freigabe im Editor endet mit der Sitzung.

Der Server leitet zulässige Skalarpfade aus den importierten Aktionen und ihren aufgelösten Bindungen ab. Bei jedem Befehl überprüft er den aufgelösten Pfad, den ADS-Typ, die aktuelle Symbolversion und vorhandene Eingabegrenzen. Freie Schreibzugriffe auf den gesamten SPS-Variablenbaum werden dadurch nicht aktiviert.

Für die übernommenen Taster verwendet TwinVis Drücken, Loslassen und eine Rücknahme nach spätestens 750 ms im laufenden TwinVis-Prozess. Ein Ausfall des PCs oder eine unterbrochene ADS-Verbindung kann die Rücknahme verhindern. Der tatsächliche Empfang und die Schaltwirkung werden über den SPS-Status beurteilt. Die Diagnoseansicht bleibt ausschließlich lesend, bis sie mit einer passenden Freigabe verbunden wird.
