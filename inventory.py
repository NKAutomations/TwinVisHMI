from collections import Counter
import json,re
from inspect_tc import p,xml
from pathlib import Path

def report(pages,db,files):
    from bindings import check
    results=check(pages,db)
    items=[i for a in pages for i in a['items']]
    kinds=Counter(i['kind'] for i in items)
    events=Counter(t for i in items for k,t in i['actions'] if k=='event' and t.startswith('On'))
    names={a['name'] for a in pages}
    project=xml(next(p.glob('*.plcproj')))
    sources=[p/i.get('Include') for i in project.iter() if i.get('Include','').lower().endswith(('.tcpou','.tcdut','.tcgvl'))]
    stats=[]
    for f in sources:
        if not f.exists():stats.append((f.stem,'fehlt',0,0));continue
        a=xml(f)
        st='\n'.join(i.text or '' for i in a.iter('ST'))
        stats.append((f.stem,f.suffix,len(st.splitlines()),len(re.findall(r'\b(?:visu\w*|\w*Visu)\b',st,re.I))))
    assert {f.name for f in files}=={Path(i.get('Include')).name for i in project.iter() if i.get('Include','').endswith('.TcVIS')}
    lines=['# HomeAutomation · Importprüfung','', '> Offline-Auswertung der lokalen Projektdateien. Keine Hardwareprüfung. Zuordnungen über numerische Eigenschafts-IDs sind aus den Dateien abgeleitet.','',
    f'{len(pages)} eingebundene VISUs, {len(items)} Elemente, {len(db["roots"])} TMC-Symbole, {len(db["types"])} Datentypen. {len(sources)} SPS-Quelldateien im Projekt. Die SPS-Zählung umfasst ST-Text und keine Ausführung.',
    '',str(dict(kinds)), '',str(dict(events)), '', '## Tabellen','', '|Seite|Quelle|Indexziel|Bereich aus TMC|','|---|---|---|---|']
    for a in pages:
        for i in a['items']:
            if i['kind']=='Table':
                bounds=f"{i['start']} … {i['start']+i['count']-1}" if i['knownBounds'] else 'offen'
                lines.append(f"|{a['name']}|{i['bind']}|{i['index'] or '—'}|{bounds} ({i['boundsBasis']})|")
    lines+=['','## Seiten und direkte Abhängigkeiten','','|Seite|Elemente|Mit Aktionsdaten|Frame-Ziele|','|---|---|---|---|']
    for a in pages:
        refs=Counter(t for i in a['items'] for t in i['targets'])
        lines.append(f"|{a['name']}|{len(a['items'])}|{sum(bool(i['actions']) for i in a['items'])}|"+', '.join(f'{t} × {n}' for t,n in refs.items())+'|')
    lines+=['','## SPS-Inventar','','|Objekt|Format|ST-Zeilen|Treffer mit Visu im Namen|','|---|---|---|---|']
    lines+=['|'+'|'.join(map(str,row))+'|' for row in stats]
    lines+=['','## Bindungen','',str(dict(results)), '', 'Bindungen.csv erfasst Wert- und Indexpfade je unterschiedlichem Frame-Kontext. Dynamische Pfade wurden nur auf Feldnamen geprüft. Indexwerte, Rechte und Aktionscode sind offen. Die generische XML-Prüfung zählt auch Stilattribute und Texte als Bindungen. Ihre Konfliktzahlen eignen sich nicht zur Fehlerdiagnose.']
    lines+=['','## Offene Prüfungen','','Pro Seite Farben, Formatierung, unsichtbare Zustände, Eingabeaktionen und Schreibrechte abgleichen. Tabellen ohne aufgelöste Grenzen zeigen acht Beispielzeilen. Bibliothekssymbole, ST-Sonderfälle und dynamische Navigation separat prüfen.']
    Path('data/Analyse.md').write_text('\n'.join(lines),encoding='utf8')
    print(lines[4],events)
    print('Missing',set(t for i in items for t in i['targets'])-names,'images',sum(bool(i['image']) for i in items))
