from pathlib import Path
import json
import re
import uuid
import base64
import tempfile

HOME='homeautomation'
ID=re.compile(r'[a-z0-9][a-z0-9-]{0,62}')

def directory(data,project):
    if project==HOME:return data
    if not ID.fullmatch(project):raise ValueError('Ungültige Projekt-ID')
    folder=data/'projects'/project
    if not (folder/'meta.json').is_file():raise FileNotFoundError('Projekt fehlt')
    return folder

def atomic(path,value):
    temp=path.with_suffix('.tmp')
    temp.write_text(json.dumps(value,ensure_ascii=False),encoding='utf-8')
    temp.replace(path)

def bootstrap(data):
    if not (data/'project.json').exists():
        atomic(data/'project.json',[dict(name='Startseite',w=1280,h=800,items=[])])
    if not (data/'types.json').exists():
        atomic(data/'types.json',dict(roots=[],types={},aliases={},constants={},labels={}))

def list_projects(data):
    caption='Importiertes Projekt' if (data/'Analyse.md').is_file() else 'Standardprojekt'
    options=[dict(id=HOME,name=caption)]
    for file in sorted((data/'projects').glob('*/meta.json')):
        meta=json.loads(file.read_bytes())
        options.append(dict(id=file.parent.name,name=meta['name']))
    return options

def create(data,name):
    if not isinstance(name,str) or not 1<=len(name.strip())<=100:
        raise ValueError('Projektname muss 1 bis 100 Zeichen haben')
    name=name.strip()
    project=uuid.uuid4().hex
    folder=data/'projects'/project
    folder.mkdir(parents=True)
    atomic(folder/'project.json',[dict(name='Startseite',w=1280,h=800,items=[])])
    atomic(folder/'types.json',dict(roots=[],types={},aliases={},constants={},labels={}))
    atomic(folder/'meta.json',dict(name=name))
    return dict(id=project,name=name)

def inherit_interfaces(folder,version):
    if not version or not (folder/'project.json').is_file():return version
    missing=[p for p in version['pages'] if 'interface' not in p or 'interfaceSource' not in p]
    if missing:
        originals={p['name']:p for p in json.loads((folder/'project.json').read_bytes())}
        for page in missing:
            original=originals.get(page['name'],{})
            for key in ('interface','interfaceSource'):
                if key in original and page.get(key) is None:
                    page[key]=original[key]
    return version

def document(folder):
    saved=folder/'changes.json'
    if saved.is_file():return json.loads(saved.read_bytes())
    return dict(revision=0,pages=json.loads((folder/'project.json').read_bytes()))

def publish(folder,revision,start):
    current=document(folder)
    if type(revision)!=int or revision!=current['revision']:raise ValueError('Bitte zuerst den aktuellen Stand speichern')
    if not any(page['name']==start for page in current['pages']):raise ValueError('Startseite fehlt')
    settings=current.get('settings',{})
    inherit_interfaces(folder,current)
    release=dict(revision=revision,start=start,pages=current['pages'],settings={'theme':settings.get('theme','Modern'),'localVariables':settings.get('localVariables',[]),'textLists':settings.get('textLists',[])})
    atomic(folder/'published.json',release)
    return dict(revision=revision,start=start)

MEDIA=re.compile(r'media/[a-f0-9]{32}\.(png|jpg|webp)')
LEGACY_MEDIA=re.compile(r'asset\d+\.png')

