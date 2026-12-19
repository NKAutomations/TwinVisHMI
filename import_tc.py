from inspect_tc import p,xml
import json,re,sys,itertools
from pathlib import Path
out=Path('data')
out.mkdir(exist_ok=True)
def save(name,obj):
    (out/(name+'.json')).write_text(json.dumps(obj,ensure_ascii=False,separators=(',',':')),encoding='utf8')
def field(i):
    from dut import specification
    typ=i.findtext('Type') or i.findtext('BaseType','')
    dims=[[int(a.findtext('LBound','0')),int(a.findtext('Elements'))] for a in i.findall('ArrayInfo')]
    if typ.upper().startswith('ARRAY'):
        try:
            typ,inline=specification(typ)
            dims=dims or inline
        except ValueError:pass
    return [i.findtext('Name'),typ,dims]

def symbols(tmc):
    types,shape={},{}
    for node in tmc.iter('DataType'):
        name=node.findtext('Name')
        if not name:continue
        fields=[field(member) for member in node.findall('SubItem')]
        if fields:types[name]=fields
        elif node.findtext('BaseType'):
            _,kind,dims=field(node)
            shape[name]=dict(alias=[kind,dims])
        else:types.setdefault(name,[])
    return dict(roots=[field(x) for x in tmc.iter('Symbol')],types=types,typeShapes=shape)
def clean(s):
    return (s or '').strip().strip('"')
def v(x,n):
    return clean(x.findtext(f"./*[@n='{n}']"))
def group_globals(db):
    owners={}
    for f in (p/'GVLs').rglob('*.TcGVL'):
        decl=xml(f)[0].findtext('Declaration','')
        decl=re.sub(r'\(\*.*?\*\)|//[^\n]*','',decl,flags=re.S)
        for key in re.findall(r'^\s*(\w+)\s*(?:AT\s+%\S+\s*)?:',decl,re.M|re.I):
            owners.setdefault(key.lower(),set()).add(f.stem)
    db['aliases']={}
    for name,typ,dims in db['roots']:
        choices=owners.get(name[1:].lower(),set())
        if name.startswith('.') and len(choices)==1:
            db['aliases'][next(iter(choices))+name]=name[1:]

def table_bounds(path):
    parts=path.lower().split('.')
    for split in range(len(parts),0,-1):
        field=roots.get('.'.join(parts[:split]))
        if not field:continue
        for part in parts[split:]:
            field=fields.get(field[1].lower(),{}).get(part)
            if not field:break
        if field and field[2]:return field[2][0],'TMC-Pfad'
    matches={tuple(i[2][0]) for group in fields.values() for i in group.values() if i[0].lower()==parts[-1] and i[2]}
    if len(parts)>1 and len(matches)==1:return next(iter(matches)),'abgeleitet aus Feldname'
    return [],'offen'

VISU_STATE=('iAktJalousieAuswahl','iAktLEDRelaisAuswahl','iAktLEDDimmAuswahl',
            'iAktHeizkreisAuswahl','iAktTasterAuswahl','bVisuJalousieAusblenden',
            'bVisuLEDRelaisAusblenden','bVisuLEDDimmAusblenden','bVisuHeizkreisAusblenden',
            'iGlobalRaumTagModeVisu','iGlobalZeitschaltTagModeVisu','iAktrSelectRelais')
STATE_NAMES={name.lower():name for name in VISU_STATE}

def local_assignments(actions):
    code=next((v for k,v in actions if k=='STSnippet'),'')
    assignments=[]
    for statement in filter(str.strip,code.split(';')):
        match=re.fullmatch(r'\s*GVL_Visu\.(\w+)\s*:=\s*(-?\d+|\w+)\s*',statement,re.I)
        if not match or match[1].lower() not in STATE_NAMES:return []
        name=STATE_NAMES[match[1].lower()]
        assignments.append(['GVL_Visu.'+name,match[2]])
    return assignments

