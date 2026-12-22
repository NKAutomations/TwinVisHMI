"""Local editor controls for a published LAN runtime."""
import ipaddress
import json
import secrets
import threading

import ads
import lan_accounts
import projects
import viewer


def load(folder):
    path=folder/'network.json'
    if path.is_file():
        return json.loads(path.read_bytes())
    ip=viewer.local_ipv4(prompt=False)
    return dict(ip=ip,network=str(ipaddress.IPv4Network(f'{ip}/24',strict=False)) if ip else '',
                port=8766,transport='https',login='tablet',ads=(folder/'tablet.json').is_file())


def validate(value):
    ip=ipaddress.IPv4Address(value['ip'])
    network=ipaddress.IPv4Network(value['network'],strict=False)
    permitted=(ipaddress.IPv4Network('127.0.0.0/8'),) if ip.is_loopback else viewer.PRIVATE_LAN
    if ip not in network or not any(network.subnet_of(private) for private in permitted):
        raise ValueError('IP-Adresse muss im gewählten privaten Netz liegen')
    port=value['port']
    if type(port) is not int or not 1<=port<=65535:
        raise ValueError('Port muss zwischen 1 und 65535 liegen')
    transport=value['transport']
    login=value['login']
    if transport not in ('http','https') or login not in ('tablet','accounts','none') or transport=='http' and login!='none':
        raise ValueError('HTTP ist nur ohne Anmeldung verfügbar')
    use_ads=value.get('ads') is True
    return dict(ip=str(ip),network=str(network),port=port,transport=transport,login=login,ads=use_ads,
                operate=use_ads and value.get('operate') is True)

def saved_target(folder):
    for name in ('lan-target.json','editor-local.json','runtime-target.json','tablet.json'):
        path=folder/name
        if path.is_file():
            target=json.loads(path.read_bytes())
            if target.get('net') and target.get('port'):
                return target
    return None

def selected_target(folder,session):
    if not session:
        return saved_target(folder)
    with ads.gateway.lock:
        if session!=ads.gateway.session or folder!=getattr(ads.gateway,'project_scope',None):
            raise ValueError('ADS-Verbindung bitte erneut herstellen')
        net,port=ads.gateway.target.rsplit(':',1)
        return dict(net=net,port=int(port))

class NetworkServices:
    def __init__(self):
        self.active={}
        self.lock=threading.Lock()

    def status(self,folder):
        with self.lock:
            return self._status(folder)

    def _status(self,folder):
        settings=load(folder)
        response=dict(settings=settings,profile=bool(saved_target(folder)),
                      published=(folder/'published.json').is_file(),accounts=lan_accounts.public(folder))
        active=self.active.get(folder)
        if active:
            http,config,password=active
            response['active']=dict(url=http.base_url+http.runtime_path,settings=config,
                                    user='tablet' if password else None,password=password,
                                    revision=http.revision,fingerprint=http.fingerprint)
        return response

    def apply(self,data,folder,project,request):
        with self.lock:
            action=request['action']
            if action=='account':
                lan_accounts.update(folder,request['name'],request.get('password'),request['role'],request['enabled'])
            elif action=='stop':
                active=self.active.pop(folder,None)
                if active:
                    http,_,_=active
                    http.shutdown()
                    http.server_close()
                    if http.feed:
                        with http.feed['driver'].lock:
                            http.feed['driver'].close()
            elif action in ('save','start'):
                config=validate(request['settings'])
                if action=='save':
                    projects.atomic(folder/'network.json',config)
                else:
                    if folder in self.active:
                        raise ValueError('Die Runtime zuerst stoppen')
                    if not (folder/'published.json').is_file():
                        raise ValueError('Projekt zuerst veröffentlichen')
                    if config['login']=='accounts' and not any(account['enabled'] for account in lan_accounts.public(folder)):
                        raise ValueError('Für diesen Modus mindestens ein Konto aktivieren')
                    password=secrets.token_urlsafe(16) if config['login']=='tablet' else None
                    target=selected_target(folder,request.get('session')) if config['ads'] else None
                    if config['ads'] and not target:
                        raise ValueError('Zuerst im Editor mit der gewünschten SPS verbinden')
                    feed=viewer.read_feed(folder,target,derive=True,operate=config['operate']) if target else None
                    http=None
                    try:
                        http=viewer.create(config['ip'],config['port'],password,feed,project,
                                           transport=config['transport'],network=config['network'],data_root=data,
                                           accounts=config['login']=='accounts')
                        projects.atomic(folder/'network.json',config)
                        if target:
                            projects.atomic(folder/'lan-target.json',dict(net=target['net'],port=target['port']))
                        worker=threading.Thread(target=http.serve_forever,kwargs={'poll_interval':.1},daemon=True)
                        worker.start()
                    except Exception:
                        if http:
                            http.server_close()
                        if feed:
                            feed['driver'].close()
                        raise
                    self.active[folder]=(http,config,password)
            else:
                raise ValueError('Unbekannte Netzwerkaktion')
            return self._status(folder)
