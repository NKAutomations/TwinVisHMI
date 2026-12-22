from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
import ads,struct,projects,routes,runtime
import base64,uuid
from urllib.parse import urlsplit, parse_qs
import xml.etree.ElementTree as ET
import re,json,mimetypes,threading,os,webbrowser,sys
root=Path(__file__).resolve().parent
data=root/'data'
data.mkdir(exist_ok=True)
lock=threading.Lock()
STUDIO_PROTOCOL=4
STUDIO_VERSION=(root/'VERSION').read_text(encoding='ascii').strip()
projects.bootstrap(data)
class Studio(BaseHTTPRequestHandler):
    frame_policy = "frame-ancestors 'none'; "

    def quit_studio(self):
        service=getattr(self.server,'network_services',None)
        try:
            if service:
                for folder in list(service.active):
                    service.apply(data,folder,projects.HOME,{'action':'stop'})
            with ads.gateway.lock:
                ads.gateway.close()
        finally:
            self.server.shutdown()

    def network_services(self):
        from lan import NetworkServices
        with lock:
            if not hasattr(self.server,'network_services'):
                self.server.network_services=NetworkServices()
            return self.server.network_services

    def log_message(self,format,*args):
        if sys.stderr is not None:
            super().log_message(format,*args)

    def respond(self,status,body=b'',kind='application/json'):
        self.send_response(status)
        self.send_header('Content-Type',kind)
        self.send_header('Content-Length',str(len(body)))
        self.send_header('Cache-Control','no-store')
        self.send_header('X-Content-Type-Options','nosniff')
        self.send_header('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; "+self.frame_policy+"object-src 'none'")
        try:
            self.end_headers()
            self.wfile.write(body)
        except ConnectionError:
            self.close_connection=True
    def scope(self):
        params=parse_qs(urlsplit(self.path).query)
        project=params.get('project',[projects.HOME])[0]
        return projects.directory(data,project)
    def json(self,status,body):
        self.respond(status,json.dumps(body,ensure_ascii=False).encode())
    def do_GET(self):
        name=urlsplit(self.path).path
        if self.__class__ is Studio and name=='/studio/health':
            return self.json(200,{'protocol':STUDIO_PROTOCOL,'version':STUDIO_VERSION})
        if self.__class__ is Studio and name=='/projects':
            return self.json(200,projects.list_projects(data))
        if self.__class__ is Studio and name=='/routes':
            try:return self.json(200,routes.installed())
            except (ValueError,OSError) as error:return self.json(400,{'error':str(error)})
        try:folder=self.scope() if self.__class__ is Studio else data
        except (ValueError,FileNotFoundError):return self.json(404,{'error':'Projekt fehlt'})
        if self.__class__ is Studio and name=='/runtime/network':
            if self.client_address[0]!='127.0.0.1' or self.headers.get('Host')!=f'127.0.0.1:{self.server.server_port}':
                return self.respond(403)
            try:return self.json(200,self.network_services().status(folder))
            except (ValueError,OSError) as error:return self.json(400,{'error':str(error)})
        if self.__class__ is Studio and name=='/local-profile':
            profile=folder/'editor-local.json'
            return self.json(200,json.loads(profile.read_bytes()) if profile.exists() else {})
        if self.__class__ is Studio and name=='/operation':
            settings=folder/'operation-target.json'
            target=json.loads(settings.read_bytes()).get('target') if settings.is_file() else None
            imported=settings.is_file() or (folder/'Bindungen.csv').is_file()
            return self.json(200,dict(enabled=ads.gateway.enable_writes,target=target,imported=imported))
        if self.__class__ is Studio and name=='/projects/export':
            if self.client_address[0]!='127.0.0.1' or self.headers.get('Host')!=f'127.0.0.1:{self.server.server_port}':
                return self.respond(403)
            try:
                project=parse_qs(urlsplit(self.path).query).get('project',[projects.HOME])[0]
                name=next(entry['name'] for entry in projects.list_projects(data) if entry['id']==project)
                with lock:return self.json(200,projects.export_project(folder,name))
            except (ValueError,OSError) as error:return self.json(400,{'error':str(error)})
        if self.__class__ is Studio and name=='/published.json':
            release=folder/'published.json'
            return self.respond(200,release.read_bytes()) if release.exists() else self.json(404,{'error':'Projekt noch nicht veröffentlicht'})
        if self.__class__ is Studio and name=='/merge.json':
            proposal=folder/'merge.json'
            return self.respond(200,proposal.read_bytes() if proposal.exists() else b'{}')
        if self.__class__ is Studio and name=='/versions':
            return self.respond(200,json.dumps(sorted([int(f.stem) for f in (folder/'versions').glob('*.json') if f.stem.isdigit()],reverse=True)).encode())
        if self.__class__ is Studio and re.fullmatch('/versions/[0-9]+[.]json',name):
            v=folder/name[1:]
            return self.respond(200,v.read_bytes()) if v.exists() else self.respond(404)
        if name=='/runtime':
            return self.respond(200,(root/'web/index.html').read_bytes().replace(b'<body>',b'<body class="preview production">',1),'text/html; charset=utf-8')
        if name in ('/','/run'): name='/index.html'
        if re.fullmatch('/media/[a-f0-9]{32}[.](png|jpg|webp)',name) and self.__class__ is Studio:
            f=folder/name[1:]
        elif re.fullmatch('/asset[0-9]+[.]png',name): f=data/name[1:]
        elif name in ('/project.json','/types.json','/changes.json'):
            f=folder/name[1:]
            if not f.exists() and name=='/changes.json': return self.respond(200,b'{}')
        elif name in ('/index.html','/studio.js','/style.css','/widgets.js'):
            f=root/'web'/name[1:]
        else: return self.respond(404)
        if not f.is_file(): return self.respond(404)
        self.respond(200,f.read_bytes(),mimetypes.guess_type(f.name)[0] or 'application/octet-stream')
    def do_POST(self):
        name=urlsplit(self.path).path
        origin='http://127.0.0.1:'+str(self.server.server_port)
        if self.headers.get('Origin')!=origin or self.headers.get('Host')!=origin[7:]:
            return self.respond(403)
        try:
            n=int(self.headers.get('Content-Length',0))
            if not 0<n<32000000: return self.respond(413)
            body=self.rfile.read(n)
            obj=json.loads(body)
            if not isinstance(obj,dict): return self.respond(400)
            if name=='/studio/quit':
                if self.client_address[0]!='127.0.0.1':return self.respond(403)
                self.json(200,{})
                threading.Thread(target=self.quit_studio,daemon=True).start()
                return
            if name=='/projects':
                with lock:return self.json(201,projects.create(data,obj.get('name')))
            if name=='/projects/import':
                if self.client_address[0]!='127.0.0.1':return self.respond(403)
                with lock:return self.json(201,projects.import_project(data,obj))
            if name=='/routes/manager':
                routes.open_manager()
                return self.json(200,{})
            if name=='/routes':
                with lock:
                    route=routes.add(obj['name'],obj['net'],obj['host'])
                    return self.json(200 if route.get('manual') or route.get('existing') else 201,route)
            if name.startswith('/ads/'):
                try:
                    result=ads.gateway.call(name[5:],obj,self.scope())
                    return self.respond(200,json.dumps(result).encode())
                except (ads.AdsError,ValueError,TypeError,KeyError,OSError,struct.error,OverflowError) as e:
                    return self.respond(403 if isinstance(e,PermissionError) else 400,json.dumps({'error':str(e)}).encode())
            folder=self.scope()
            if name=='/runtime/network':
                if self.client_address[0]!='127.0.0.1':return self.respond(403)
                project=parse_qs(urlsplit(self.path).query).get('project',[projects.HOME])[0]
                return self.json(200,self.network_services().apply(data,folder,project,obj))
            if name=='/publish':
                with lock:return self.json(200,projects.publish(folder,obj.get('revision'),obj.get('start')))
            if name=='/runtime/launch':
                if not (folder/'published.json').is_file():return self.json(409,{'error':'Projekt zuerst veröffentlichen'})
                project=parse_qs(urlsplit(self.path).query).get('project',[projects.HOME])[0]
                config=folder/'runtime-target.json'
                session=obj.get('session')
                with ads.gateway.lock:
                    if session:
                        if session!=ads.gateway.session or folder!=getattr(ads.gateway,'project_scope',None):
                            return self.json(403,{'error':'ADS-Verbindung bitte erneut herstellen'})
                        net,port=ads.gateway.target.rsplit(':',1)
                        projects.atomic(config,dict(net=net,port=int(port),operate=bool(ads.gateway.operation_mode)))
                    elif config.is_file():
                        projects.atomic(config,{})
                if obj.get('browser') is not False:
                    runtime.launch(self.server.server_port,project,folder/'runtime-browser')
                return self.json(200,{})
            if name=='/runtime/connect':
                if not (folder/'published.json').is_file():return self.json(404,{'error':'Projekt noch nicht veröffentlicht'})
                config=folder/'runtime-target.json'
                settings=json.loads(config.read_bytes()) if config.is_file() else {}
                if not settings:return self.json(200,{})
                with ads.gateway.lock:
                    if (ads.gateway.session and folder==getattr(ads.gateway,'project_scope',None)
                        and ads.gateway.target==f"{settings['net']}:{settings['port']}"
                        and bool(ads.gateway.operation_mode)==settings['operate']):
                        return self.json(200,ads.gateway.connection_info())
                    return self.json(200,ads.gateway.call('connect',settings,folder,published=True))
            if name=='/media':
                kind=obj.get('type')
                raw=base64.b64decode(obj.get('base64',''),validate=True)
                match={
                    'image/png':('png',raw.startswith(b'\x89PNG\r\n\x1a\n')),
                    'image/jpeg':('jpg',raw.startswith(b'\xff\xd8\xff')),
                    'image/webp':('webp',raw[:4]==b'RIFF' and raw[8:12]==b'WEBP')
                }.get(kind)
                if not match or not match[1] or len(raw)>8000000:raise ValueError('PNG, JPEG oder WebP bis 8 MB erwartet')
                filename=uuid.uuid4().hex+'.'+match[0]
                (folder/'media').mkdir(exist_ok=True)
                (folder/'media'/filename).write_bytes(raw)
                return self.json(201,{'path':'media/'+filename})
            if name=='/types/delete':
                with lock:
                    catalog=json.loads((folder/'types.json').read_bytes())
                    key=obj['name']
                    types=catalog.get('dut',{})
                    if key not in types:raise ValueError('Datentyp fehlt')
                    del types[key]
                    if re.search(r'\b'+re.escape(key)+r'\b',json.dumps([types,obj['pages']]),re.I):
                        raise ValueError('Der Typ wird von einer Seite oder einem Datentyp verwendet.')
                    catalog.get('dutFolders',{}).pop(key,None)
                    projects.atomic(folder/'types.json',catalog)
                    return self.json(200,dict(dut=types,folders=catalog.get('dutFolders',{})))
            if name in ('/types/dut','/types/check','/interface/parse'):
                from dut import merge_catalog,parse_interface
                with lock:
                    catalog=json.loads((folder/'types.json').read_bytes())
                    if name=='/interface/parse':
                        return self.json(200,{'parameters':parse_interface(obj['source'],catalog.get('constants'))})
                    files=obj.get('files')
                    if not isinstance(files,list) or not 1<=len(files)<=500:
                        raise ValueError('Eine bis 500 DUT-Dateien auswählen')
                    names=merge_catalog(catalog,files)
                    if name=='/types/check':
                        return self.json(200,{'types':{key:catalog['dut'][key] for key in names}})
                    if 'folder' in obj:
                        for key in names:
                            catalog.setdefault('dutFolders',{})[key]=obj['folder']
                    projects.atomic(folder/'types.json',catalog)
                    return self.json(200,{'names':names,'dut':catalog['dut'],'folders':catalog.get('dutFolders',{})})
            if name=='/types/import':
                from import_tc import symbols
                source=obj.get('xml')
                if not isinstance(source,str) or re.search(r'<!DOCTYPE|<!ENTITY',source,re.I):
                    raise ValueError('Ungültige TMC-Datei')
                catalog=symbols(ET.fromstring(source))
                if not catalog['roots']:raise ValueError('TMC-Datei enthält keine SPS-Symbole')
                with lock:
                    prior=json.loads((folder/'types.json').read_bytes())
                    prior.update(catalog)
                    projects.atomic(folder/'types.json',prior)
                return self.json(200,dict(roots=len(catalog['roots']),types=len(catalog['types'])))
            if name!='/changes.json':return self.respond(404)
            if not isinstance(obj.get('pages'),list) or not obj['pages']:return self.respond(400)
            with lock:
                f=folder/'changes.json'
                prev=json.loads(f.read_bytes()) if f.exists() else {}
                if obj.get('revision')!=prev.get('revision',0)+1: return self.respond(409)
                if not (folder/'draft-base.json').exists() or obj.get('merged') is True:
                    (folder/'draft-base.json').write_bytes((folder/'project.json').read_bytes())
                local=obj.pop('localProfile',None)
                if local is not None:
                    net=local['net']
                    if net:ads.address(net,local['port'])
                    profile=dict(net=net,port=local['port'],operate=local.get('operate') is True)
                    if local.get('network'):
                        from lan import validate
                        config=validate(local['network'])
                        projects.atomic(folder/'network.json',config)
                    projects.atomic(folder/'editor-local.json',profile)
                    if local.get('network') and config['ads'] and net:
                        projects.atomic(folder/'lan-target.json',dict(net=net,port=profile['port']))
                    body=json.dumps(obj,ensure_ascii=False).encode()
                tmp=folder/'changes.tmp'
                tmp.write_bytes(body)
                if f.exists():
                    versions=folder/'versions'
                    versions.mkdir(exist_ok=True)
                    (versions/(str(prev['revision'])+'.json')).write_bytes(f.read_bytes())
                    (folder/'previous.json').write_bytes(f.read_bytes())
                os.replace(tmp,f)
            self.respond(200,b'{}')
        except (ValueError,KeyError,TypeError,ET.ParseError,ads.AdsError) as error:self.json(400,{'error':str(error)})
        except PermissionError:self.json(403,{'error':'Windows hat den Zugriff verweigert'})
        except FileNotFoundError:self.json(404,{'error':'Projekt fehlt'})
        except OSError as error:self.json(400,{'error':str(error)})
if __name__=='__main__':
    if '--write' in sys.argv:ads.configure_writes()
    server=ThreadingHTTPServer(('127.0.0.1',8765),Studio)
    if '--open' in sys.argv: webbrowser.open('http://127.0.0.1:8765/')
    server.serve_forever()