def element(x):
    props={}
    for i in x.find("./*[@n='VisualElemMemberList']").iter('o'):
        key=v(i,'Id').rstrip('L')
        if key:props[key]=v(i,'Value')
    def prop(key):return props.get(str(key),'')
    def num(key,default=0):
        s=prop(key).rstrip('UL')
        return int(s) if re.fullmatch('-?[0-9]+',s) else default
    targets=list(dict.fromkeys(clean(i.text) for i in x.findall(".//v[@n='VisNodeRefs33']") if clean(i.text)))
    args={v(i,'TypeNodeName'):v(i,'BasicTypeNodeValue') for i in x.iter('o') if v(i,'BasicTypeNodeValue') and v(i,'TypeNodeName') not in ('','iCount')}
    actions=[(i.get('n','event'),clean(i.text)) for j in x if j.get('n') in ('VisualElementInputActions','ConfiguredComplexInputs') for i in j.iter('v')]
    kind=v(x,'VisualElementName')
    tabs=[]
    extra_refs=[]
    if kind=='Frame':
        active=list(dict.fromkeys(clean(i.text) for i in x.findall(".//o[@t='DynamicArrayNode']//v[@n='VisNodeRefs33']") if clean(i.text)))
        if active:
            extra_refs=[ref for ref in targets if ref not in active]
            targets=active
    if kind not in ('TabControl','Frame'):targets,args=[],{}
    if kind=='TabControl':
        for node in x.iter('o'):
            if not v(node,'TypeNodeName').startswith('['):continue
            ref=node.find(".//v[@n='VisNodeRefs33']")
            params={v(j,'TypeNodeName'):v(j,'BasicTypeNodeValue').strip() for j in node.iter('o') if v(j,'BasicTypeNodeValue')}
            if ref is not None and 'pstTabTitle' in params:
                tabs.append(dict(title=params.pop('pstTabTitle'),target=clean(ref.text),args=params))
    bind=prop({'Histogram':1518820177,'Meter360':2216112,'Potentiometer360':397264524,'DipSwitch':743958181,'RotarySwitch':743958181,'Table':72808681,'Checkbox':743958181,'PushSwitch':743958181,'Slider':397264524,'SpinControl':397264524,'ComboBoxInteger':397264524}.get(kind,2477733581))
    if kind=='Button' and re.fullmatch(r'[\w.]+',prop(1999528970)):bind=prop(1999528970)
    command=next((actions[n+1][1] for n,a in enumerate(actions[:-1]) if a==('Id','1186196937L')), '')
    if not bind and command:bind=command
    row,basis=table_bounds(bind) if kind=='Table' else ([],None)
    listname=prop(2114174855).strip("'")
    return dict(localActions=local_assignments(actions),disabledWhen=prop(2496894244),listname=listname,options=lists.get(listname,{}),command=command,extraReferences=extra_refs,tabs=tabs,actions=actions,hidden=prop(2880254039),image=images.get(prop(3332245745)),index=prop(1137915858),start=row[0] if row else 1,count=row[1] if row else 8,knownBounds=bool(row),boundsBasis=basis,id=v(x,'VisualElementIdentifier'),kind=v(x,'VisualElementName'),x=num(1649127785),y=num(357335551),w=num(2422045748,100),h=num(2134141914,36),text=prop(390574330),hint=prop(571893170),bind=bind,size=num(4253639993,12),targets=targets,args=args,props=props)
def page(f):
    a=xml(f)
    items=[]
    def visit(x,dx,dy,parent):
        if x.tag=='o' and v(x,'VisualElementName'):
            item=element(x)
            item['parent']=parent
            item['x']+=dx
            item['y']+=dy
            items.append(item)
            if item['kind'] in ('GroupBox','Group'):
                dx,dy,parent=item['x'],item['y'],item['id']
        for c in x:visit(c,dx,dy,parent)
    visit(a,0,0,None)
    seen=set()
    for pos,item in enumerate(items):
        if not item['id'] or item['id'] in seen:item['id']+='_'+str(pos)
        seen.add(item['id'])
        for param,expr in item['args'].items():
            expr=expr.strip()
            if expr.startswith('_TaskInfo[') and 'twincat_systeminfovarlist._taskinfo' in roots:expr='TwinCAT_SystemInfoVarList.'+expr
            item['args'][param]=expr
        for key in ('bind','index'):
            value=item[key].replace('] .','].')
            for n in ('TwinCAT_SystemInfoVarList._TaskInfo','Global_Version.stLibVersion_HomeAutomation'):
                if value.startswith(n.split('.')[1]) and n.lower() in roots:
                    value=n.split('.')[0]+'.'+value
            item[key]=value
    table=None
    for item in items:
        if item['kind']=='Table':
            table=item
            item['cells']=[]
        elif table and '[INDEX]' in item['bind']:
            item['tableOwner']=table['id']
            table['cells'].append(item['id'])
        else:table=None
    from dut import parse_interface
    source='\n'.join(clean(el.text) for el in a.findall(".//o[@n='TextDocument']//v[@n='Text']"))
    try:interface=parse_interface(source,constants)
    except ValueError:interface=None
    return dict(interface=interface,interfaceSource=source,name=a[0].get('Name'),w=max([1]+[i['x']+i['w'] for i in items]),h=max([1]+[i['y']+i['h'] for i in items]),items=items)
