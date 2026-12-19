"""Three-way comparison between previous import, designer edits and new import."""
import json
from pathlib import Path
EMPTY=object()

def merge(base,local,incoming,path='',conflicts=None):
    if conflicts is None:conflicts=[]
    if local==base:return incoming
    if incoming==base or incoming==local:return local
    if all(isinstance(v,dict) for v in (base,local,incoming)):
        merged={}
        for k in dict.fromkeys([*incoming,*local,*base]):
            val=merge(base.get(k,EMPTY),local.get(k,EMPTY),incoming.get(k,EMPTY),path+'/'+k,conflicts)
            if val is not EMPTY:merged[k]=val
        return merged
    if all(isinstance(v,list) for v in (base,local,incoming)) and (not path or path.endswith('/items')):
        key='id' if path else 'name'
        maps=[{i[key]:i for i in v} for v in (base,local,incoming)]
        if all(len(m)==len(v) for m,v in zip(maps,(base,local,incoming))):
            merged=merge(*maps,path=path,conflicts=conflicts)
            before,left,right=maps
            if list(left)==list(before):return list(merged.values())
            keys=dict.fromkeys([*left,*right])
            if list(right)!=list(before) and list(left)!=list(right):conflicts.append(path+'/Reihenfolge')
            return [merged[k] for k in keys if k in merged]
    conflicts.append(path)
    return local

def propose(out,new):
    draft=out/'changes.json'
    if not draft.exists():return
    old=out/'project.json'
    baseline=out/'draft-base.json'
    if not baseline.exists():baseline.write_bytes(old.read_bytes())
    original=json.loads(baseline.read_bytes())
    edited=json.loads(draft.read_bytes())
    conflicts=[]
    pages=merge(original,edited['pages'],new,conflicts=conflicts)
    proposal=dict(pages=pages,conflicts=conflicts,sourceRevision=edited['revision'])
    (out/'merge.json').write_text(json.dumps(proposal,ensure_ascii=False),encoding='utf8')
    print('Reimport-Vorschlag, offene Konflikte:',len(conflicts))
