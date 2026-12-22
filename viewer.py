"""Serve a published HMI on a selected local interface."""
import argparse,socket,struct,ssl,re,ipaddress,base64,secrets,subprocess,hashlib,shutil,json
from pathlib import Path
from urllib.parse import urlencode,urlsplit

import ads,projects
from server import Studio,ThreadingHTTPServer,data

PRIVATE_LAN=tuple(map(ipaddress.IPv4Network,('10.0.0.0/8','192.168.0.0/16','172.16.0.0/12')))
WRITE_ACTIONS={'write','toggle','pulse','press','release'}

def local_ipv4(prompt=True):
    with socket.socket(socket.AF_INET,socket.SOCK_DGRAM) as route:
        try:
            route.connect(('192.0.2.1',9))
            address=ipaddress.IPv4Address(route.getsockname()[0])
            if any(address in network for network in PRIVATE_LAN):return str(address)
        except OSError:
            pass
    candidates={address[4][0] for address in socket.getaddrinfo(socket.gethostname(),None,socket.AF_INET)}
    private=sorted(ip for ip in candidates if any(ipaddress.IPv4Address(ip) in network for network in PRIVATE_LAN))
    if len(private)==1:return private[0]
    if not prompt:return ''
    return input('Lokale IPv4 des Windows-PCs'+(' ('+', '.join(private)+')' if private else '')+': ').strip()

class Viewer(Studio):
    frame_policy = ''

    def role(self):
        credential=self.headers.get('Authorization','')
        if self.server.accounts:
            from lan_accounts import authorize
            return authorize(self.server.project_folder,credential)
        expected=self.server.authorization
        return 'view' if expected is None or secrets.compare_digest(credential.encode(),expected) else None
    def client_allowed(self):
        return (ipaddress.IPv4Address(self.client_address[0]) in self.server.network
                and self.headers.get('Host')==self.server.host_header)
    def challenge(self):
        self.send_response(401)
        self.send_header('WWW-Authenticate','Basic realm="TwinVis", charset="UTF-8"')
        self.send_header('Cache-Control','no-store')
        self.send_header('Content-Length','0')
        self.end_headers()
    def do_POST(self):
        if not self.client_allowed():return self.respond(403)
        action=urlsplit(self.path).path.removeprefix('/ads/')
        feed=self.server.feed
        if not feed or action not in {'read',*WRITE_ACTIONS}:return self.respond(405)
        if action in WRITE_ACTIONS and not feed.get('operate'):return self.respond(405)
        role=self.role()
        if not role:return self.challenge()
        if self.headers.get('Origin')!=self.server.base_url:
            return self.respond(403)
        if action in WRITE_ACTIONS and self.server.accounts and role!='operate':return self.respond(403)
        try:
            n=int(self.headers.get('Content-Length',0))
            if not 0<n<250000:return self.respond(413)
            request=json.loads(self.rfile.read(n))
            payload=dict(session=feed['session'])
            if action=='read':
                paths=request['paths']
                if not isinstance(paths,list) or len(paths)>400 or not all(isinstance(k,str) and len(k)<=512 for k in paths):
                    return self.respond(400)
                payload['paths']=[k for k in dict.fromkeys(paths) if k in feed['allow']]
            else:
                path=request['path']
                if not isinstance(path,str) or len(path)>512 or path not in feed['allow']:
                    return self.json(403,{'error':'Symbol ist in dieser Runtime nicht freigegeben'})
                payload.update(path=path,value=request.get('value'))
                if action=='release':
                    token=request.get('token')
                    if not isinstance(token,str) or not re.fullmatch(r'[A-Za-z0-9_-]{22}',token):
                        return self.json(400,{'error':'Ungültige Taster-Bestätigung'})
                    payload['token']=token
            result=feed['driver'].call(action,payload,feed.get('folder'))
            self.respond(200,json.dumps(result).encode())
        except PermissionError:
            self.json(403,{'error':'Diese Aktion ist für das Symbol nicht freigegeben'})
        except (ads.AdsError,ValueError,TypeError,KeyError,OSError,struct.error):
            self.respond(400,b'{"error":"ADS-Daten nicht verfuegbar"}')
    def do_GET(self):
        if not self.client_allowed():return self.respond(403)
        role=self.role()
        if not role:return self.challenge()
        path=self.path.split('?')[0]
        if path=='/published.json':
            return self.respond(200,self.server.release) if self.server.release else self.json(404,{"error":"Keine Veröffentlichung"})
        if re.fullmatch('/media/[a-f0-9]{32}[.](png|jpg|webp)',path):
            if self.server.release and path[1:] not in self.server.images:return self.respond(404)
            f=self.server.project_folder/path[1:]
            if not f.is_file():return self.respond(404)
            return self.respond(200,f.read_bytes(),{'png':'image/png','jpg':'image/jpeg','webp':'image/webp'}[f.suffix[1:]])
        if path=='/' or path=='/run' and self.server.release:
            self.send_response(302)
            self.send_header('Location',self.server.runtime_path if self.server.release else '/run')
            self.end_headers()
        elif path=='/project.json':self.respond(200,self.server.snapshot)
        elif path=='/types.json':
            meta=dict(self.server.meta)
            feed=self.server.feed
            if feed and feed.get('operate') and (role=='operate' or not self.server.accounts):
                meta['operationMode']='project'
                meta['operations']=feed['operations']
            return self.json(200,meta)
        elif path=='/changes.json':self.respond(200,b'{}')
        elif re.fullmatch('/asset[0-9]+[.]png',path) and self.server.project_folder==self.server.data_root:
            asset=self.server.project_folder/path[1:]
            return self.respond(200,asset.read_bytes(),'image/png') if asset.is_file() else self.respond(404)
        elif path in ('/runtime','/run','/studio.js','/widgets.js','/style.css'):super().do_GET()
        else:self.respond(404)

