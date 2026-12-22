"""TwinCAT ADS router bridge. Native code is loaded only on explicit connection."""
import ctypes as c
from notifications import Header,ChangeFeed
import json, struct, re, threading, math, time, secrets
from pathlib import Path
from twincat_paths import Installation

DATA=Path(__file__).resolve().parent/'data'
PATH=re.compile(r'\.?[A-Za-z_]\w*(?:\[-?\d+(?:,-?\d+)*\])*(?:\.[A-Za-z_]\w*(?:\[-?\d+(?:,-?\d+)*\])*)*',re.ASCII)
FORMATS={'BOOL':'?','BYTE':'B','USINT':'B','SINT':'b','INT':'h','UINT':'H','WORD':'H',
         'DINT':'i','UDINT':'I','DWORD':'I','LINT':'q','ULINT':'Q','LWORD':'Q',
         'REAL':'f','LREAL':'d','TIME':'I','TOD':'I','DT':'I','DATE':'I','TIME_OF_DAY':'I','DATE_AND_TIME':'I'}
class AdsError(ValueError): pass

def check(code):
    if code:
        msg={6:'Zielport nicht erreichbar',7:'AMS-Route prüfen',1861:'Zeitüberschreitung',
             1808:'Symbol fehlt',1809:'Symbolversion geändert',1797:'Datengröße falsch'}.get(code,'ADS-Fehler')
        raise AdsError(f'{msg} (0x{code:X})')

def address(net,port):
    if not isinstance(net,str) or not re.fullmatch(r'\d{1,3}(?:\.\d{1,3}){5}',net) or type(port)!=int or not (port in (801,811,821,831) or 851<=port<=899):
        raise AdsError('AMS-Net-ID und SPS-Port 801/811/821/831 oder 851–899 prüfen')
    return bytes(map(int,net.split('.')))+struct.pack('<H',port)

class Native:
    def __init__(self,net,port):
        self.notification_callbacks=[]
        self.addr=c.create_string_buffer(address(net,port),8)
        path=next((path for path in Installation().ads_dlls() if path.is_file()),None)
        if path is None:
            raise AdsError('TwinCAT ADS-DLL (x64) nicht gefunden. Prüfe, ob die lokale TwinCAT-ADS-Komponente installiert ist.')
        try:
            self.dll=c.WinDLL(str(path))
        except OSError as error:
            raise AdsError(f'TwinCAT ADS-DLL konnte nicht geladen werden: {path.name}. Prüfe die x64-ADS-Installation.') from error
        self.port=self.dll.AdsPortOpenEx()
        if self.port<=0:raise AdsError('Lokaler ADS-Router nicht erreichbar')
        try: check(self.dll.AdsSyncSetTimeoutEx(self.port,1800))
        except Exception:
            self.close()
            raise
    def close(self):
        if self.port>0:
            self.dll.AdsPortCloseEx(self.port)
            self.port=0
            self.notification_callbacks.clear()
    def state(self):
        ads,device=c.c_ushort(),c.c_ushort()
        check(self.dll.AdsSyncReadStateReqEx(self.port,self.addr,c.byref(ads),c.byref(device)))
        return ads.value
    def read(self,group,offset,size,payload=None):
        out=c.create_string_buffer(size)
        used=c.c_uint()
        args=(self.port,self.addr,group,offset,size,out)
        if payload is None:code=self.dll.AdsSyncReadReqEx2(*args,c.byref(used))
        else:code=self.dll.AdsSyncReadWriteReqEx2(*args,len(payload),payload,c.byref(used))
        check(code)
        return out.raw[:used.value]
    def notification_callback(self,receiver):
        callback=c.WINFUNCTYPE(None,c.c_void_p,c.POINTER(Header),c.c_uint32)(receiver)
        # Keep callbacks alive until the port closes even if unregistering fails.
        self.notification_callbacks.append(callback)
        return callback
    def subscribe(self,symbol,callback,token,interval):
        attributes=(c.c_uint32*4)(symbol[4],4,interval*10000,interval*10000)
        handle=c.c_uint32()
        code=self.dll.AdsSyncAddDeviceNotificationReqEx(
            self.port,self.addr,symbol[2],symbol[3],attributes,callback,token,c.byref(handle))
        if code:raise OSError(f'ADS-Notification 0x{code:X}')
        return handle.value
    def unsubscribe(self,handle):
        code=self.dll.AdsSyncDelDeviceNotificationReqEx(self.port,self.addr,handle)
        if code:raise OSError(f'ADS-Notification 0x{code:X}')
    def write(self,group,offset,payload):
        check(self.dll.AdsSyncWriteReqEx(self.port,self.addr,group,offset,len(payload),payload))

