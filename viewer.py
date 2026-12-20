"""Serve a published HMI over HTTPS with optional read-only ADS."""
import argparse,socket,struct,ssl,re,ipaddress,base64,secrets,subprocess,hashlib,shutil,json
from pathlib import Path
from urllib.parse import urlencode,urlsplit

import ads,projects
from server import Studio,ThreadingHTTPServer,data

PRIVATE_LAN=tuple(map(ipaddress.IPv4Network,('10.0.0.0/8','192.168.0.0/16','172.16.0.0/12')))

def local_ipv4():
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
    return input('Lokale IPv4 des Windows-PCs'+(' ('+', '.join(private)+')' if private else '')+': ').strip()

class Viewer(Studio):
    def authorized(self):
        return secrets.compare_digest(self.headers.get('Authorization','').encode(),self.server.authorization)
    def do_POST(self):
        if urlsplit(self.path).path!='/ads/read' or not self.server.feed:return self.respond(405)
        if not self.authorized():return self.respond(401)
        if self.headers.get('Origin')!='https://'+self.server.origin or self.headers.get('Host')!=self.server.origin:
            return self.respond(403)
        try:
            n=int(self.headers.get('Content-Length',0))
            if not 0<n<250000:return self.respond(413)
            request=json.loads(self.rfile.read(n))
            paths=request['paths']
            if not isinstance(paths,list) or len(paths)>400 or not all(isinstance(k,str) for k in paths):
                return self.respond(400)
            allowed=[k for k in paths if k in self.server.feed['allow']]
            result=self.server.feed['driver'].call('read',dict(session=self.server.feed['session'],paths=allowed),self.server.feed.get('folder'))
            self.respond(200,json.dumps(result).encode())
        except (ads.AdsError,ValueError,TypeError,KeyError,OSError,struct.error):
            self.respond(400,b'{"error":"ADS-Daten nicht verfuegbar"}')
    def do_GET(self):
        if not secrets.compare_digest(self.headers.get('Authorization','').encode(),self.server.authorization):
            self.send_response(401)
            self.send_header('WWW-Authenticate','Basic realm="TwinVis Tablet"')
            self.end_headers()
            return
        path=self.path.split('?')[0]
        if path=='/published.json':
            return self.respond(200,self.server.release) if self.server.release else self.json(404,{"error":"Keine Veröffentlichung"})
        if re.fullmatch('/media/[a-f0-9]{32}[.](png|jpg|webp)',path):
            f=self.server.project_folder/path[1:]
            if not f.is_file():return self.respond(404)
            return self.respond(200,f.read_bytes(),{'png':'image/png','jpg':'image/jpeg','webp':'image/webp'}[f.suffix[1:]])
        if path=='/' or path=='/run' and self.server.release:
            self.send_response(302)
            self.send_header('Location',self.server.runtime_path if self.server.release else '/run')
            self.end_headers()
        elif path=='/project.json':self.respond(200,self.server.snapshot)
        elif path=='/types.json':self.respond(200,self.server.meta)
        elif path=='/changes.json':self.respond(200,b'{}')
        elif path in ('/index.html','/runtime/launch','/runtime/connect') or re.fullmatch('/asset[0-9]+[.]png',path) and self.server.project_folder!=data:self.respond(404)
        else:super().do_GET()

def create(ip,port,password,feed=None,project=None):
    ip=ipaddress.IPv4Address(ip)
    if not (ip.is_loopback or any(ip in network for network in PRIVATE_LAN)):
        raise ValueError('Private lokale IPv4 erforderlich')
    folder=projects.directory(data,project) if project else data
    release_file=folder/'published.json'
    if project and not release_file.is_file():
        raise ValueError('Diese HMI bitte einmal im Editor unter Runtime veröffentlichen.')
    release=json.loads(release_file.read_bytes()) if project else None
    cert=data/f'{ip}.crt'
    key=data/f'{ip}.key'
    if not cert.exists() or not key.exists():
        openssl=shutil.which('openssl') or r'C:\Program Files\Git\mingw64\bin\openssl.exe'
        if not Path(openssl).is_file():raise ValueError('Für das erste HTTPS-Zertifikat wird OpenSSL benötigt, zum Beispiel aus Git für Windows.')
        subprocess.run([openssl,'req','-x509','-newkey','rsa:3072','-nodes','-days','180','-subj','/CN=TwinVis','-addext',f'subjectAltName=IP:{ip}','-keyout',str(key),'-out',str(cert)],check=True,stderr=subprocess.PIPE)
    ctx=ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
    ctx.load_cert_chain(cert,key)
    print('SHA256',hashlib.sha256(ssl.PEM_cert_to_DER_cert(cert.read_text())).hexdigest())
    pages=release['pages'] if release else projects.document(folder)['pages']
    for page in pages:
        for i in page['items']:
            i['actions']=[a for a in i.get('actions',[]) if a[0] in ('Assign33','InputBoxVariable','InputType','InputBoxMin','InputBoxMax')]
            i['props']={k:v for k,v in i.get('props',{}).items() if k=='1999528970' or '[INDEX]' in v}
    http=ThreadingHTTPServer((str(ip),port),Viewer)
    http.feed=feed
    http.origin=str(ip)+':'+str(http.server_port)
    http.runtime_path='/runtime'+('?' + urlencode({'project':project}) if project and project!=projects.HOME else '')
    db=json.loads((folder/'types.json').read_bytes())
    meta={k:db.get(k,{}) for k in ('constants','labels')}
    if feed:meta['readonly']=True
    http.meta=json.dumps(meta).encode()
    http.snapshot=json.dumps(pages).encode()
    http.project_folder=folder
    http.release=json.dumps(dict(release,pages=pages)).encode() if release else None
    http.authorization=b'Basic '+base64.b64encode(('tablet:'+password).encode())
    http.socket=ctx.wrap_socket(http.socket,server_side=True)
    return http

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
                profile=json.loads(settings.read_bytes())
                approved=profile['read']
                if not isinstance(approved,list) or not approved or not all(isinstance(k,str) and ads.PATH.fullmatch(k) for k in approved):
                    raise ValueError('Keine gültige Lesefreigabe')
                driver=ads.Gateway(ads.ReadOnlyNative)
                info=driver.call('connect',{'net':profile['net'],'port':profile['port']},folder)
                feed=dict(driver=driver,allow=set(approved),session=info['session'],folder=folder)
            except (OSError,ValueError,TypeError,KeyError,struct.error) as error:
                if args.readonly:raise
                print('ADS nicht verfügbar: '+str(error),flush=True)
        with create(ip,args.port,password,feed,args.project) as http:
            print(f'Webvisu   https://{http.origin}{http.runtime_path}',flush=True)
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
