"""Isolated tablet viewer with opt-in read access. Never publishes the editor or PLC sources."""
import ads,sys,struct,ssl,re,projects,ipaddress,base64,secrets,subprocess,hashlib,shutil,json
from server import Studio,ThreadingHTTPServer,data

class Viewer(Studio):
    def authorized(self):
        return secrets.compare_digest(self.headers.get('Authorization','').encode(),self.server.authorization)
    def do_POST(self):
        if self.path!='/ads/read' or not self.server.feed:return self.respond(405)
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
            result=self.server.feed['driver'].call('read',dict(session=self.server.feed['session'],paths=allowed))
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
        if path=='/':
            self.send_response(302)
            self.send_header('Location','/runtime' if self.server.release else '/run')
            self.end_headers()
        elif path=='/project.json':self.respond(200,self.server.snapshot)
        elif path=='/types.json':self.respond(200,self.server.meta)
        elif path=='/changes.json':self.respond(200,b'{}')
        elif path in ('/index.html','/runtime/launch','/runtime/connect'):self.respond(404)
        else:super().do_GET()

def create(ip,port,password,feed=None,project=None):
    ip=ipaddress.IPv4Address(ip)
    if not any(ip in ipaddress.ip_network(n) for n in ('10.0.0.0/8','192.168.0.0/16','172.16.0.0/12','127.0.0.0/8')):
        raise ValueError('Private lokale IPv4 erforderlich')
    cert=data/f'{ip}.crt'
    key=data/f'{ip}.key'
    if not cert.exists() or not key.exists():
        openssl=shutil.which('openssl') or r'C:\Program Files\Git\mingw64\bin\openssl.exe'
        subprocess.run([openssl,'req','-x509','-newkey','rsa:3072','-nodes','-days','180','-subj','/CN=TwinVis','-addext',f'subjectAltName=IP:{ip}','-keyout',str(key),'-out',str(cert)],check=True,stderr=subprocess.PIPE)
    ctx=ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
    ctx.load_cert_chain(cert,key)
    print('SHA256',hashlib.sha256(ssl.PEM_cert_to_DER_cert(cert.read_text())).hexdigest())
    folder=projects.directory(data,project) if project else data
    release=json.loads((folder/'published.json').read_bytes()) if project else None
    pages=release['pages'] if release else projects.document(folder)['pages']
    for page in pages:
        for i in page['items']:
            i['actions']=[a for a in i.get('actions',[]) if a[0] in ('Assign33','InputBoxVariable','InputType','InputBoxMin','InputBoxMax')]
            i['props']={k:v for k,v in i.get('props',{}).items() if k=='1999528970' or '[INDEX]' in v}
    http=ThreadingHTTPServer((str(ip),port),Viewer)
    http.feed=feed
    http.origin=str(ip)+':'+str(http.server_port)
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

if __name__=='__main__':
    ip=input('Lokale IPv4 des Windows-PCs: ').strip()
    password=secrets.token_urlsafe(14)
    feed=None
    if '--readonly' in sys.argv:
        profile=json.loads((data/'tablet.json').read_bytes())
        approved=profile['read']
        if not isinstance(approved,list) or not approved or not all(ads.PATH.fullmatch(k) for k in approved):
            raise ValueError('Keine gültige Lesefreigabe')
        driver=ads.Gateway(ads.ReadOnlyNative)
        info=driver.call('connect',{'net':profile['net'],'port':profile['port']})
        feed=dict(driver=driver,allow=set(approved),session=info['session'])
    project=sys.argv[sys.argv.index('--project')+1] if '--project' in sys.argv else None
    with create(ip,8766,password,feed,project) as http:
        print(f'https://{ip}:8766/   Benutzer tablet   Kennwort {password}')
        http.serve_forever()
