"""Static TMC cross-check. Actions and IEC expressions remain inert text."""
import re,csv
from collections import Counter
from pathlib import Path

def check(pages,db):
    roots={n.lstrip('.').lower():(t,d) for n,t,d in db['roots']}
    aliases={k.lower():v.lower() for k,v in db["aliases"].items()}
    types={k.lower():{n.lower():(t,d) for n,t,d in fs} for k,fs in db['types'].items()}
    targets={p['name']:p for p in pages}
    legacy={'Aufruf_SmartJalousie':'AufrufSmarteFunktionen','Taster8FachAufruf':'AufrufTasterZuordnung'}
    seen=set()
    rows=[]
    def lookup(expr):
        simple=re.sub(r'\[[^\[\]]+\]','',expr).lower()
        parts=simple.split('.')
        for n in range(len(parts),0,-1):
            name='.'.join(parts[:n])
            entry=roots.get(aliases.get(name,name))
            if not entry:continue
            for part in parts[n:]:
                entry=types.get(entry[0].lower(),{}).get(part)
                if not entry:return 'Feld offen',''
            if name in aliases:return 'GVL-Zuordnung abgeleitet',entry[0]
            return ('dynamischer Pfad' if '[' in expr else 'TMC'),entry[0]
        return 'Kontext offen',''
    def visit(name,scope,chain):
        token=(name,tuple(sorted(scope.items())))
        if name in chain or token in seen or name not in targets:return
        seen.add(token)
        def resolve(s):
            return re.sub(r'(?<![.\w])\w+',lambda m:scope.get(m[0],m[0]),s.strip())
        for i in targets[name]['items']:
            for key in ('bind','index','command'):
                if key=='command' and i.get('command')==i['bind']:continue
                if not i.get(key):continue
                expr=resolve(i[key])
                verdict,typ=lookup(expr)
                if verdict=='Kontext offen' and chain and chain[0] in legacy:
                    verdict='Altbindung · aktuelle Ansicht '+legacy[chain[0]]
                elif verdict=='Kontext offen' and name in legacy:
                    verdict='Altbindung · aktuelle Ansicht '+legacy[name]
                rows.append([' > '.join(chain+[name]),i['id'],key,expr,verdict,typ])
            args={k:resolve(v) for k,v in i['args'].items()}
            for t in i['targets']:visit(t,args,chain+[name])
    referenced={t for p in pages for i in p['items'] for t in i['targets']}
    for name in targets:
        if name not in referenced:visit(name,targets[name].get('previewArgs',{}),[])
    for name in targets:
        if not any(n==name for n,s in seen):visit(name,targets[name].get('previewArgs',{}),[])
    with Path('data/Bindungen.csv').open('w',encoding='utf-8-sig',newline='') as f:
        writer=csv.writer(f,delimiter=';')
        writer.writerow(['Kontext','Element','Feld','Ausdruck','Befund','Typ'])
        for row in rows:writer.writerow(["'"+s if s.startswith(('=','+','-','@')) else s for s in row])
    return Counter(r[-2] for r in rows)