if __name__=='__main__':
    if len(sys.argv)>1:
        p=Path(sys.argv[1]).resolve()
        import inventory
        inventory.p=p
    if p is None or not p.is_dir():
        raise SystemExit('Pfad zum PLC-Projekt als Argument oder in data/import-source.txt angeben.')
    import shutil
    db=symbols(xml(next(p.glob('*.tmc'))))
    group_globals(db)
    constants={}
    for f in (p/'GVLs').rglob('*.TcGVL'):
        decl=xml(f)[0].findtext('Declaration','')
        decl=re.sub(r'\(\*.*?\*\)|//[^\n]*','',decl,flags=re.S)
        for k,number in re.findall(r'(?im)^\s*(c\w+)\s*:\s*\w+\s*:=\s*(-?\d+)\s*;',decl):
            constants[k.lower()]=int(number)
    db['constants']=constants
    labels={}
    for source in (p/'POUs').rglob('PRG_*.TcPOU'):
        for node in xml(source).iter('ST'):
            code=re.sub(r'\(\*.*?\*\)|//[^\n]*','',node.text or '',flags=re.S)
            for family,idx,name in re.findall(r"fb(Heizkreis|Jalousie|LEDDimm|LEDRelais|UniAktor)Zuweisung\s*\[\s*(\w+)\s*\]\s*\([^;]{0,400}?\bI_s\w*Name\s*:=\s*'([^']+)'",code,re.I):
                index=constants.get(idx.lower())
                if index is None:continue
                key='st'+family+'Status['+str(index)+']'
                labels[key]=name.strip()
    db['labels']=labels
    print(len(labels),'actor names')
    roots={r[0].lstrip('.').lower():r for r in db['roots']}
    fields={t.lower():{i[0].lower():i for i in group} for t,group in db['types'].items()}
    lists={}
    for f in p.rglob('*.TcTLO'):
        doc=xml(f)
        lists[doc[0].get('Name')]={
            v(i,'TextID'):v(i,'TextDefault') for i in doc.iter('o') if v(i,'TextID')}
    db['lists']=lists
    images={}
    for i in xml(p/'ImagePool.TcIPO').iter('o'):
        name=v(i,'BitmapID')
        src=p/'BILDER'/Path(v(i,'FileID').split('|')[-1]).name
        if name and src.is_file() and src.suffix.lower()=='.png':
            key='asset'+str(len(images))+'.png'
            shutil.copyfile(src,out/key)
            images['ImagePool.'+name]=key
    print(len(images),'images')
    files=sorted((p/'VISUs').rglob('*.TcVIS'))
    pages=[page(f) for f in files]
    # Standalone legacy actuator pages have formal parameters but no parent frame.
    for pg in pages:
        legacy=re.fullmatch(r'Aktor(Heizkreis|Jalousie|LEDDimm|LEDRelais|UniAktor)_old',pg['name'])
        if not legacy:continue
        family=legacy[1]
        pg['previewArgs']={}
        for suffix in ('Input','Output','Status','Parameter'):
            name='st'+family+suffix
            if name.lower() in roots and roots[name.lower()][2]:
                pg['previewArgs'][name]=name+'[MAIN.iAuswahl'+family+'Visu]'
    from demo import demo
    pages.append(demo())
    from merge import propose
    propose(out,pages)
    save('project',pages)
    save('types',db)
    from inventory import report
    report(pages[:-1],db,files)