def tls_context(data,ip):
    cert=data/f'{ip}.crt'
    key=data/f'{ip}.key'
    if not cert.exists() or not key.exists():
        openssl=shutil.which('openssl') or r'C:\Program Files\Git\mingw64\bin\openssl.exe'
        if not Path(openssl).is_file():raise ValueError('Für das erste HTTPS-Zertifikat wird OpenSSL benötigt, zum Beispiel aus Git für Windows.')
        try:
            subprocess.run([openssl,'req','-x509','-newkey','rsa:3072','-nodes','-days','180','-subj','/CN=TwinVis','-addext',f'subjectAltName=IP:{ip}','-keyout',str(key),'-out',str(cert)],check=True,stderr=subprocess.PIPE,timeout=30)
        except subprocess.SubprocessError as error:
            raise ValueError('Das HTTPS-Zertifikat konnte nicht erstellt werden') from error
    ctx=ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
    ctx.load_cert_chain(cert,key)
    return ctx,hashlib.sha256(ssl.PEM_cert_to_DER_cert(cert.read_text())).hexdigest()

class ViewerServer(ThreadingHTTPServer):
    def process_request_thread(self,request,address):
        if self.tls:
            try:
                request.settimeout(8)
                request=self.tls.wrap_socket(request,server_side=True)
            except OSError:
                self.shutdown_request(request)
                return
        super().process_request_thread(request,address)

def create(ip,port,password,feed=None,project=None,*,transport='https',network=None,data_root=None,accounts=False):
    data_root=data if data_root is None else data_root
    ip=ipaddress.IPv4Address(ip)
    permitted=(ipaddress.IPv4Network('127.0.0.0/8'),) if ip.is_loopback else PRIVATE_LAN
    network=ipaddress.IPv4Network(network or f'{ip}/24',strict=False)
    if ip not in network or not any(network.subnet_of(private) for private in permitted):
        raise ValueError('IPv4 und Netz müssen im selben privaten Adressbereich liegen')
    if transport not in ('http','https') or transport=='http' and (accounts or password is not None):
        raise ValueError('Anmeldung erfordert HTTPS')
    folder=projects.directory(data_root,project) if project else data_root
    release_file=folder/'published.json'
    if project and not release_file.is_file():
        raise ValueError('Diese HMI bitte einmal im Editor unter Runtime veröffentlichen.')
    release=json.loads(release_file.read_bytes()) if project else None
    ctx,fingerprint=tls_context(data_root,ip) if transport=='https' else (None,None)
    pages=release['pages'] if release else projects.document(folder)['pages']
    db=json.loads((folder/'types.json').read_bytes())
    if feed and feed.get('derive'):
        from read_scope import PublishedReads
        settings=(release or {}).get('settings',{})
        feed['allow']=PublishedReads(pages,db.get('constants',{}),roots=db.get('roots',[]),types=db.get('types'),
                                     local_variables=settings.get('localVariables',[]),aliases=db.get('aliases'))
    if feed and feed.get('operate'):
        if not release or not feed.get('derive'):
            raise ValueError('Bedienung setzt eine veröffentlichte HMI voraus')
        driver=feed['driver']
        driver.rules.clear()
        driver.load_project_operations(folder,snapshot=release)
        feed['operations']={key:rule['mode'] for key,rule in driver.operations.items()}
    for page in pages:
        for i in page['items']:
            i['actions']=[a for a in i.get('actions',[]) if a[0] in ('Assign33','SignatureName','InputBoxVariable','InputType','InputBoxMin','InputBoxMax')]
            i['props']={k:v for k,v in i.get('props',{}).items()
                        if isinstance(v,str) and (k in ('1999528970','401380312','654395497') or '[INDEX]' in v)}
    meta={k:db.get(k,{}) for k in ('constants','labels')}
    if feed:meta['readonly']=True
    http=ViewerServer((str(ip),port),Viewer)
    http.feed=feed
    http.accounts=accounts
    http.tls=ctx
    http.fingerprint=fingerprint
    http.network=network
    http.data_root=data_root
    http.origin=str(ip)+':'+str(http.server_port)
    http.host_header=str(ip) if http.server_port=={'https':443,'http':80}[transport] else http.origin
    http.base_url=transport+'://'+http.host_header
    http.runtime_path='/runtime'+('?' + urlencode({'project':project}) if project and project!=projects.HOME else '')
    http.meta=meta
    http.snapshot=json.dumps(pages).encode()
    http.project_folder=folder
    http.images={item.get('image') for page in pages for item in page['items']}
    http.revision=release['revision'] if release else None
    http.release=json.dumps(dict(release,pages=pages)).encode() if release else None
    http.authorization=None if password is None else b'Basic '+base64.b64encode(('tablet:'+password).encode())
    return http