class ReadOnlyNative(Native):
    def write(self,*args):
        raise PermissionError('ADS-Lesemodus')
    def read(self,group,*args):
        if group not in (0xF008,0xF00C,0xF00B,0xF009,0xF080,0xF00F,0xF00E):
            raise PermissionError('ADS-Lesemodus')
        return super().read(group,*args)

def entry(buf,pos=0):
    size,group,offset,width,adt,flags,n,t,comment=struct.unpack_from('<6I3H',buf,pos)
    if size<33+n+t+comment or pos+size>len(buf):raise AdsError('Ungültiger Symbolsatz')
    start=pos+30
    name=buf[start:start+n].decode('cp1252','replace')
    typ=buf[start+n+1:start+n+1+t].decode('cp1252','replace')
    return pos+size,(name,typ,group,offset,width,flags,adt)

def decode(typ,b,adt):
    typ=typ.upper()
    if adt==30 or typ.startswith('STRING'):return b.split(b'\0')[0].decode('cp1252','replace')
    if adt==31 or typ.startswith('WSTRING'):return b.decode('utf-16-le','replace').split('\0')[0]
    fmt=FORMATS.get(typ) or {2:'h',3:'i',4:'f',5:'d',16:'b',17:'B',18:'H',19:'I',20:'q',21:'Q',33:'?'}.get(adt)
    if not fmt or struct.calcsize('<'+fmt)!=len(b):raise AdsError('Kein Skalar')
    v=struct.unpack('<'+fmt,b)[0]
    if not math.isfinite(v):raise AdsError('Kein Messwert')
    return str(v) if abs(v)>2**53-1 else v

