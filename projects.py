from pathlib import Path
import json
import re
import uuid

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

def document(folder):
    saved=folder/'changes.json'
    if saved.is_file():return json.loads(saved.read_bytes())
    return dict(revision=0,pages=json.loads((folder/'project.json').read_bytes()))

def publish(folder,revision,start):
    current=document(folder)
    if type(revision)!=int or revision!=current['revision']:raise ValueError('Bitte zuerst den aktuellen Stand speichern')
    if not any(page['name']==start for page in current['pages']):raise ValueError('Startseite fehlt')
    release=dict(revision=revision,start=start,pages=current['pages'],settings={'theme':current.get('settings',{}).get('theme','Modern')})
    atomic(folder/'published.json',release)
    return dict(revision=revision,start=start)