def export_project(folder,name):
    draft=document(folder)
    publication=folder/'published.json'
    release=json.loads(publication.read_bytes()) if publication.is_file() else None
    images={}
    mapped={}
    for version in (draft,release):
        if not version:continue
        inherit_interfaces(folder,version)
        for page in version['pages']:
            if (folder/'Analyse.md').is_file():
                page['legacyPresentation']=True
                if page['name']=='AufrufFunktionen':page.setdefault('cardGrid',True)
                if page['name'] in ('Vis_EGGrundriss','Vis_OGGrundriss'):
                    page.setdefault('shortcuts',True)
                    for frame in page['items']:
                        target=next(iter(frame.get('targets') or []),'')
                        if not target.startswith(('BTN_Licht_','BTN_Dimm_')):continue
                        args=frame.get('args') or {}
                        root=args.get('stLEDRelaisStatus') or args.get('stLEDDimmStatus')
                        if root and not (frame.get('frameOn') or frame.get('frameFault')):
                            frame.update(frameOn=root+'.bStatusEin',frameFault=root+'.bStatusError')
            for item in page['items']:
                image=item.get('image')
                if not image:continue
                if image not in mapped:
                    if not (MEDIA.fullmatch(image) or LEGACY_MEDIA.fullmatch(image)):
                        raise ValueError('Ungültiger Bildpfad im Projekt')
                    path=folder/image
                    if not path.is_file():raise ValueError('Ein eingebundenes Projektbild fehlt')
                    target=image if MEDIA.fullmatch(image) else 'media/'+uuid.uuid4().hex+'.png'
                    mapped[image]=target
                    images[target]=base64.b64encode(path.read_bytes()).decode('ascii')
                item['image']=mapped[image]
    return dict(format='twinvis-project',schema=1,name=name,draft=draft,release=release,
                types=json.loads((folder/'types.json').read_bytes()),images=images)

def import_project(data,bundle):
    if bundle.get('format')!='twinvis-project' or bundle.get('schema')!=1:
        raise ValueError('TwinVis-Projektdatei mit Schema 1 erwartet')
    name=bundle.get('name')
    if not isinstance(name,str) or not 1<=len(name.strip())<=100:
        raise ValueError('Projektname muss 1 bis 100 Zeichen haben')
    draft,release=bundle.get('draft'),bundle.get('release')
    types,images=bundle.get('types'),bundle.get('images')
    if not isinstance(types,dict) or not isinstance(types.get('roots'),list) or not isinstance(images,dict):
        raise ValueError('Typkatalog oder Bilder fehlen')
    for version in (draft,release) if release is not None else (draft,):
        if (not isinstance(version,dict) or type(version.get('revision')) is not int or
                not isinstance(version.get('pages'),list) or not version['pages']):
            raise ValueError('Projektseiten fehlen')
        names=set()
        for page in version['pages']:
            if (not isinstance(page,dict) or not isinstance(page.get('name'),str) or page['name'] in names
                    or not isinstance(page.get('items'),list) or not all(type(page.get(key)) in (int,float) and 0<page[key]<=100000 for key in ('w','h'))):
                raise ValueError('Ungültige Seite')
            names.add(page['name'])
            for item in page['items']:
                if not isinstance(item,dict) or not isinstance(item.get('id'),str) or not isinstance(item.get('kind'),str):
                    raise ValueError('Ungültiges Element')
                if item.get('image') and item['image'] not in images:raise ValueError('Ein Projektbild fehlt')
        if version is release and release.get('start') not in names:raise ValueError('Startseite fehlt')
    project=uuid.uuid4().hex
    parent=data/'projects'
    parent.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory(dir=parent) as temp:
        folder=Path(temp)/'project'
        folder.mkdir()
        (folder/'media').mkdir()
        for path,encoded in images.items():
            if not MEDIA.fullmatch(path) or not isinstance(encoded,str):raise ValueError('Ungültige Bilddatei')
            raw=base64.b64decode(encoded,validate=True)
            signatures={'png':raw.startswith(b'\x89PNG\r\n\x1a\n'),'jpg':raw.startswith(b'\xff\xd8\xff'),
                        'webp':raw.startswith(b'RIFF') and raw[8:12]==b'WEBP'}
            if not signatures[path.rsplit('.',1)[1]]:raise ValueError('Ungültiges Bildformat')
            (folder/path).write_bytes(raw)
        atomic(folder/'project.json',draft['pages'])
        atomic(folder/'changes.json',draft)
        atomic(folder/'types.json',types)
        if release is not None:atomic(folder/'published.json',release)
        atomic(folder/'meta.json',dict(name=name.strip()))
        folder.rename(parent/project)
    return dict(id=project,name=name.strip())