class Gateway:
    def __init__(self,driver=Native,enable_writes=False):
        self.driver=driver
        self.enable_writes=enable_writes
        self.lock=threading.RLock()
        self.io=None
        self.session=None
        self.cache={}
        self.rules={}
        self.aliases={}
        self.holds={}
        self.operations={}
        self.operation_mode=None
        self.operation_patterns={}
        self.feed=None
        self.feed_owner=None
        self.feed_seen=0
    def close(self):
        feed=self.feed
        if feed:feed.close()
        self.feed=None
        self.feed_owner=None
        for path in list(self.holds):
            try:self.end_hold(path)
            except (AdsError,OSError,ValueError,struct.error):pass
        if self.io:self.io.close()
        self.io=None
        self.cache.clear()
        self.rules={}
        self.operations={}
        self.operation_mode=None
        self.operation_patterns={}
        self.session=None
    def version(self):
        if self.io.state()!=5:raise AdsError('SPS nicht in RUN')
        v=self.io.read(0xF008,0,1)
        if len(v)!=1:raise AdsError('Symbolversion fehlt')
        return v
    def connect(self,net,port,policy_dir=None,operate=False,published=False):
        self.close()
        self.io=self.driver(net,port)
        self.target=f'{net}:{port}'
        self.rev=self.version()
        count,size=struct.unpack('<II',self.io.read(0xF00C,0,8))
        if not 0<count<=300000 or not 0<size<=64000000:raise AdsError('Symboltabelle fehlt oder ist zu groß')
        raw=self.io.read(0xF00B,0,size)
        pos=0
        roots=[]
        for _ in range(count):
            pos,(name,typ,*_)=entry(raw,pos)
            dims=[]
            while m:=re.fullmatch(r'ARRAY\s*\[([-\d.,\s]+)\]\s*OF\s*(.+)',typ,re.I):
                for a,b in re.findall(r'(-?\d+)\s*\.\.\s*(-?\d+)',m[1]):
                    dims.append([int(a),int(b)-int(a)+1])
                typ=m[2]
            roots.append([name,typ,dims])
        if self.version()!=self.rev:raise AdsError('Symboltabelle wurde geändert')
        folder=policy_dir or DATA
        db=json.loads((folder/'types.json').read_bytes())
        self.names={r[0].lower():r[0] for r in roots}
        self.aliases={k.lower():'.'+v for k,v in db.get('aliases',{}).items()}
        policy=folder/'ads-permissions.json'
        if self.enable_writes and self.driver is not ReadOnlyNative and policy.exists():
            rules=json.loads(policy.read_bytes())
            if rules.get('target')==self.target:
                self.rules={key:rule for key,rule in rules.get('symbols',{}).items()
                            if PATH.fullmatch(key) and isinstance(rule,dict)
                            and rule.get('type') and rule.get('mode','value') in ('value','pulse','hold')}
        if operate:
            if not self.enable_writes or self.driver is ReadOnlyNative:
                raise PermissionError('TwinVis läuft im Lesemodus')
            metadata=folder/'operation-target.json'
            if metadata.is_file() or (folder/'Bindungen.csv').is_file():
                if not metadata.is_file() or json.loads(metadata.read_bytes()).get('target')!=self.target:
                    raise PermissionError('Die Bedienfreigabe passt nicht zu diesem ADS-Ziel')
                from operation import action_rules
                self.operations=action_rules(folder)
                self.operation_mode='imported'
            else:
                self.load_project_operations(folder,published)
        self.session=secrets.token_urlsafe(24)
        self.roots=roots
        return self.connection_info()

    def connection_info(self):
        return dict(session=self.session,roots=self.roots,target=self.target,version=self.rev[0],allowed=list(self.rules),operationMode=self.operation_mode,operations={k:v['mode'] for k,v in self.operations.items()},holds=[key for key,rule in self.rules.items() if rule.get('mode')=='hold' and rule.get('plcTimeoutVerified') is True],pulses=[key for key,rule in self.rules.items() if rule.get('mode')=='pulse' and rule.get('plcTimeoutVerified') is True])

    def load_project_operations(self,folder,published=False,*,snapshot=None):
        from operation import pattern, project_rules
        rules=project_rules(folder,published,snapshot=snapshot)
        patterns={}
        for path,rule in rules.items():
            if '[]' in path:
                matcher=re.compile(re.escape(path).replace(r'\[\]',r'\[-?\d+(?:,-?\d+)*\]'))
                patterns.setdefault(pattern(path),[]).append((matcher,rule))
        for path in list(self.holds):
            self.end_hold(path)
        self.operations=rules
        self.operation_patterns=patterns
        self.operation_mode='project'
    def canonical(self,path):
        full=path
        for head in sorted(re.findall(r'^\.?\w+\.\w+|^\.?\w+',path)+[path.split('.')[0]],key=len,reverse=True):
            actual=next((self.names[k] for k in (head.lower(),self.aliases.get(head.lower(),'').lower(),'.'+head.lower()) if k in self.names),None)
            if actual:
                full=actual+path[len(head):]
                break
        return full

    def info(self,path):
        if path in self.cache:return self.cache[path]
        if len(path)>512 or not PATH.fullmatch(path):raise AdsError('Kein gültiger Symbolpfad')
        full=self.canonical(path)
        try:
            sym=entry(self.io.read(0xF009,0,16384,full.encode('ascii')+b'\0'))[1]
        except AdsError as e:
            if not any(code in str(e) for code in ('0x710','0x721')):raise
            sym=None
        if len(self.cache)>8000:self.cache.clear()
        self.cache[path]=sym
        return sym
    def read_many(self,paths):
        if not isinstance(paths,list) or len(paths)>400:raise AdsError('Zu viele Variablen')
        result,missing={},[]
        batch=[]
        for path in dict.fromkeys(paths):
            if not isinstance(path,str) or not PATH.fullmatch(path) or len(path)>512:
                missing.append(path)
                continue
            sym=self.info(path)
            if not sym or sym[6]==65 or sym[1].startswith('ARRAY') or not 0<sym[4]<=2048 or sym[5]&0x16:
                missing.append(path)
                continue
            batch.append((path,sym))
        for start in range(0,len(batch),100):
            block=batch[start:start+100]
            req=b''.join(struct.pack('<III',*s[2:5]) for _,s in block)
            pos=4*len(block)
            size=pos+sum(s[4] for _,s in block)
            raw=self.io.read(0xF080,len(block),size,req)
            if len(raw)!=size:raise AdsError('Unvollständige Sammelantwort')
            for j,(path,s) in enumerate(block):
                try:
                    check(struct.unpack_from('<I',raw,j*4)[0])
                    result[path]=decode(s[1],raw[pos:pos+s[4]],s[6])
                except AdsError:missing.append(path)
                pos+=s[4]
        if self.version()!=self.rev:raise AdsError('Symbolversion geändert')
        return dict(values=result,missing=missing)
    def write_rule(self,path):
        if not isinstance(path,str) or not PATH.fullmatch(path):return None
        if path in self.rules:return self.rules[path]
        if self.operations:
            from operation import pattern
            normalized=path.lower().lstrip('.')
            if self.operation_mode=='imported':return self.operations.get(normalized) or self.operations.get(pattern(path))
            if normalized in self.operations:return self.operations[normalized]
            for matcher,rule in self.operation_patterns.get(pattern(normalized),[]):
                if matcher.fullmatch(normalized):return rule
        return None

    def write_one(self,path,value,*,pulse=False,toggle=False,hold=False):
        rule=self.write_rule(path)
        if not rule:raise PermissionError('Kein freigegebenes Symbol')
        if rule.get('mode')=='function':
            if not (toggle or hold) or pulse:
                raise PermissionError('Funktion erfordert Tasten oder Umschalten')
            # Always allow the managed release after a mode change.
            if toggle or value is True:
                mode_path=path.rsplit('.',1)[0]+'.'+rule.get('modeField','iMode')
                mode=self.read_many([mode_path])['values'].get(mode_path)
                if type(mode) is not int or mode!=(1 if toggle else 0):
                    raise PermissionError('Funktionsmodus fehlt oder hat sich geändert')
        elif rule.get('mode','value')!=('hold' if hold else 'pulse' if pulse else 'value'):
            raise PermissionError('Befehlstyp passt nicht zur Freigabe')
        if (pulse or hold) and ((not rule.get('managedRelease') and rule.get('plcTimeoutVerified') is not True) or rule['type']!='BOOL'):
            raise PermissionError('PLC-Timeout für Taster nicht bestätigt')
        sym=self.info(path)
        if not sym or sym[5]&0x36 or sym[0].lstrip('.').casefold()!=self.canonical(path).lstrip('.').casefold():
            raise PermissionError('Name, Rechte oder Typ weichen ab')
        typ=sym[1].split('.')[-1].upper()
        expected=rule['type']
        numeric=typ in FORMATS and typ!='BOOL'
        if not (typ==expected or expected=='NUMBER' and numeric
                or expected=='SCALAR' and (numeric or typ=='BOOL' or typ.startswith(('STRING','WSTRING')))):
            raise PermissionError('ADS-Datentyp passt nicht zur Aktion')
        if toggle or pulse:
            if typ!='BOOL':raise ValueError('BOOL erwartet')
            current=self.read_many([path])['values'].get(path)
            if type(current)!=bool:raise AdsError('Schaltzustand nicht lesbar')
            if pulse and current:raise ValueError('Taster ist bereits aktiv')
            value=True if pulse else not current
        if typ=='BOOL':
            if type(value)!=bool:raise ValueError('BOOL erwartet')
        if typ.startswith(('STRING','WSTRING')) and not pulse and not toggle:
            if not isinstance(value,str) or '\x00' in value:raise ValueError('Text ohne Nullzeichen erwartet')
            terminator=b'\0\0' if typ.startswith('WSTRING') else b'\0'
            raw=value.encode('utf-16-le' if len(terminator)==2 else 'cp1252')+terminator
            limit=min(sym[4],rule.get('maxBytes',sym[4]))
            if len(raw)>limit:raise ValueError('Text zu lang')
            raw=raw.ljust(sym[4],b'\0')
        else:
            if typ not in FORMATS:raise ValueError('Datentyp kann nicht geschrieben werden')
            if typ!='BOOL' and (type(value) not in (int,float) or not math.isfinite(value)
                               or not rule['min']<=value<=rule['max'] or 'values' in rule and value not in rule['values']):raise ValueError('Wert außerhalb der Freigabe')
            if FORMATS[typ] not in ('?','d','f') and type(value)!=int:raise ValueError('Ganzzahl erwartet')
            try:raw=struct.pack('<'+FORMATS[typ],value)
            except (struct.error,OverflowError) as e:raise ValueError('Wert außerhalb des Datentyps') from e
        if len(raw)!=sym[4]:raise PermissionError('Typgröße abweichend')
        handle=self.io.read(0xF003,0,4,sym[0].encode('ascii')+b'\0')
        try:
            if self.version()!=self.rev:raise AdsError('Symbolversion geändert')
            offset=struct.unpack('<I',handle)[0]
            if pulse:
                duration=rule.get('durationMs',100)
                if type(duration)!=int or not 50<=duration<=500:raise ValueError('Impulsdauer 50–500 ms erwartet')
                try:
                    self.io.write(0xF005,offset,raw)
                    time.sleep(duration/1000)
                finally:
                    self.io.write(0xF005,offset,b'\0')
            else:self.io.write(0xF005,offset,raw)
        finally:self.io.write(0xF006,0,handle)
        observed=self.read_many([path])['values'].get(path)
        expected=False if pulse else value
        verified=observed==expected
        if typ=='REAL' and observed is not None:verified=math.isclose(observed,expected,rel_tol=1e-6,abs_tol=1e-8)
        return dict(accepted=True,verified=verified,value=observed)
    def begin_hold(self,path):
        rule=self.write_rule(path) or {}
        limit=rule.get('maxHoldMs')
        if rule.get('mode') not in ('hold','function') or not (rule.get('managedRelease') or rule.get('plcTimeoutVerified') is True):
            raise PermissionError('Taster nicht freigegeben')
        if type(limit)!=int or not 100<=limit<=3000:raise ValueError('Tastergrenze 100–3000 ms erwartet')
        if path in self.holds:raise ValueError('Taste bereits gedrückt')
        if self.read_many([path])['values'].get(path) is not False:
            raise ValueError('Taste ist bereits aktiv oder nicht lesbar')
        token=secrets.token_urlsafe(16)
        timer=threading.Timer(limit/1000,self.expire_hold,(path,token))
        timer.daemon=True
        self.holds[path]=(token,timer)
        timer.start()
        try:
            result=self.write_one(path,True,hold=True)
        except Exception:
            self.expire_hold(path,token)
            raise
        return dict(result,token=token)

    def expire_hold(self,path,token):
        with self.lock:
            if self.holds.get(path,(None,))[0]!=token:return
            try:self.end_hold(path,token)
            except (AdsError,OSError,ValueError,struct.error):
                self.close()

    def end_hold(self,path,token=None):
        active=self.holds.get(path)
        if not active or token is not None and active[0]!=token:return dict(accepted=False)
        _,timer=self.holds.pop(path)
        timer.cancel()
        if self.version()!=self.rev:raise AdsError('Symbolversion geändert')
        return self.write_one(path,False,hold=True)

    def call(self,op,obj,policy_dir=None,*,published=False):
        with self.lock:
            try:
                if op=='connect':
                    result=self.connect(obj['net'],obj['port'],policy_dir,operate=obj.get('operate') is True,published=published)
                    self.project_scope=policy_dir
                    if obj.get('includeTypes') is True:
                        from ads_types import upload
                        try:
                            result['catalog']=upload(self.io)
                            if self.version()!=self.rev:raise AdsError('Symbolversion geändert')
                        except (ValueError,OSError) as error:
                            result.pop('catalog',None)
                            result['catalogError']=str(error)
                    return result
                if policy_dir!=getattr(self,'project_scope',None):raise PermissionError('ADS-Sitzung gehört zu einem anderen Projekt')
                if op in ('write','toggle','pulse','press','release') and not self.enable_writes:raise PermissionError('ADS-Lesemodus')
                if not self.session or obj.get('session')!=self.session:raise PermissionError('Keine aktive ADS-Sitzung')
                if op=='close':
                    self.close()
                    return {}
                if op=='refresh':
                    if self.operation_mode=='project':self.load_project_operations(policy_dir or DATA)
                    return self.connection_info()
                if op=='read' and obj.get('notificationMs') is not None:
                    interval=obj['notificationMs']
                    paths=obj['paths']
                    if type(interval)!=int or not 100<=interval<=2000:
                        raise ValueError('ADS-Zyklus muss zwischen 100 und 2000 ms liegen')
                    if not isinstance(paths,list) or len(paths)>400 or any(not isinstance(path,str) for path in paths):
                        raise ValueError('Ungültige Pfadliste')
                    paths=list(dict.fromkeys(path for path in paths if len(path)<=512 and PATH.fullmatch(path)))
                    owner=obj.get('notificationOwner','default')
                    if not isinstance(owner,str) or len(owner)>64:raise ValueError('Ungültiger Notification-Client')
                    if self.feed and owner!=self.feed_owner:
                        if time.monotonic()-self.feed_seen<3:
                            if self.version()!=self.rev:raise AdsError('Symbolversion geändert')
                            result=self.read_many(paths)
                            return dict(result,notifications=0,fallback=len(paths))
                        self.feed.close()
                        self.feed=None
                    if self.feed is None:self.feed=ChangeFeed(self.io,decode)
                    self.feed_owner=owner
                    self.feed_seen=time.monotonic()
                    def verify():
                        if self.version()!=self.rev:raise AdsError('Symbolversion geändert')
                    return self.feed.snapshot(paths,interval,self.info,self.read_many,verify)
                if self.version()!=self.rev:raise AdsError('Symbolversion geändert')
                if op=='read':
                    if obj.get('notificationsOff') and self.feed and obj.get('notificationOwner','default')==self.feed_owner:
                        self.feed.close()
                        self.feed=None
                    return self.read_many(obj['paths'])
                if op in ('write','toggle','pulse','press','release'):
                    if not self.enable_writes or self.driver is ReadOnlyNative:raise PermissionError('ADS-Lesemodus')
                    with (DATA/'ads-audit.jsonl').open('a',encoding='utf8') as f:
                        event=dict(time=time.time(),target=self.target,path=obj['path'],value=obj.get('value'),operation=op)
                        f.write(json.dumps(dict(event,status='request'))+'\n')
                        f.flush()
                        try:
                            if op=='press':result=self.begin_hold(obj['path'])
                            elif op=='release':result=self.end_hold(obj['path'],obj['token'])
                            else:result=self.write_one(obj['path'],obj.get('value'),pulse=op=='pulse',toggle=op=='toggle')
                        except Exception as error:
                            f.write(json.dumps(dict(event,status='error',error=str(error)))+'\n')
                            raise
                        f.write(json.dumps(dict(event,status='accepted',verified=result.get('verified')))+'\n')
                        return result
                raise ValueError('Unbekannte Aktion')
            except PermissionError:raise
            except (AdsError,OSError,struct.error,KeyError):
                self.close()
                raise
gateway=Gateway(ReadOnlyNative)

def configure_writes():
    global gateway
    gateway=Gateway(Native,enable_writes=True)