def legacy_feed(folder):
    profile=json.loads((folder/'tablet.json').read_bytes())
    approved=profile['read']
    if not isinstance(approved,list) or not approved or not all(isinstance(k,str) and ads.PATH.fullmatch(k) for k in approved):
        raise ValueError('Keine gültige Lesefreigabe')
    return read_feed(folder,profile,allow=set(approved))

def read_feed(folder,target,*,operate=False,**policy):
    driver=ads.Gateway(ads.Native if operate else ads.ReadOnlyNative,enable_writes=operate)
    try:
        info=driver.call('connect',{'net':target['net'],'port':target['port']},folder)
    except Exception:
        driver.close()
        raise
    return dict(driver=driver,session=info['session'],folder=folder,operate=operate,**policy)

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--ip',help='Lokale IPv4, sonst automatische Auswahl')
    parser.add_argument('--port',type=int,default=8766)
    parser.add_argument('--project',default=projects.HOME,help='Projekt-ID aus der Editor-URL')
    mode=parser.add_mutually_exclusive_group()
    mode.add_argument('--readonly',action='store_true',help='Lokales ADS-Leseprofil tablet.json voraussetzen')
    mode.add_argument('--offline',action='store_true',help='Veröffentlichte HMI ohne ADS öffnen')
    args=parser.parse_args()
    password=secrets.token_urlsafe(14)
    driver=None
    try:
        ip=args.ip or local_ipv4()
        folder=projects.directory(data,args.project)
        settings=folder/'tablet.json'
        feed=None
        if args.readonly and not settings.is_file():
            raise ValueError('ADS-Leseprofil fehlt im lokalen Projektordner (tablet.json).')
        if settings.is_file() and not args.offline:
            try:
                feed=legacy_feed(folder)
                driver=feed['driver']
            except (OSError,ValueError,TypeError,KeyError,struct.error) as error:
                if args.readonly:raise
                print('ADS nicht verfügbar: '+str(error),flush=True)
        with create(ip,args.port,password,feed,args.project) as http:
            print(f'SHA256    {http.fingerprint}',flush=True)
            print(f'Webvisu   {http.base_url}{http.runtime_path}',flush=True)
            print(f'Benutzer tablet   Kennwort {password}',flush=True)
            print('ADS-Lesebetrieb' if feed else 'Anzeige ohne SPS-Verbindung',flush=True)
            print('Zum Beenden Strg+C drücken.',flush=True)
            http.serve_forever()
    except KeyboardInterrupt:
        return 0
    except (OSError,ValueError,TypeError,KeyError,struct.error,subprocess.SubprocessError) as error:
        print('TwinVis Webvisu: '+str(error),flush=True)
        return 1
    finally:
        if driver:driver.close()
    return 0

if __name__=='__main__':
    raise SystemExit(main())
