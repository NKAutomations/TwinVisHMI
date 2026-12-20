"""End-to-end test of the actuator example using an in-memory ADS transport."""
import http.client,json,re,struct,subprocess,tempfile,threading,time
from contextlib import closing
from pathlib import Path
from unittest.mock import patch

import ads,projects,server,viewer
from actuator_example import FIELDS, ROOT, TYPE, create_example

NET='127.0.0.1.1.1'
INDEX='GVL_Demo.Selected'
ADC={'BOOL':(33,1),'INT':(2,2),'STRING(31)':(30,32)}

class Fixture:
    def __init__(self,net,port):
        assert (net,port)==(NET,851)
        self.values={}
        self.symbols={}
        self.by_offset={}
        self.handles={}
        for index,name in enumerate(('Zuluft','Abluft','Umluft'),1):
            values=dict(Name=name,Enabled=False,Running=False,Setpoint=20,Feedback=0,Alarm=index==3)
            for field,typ,_ in FIELDS:
                path=f'{ROOT}[{index}].{field}'
                offset=len(self.by_offset)+1
                self.values[path]=values[field]
                self.symbols[path]=(typ,offset)
                self.by_offset[offset]=path
        offset=len(self.by_offset)+1
        self.values[INDEX]=1
        self.symbols[INDEX]=('INT',offset)
        self.by_offset[offset]=INDEX

    def close(self):pass
    def state(self):return 5

    @staticmethod
    def entry(name,typ,offset,adt,size):
        name,typ=name.encode(),typ.encode()
        return struct.pack('<6I3H',33+len(name)+len(typ),0x4020,offset,size,adt,0,len(name),len(typ),0)+name+b'\0'+typ+b'\0\0'

    def point(self,offset):
        path=self.by_offset[offset]
        typ,_=self.symbols[path]
        value=self.values[path]
        if typ=='BOOL':return struct.pack('<?',value)
        if typ=='INT':return struct.pack('<h',value)
        return value.encode().ljust(32,b'\0')

    def read(self,group,offset,size,payload=None):
        root=self.entry(ROOT,'ARRAY[1..3] OF '+TYPE,0,65,1024)+self.entry(INDEX,'INT',self.symbols[INDEX][1],2,2)
        if group==0xF008:return b'\x01'
        if group==0xF00C:return struct.pack('<II',2,len(root))
        if group==0xF00B:return root
        if group==0xF00F:
            def definition(name,typ,children=b'',count=0):
                name,typ=name.encode(),typ.encode()
                return struct.pack('<8I5H',45+len(name)+len(typ)+len(children),1,0,0,0,0,0,0,len(name),len(typ),0,0,count)+name+b'\0'+typ+b'\0\0'+children
            self.types=definition(TYPE,'',b''.join(definition(n,t) for n,t,_ in FIELDS),len(FIELDS))
            return struct.pack('<6I',2,len(root),1,len(self.types),0,0)
        if group==0xF00E:return self.types
        if group==0xF009:
            path=payload.rstrip(b'\0').decode()
            if path not in self.symbols:ads.check(1808)
            typ,point=self.symbols[path]
            return self.entry(path,typ,point,*ADC[typ])
        if group==0xF003:
            path=payload.rstrip(b'\0').decode()
            point=self.symbols[path][1]
            self.handles[point]=path
            return struct.pack('<I',point)
        if group==0xF080:
            offsets=[struct.unpack_from('<III',payload,i*12)[1] for i in range(offset)]
            return bytes(4*offset)+b''.join(self.point(o) for o in offsets)
        raise AssertionError(group)

    def write(self,group,offset,payload):
        if group==0xF006:
            self.handles.pop(struct.unpack('<I',payload)[0],None)
            return
        assert group==0xF005
        path=self.handles[offset]
        if path==INDEX:
            self.values[path]=struct.unpack('<h',payload)[0]
            return
        prefix,field=path.rsplit('.',1)
        if field=='Running':
            self.values[path]=struct.unpack('<?',payload)[0]
            return
        if field=='Enabled':self.values[path]=struct.unpack('<?',payload)[0]
        elif field=='Setpoint':self.values[path]=struct.unpack('<h',payload)[0]
        else:raise AssertionError(path)
        running=self.values[prefix+'.Enabled']
        self.values[prefix+'.Running']=running
        self.values[prefix+'.Feedback']=self.values[prefix+'.Setpoint'] if running else 0

if __name__=='__main__':
    with tempfile.TemporaryDirectory() as temp:
        data=Path(temp)
        projects.bootstrap(data)
        project=create_example(data)
        folder=projects.directory(data,project['id'])
        overview,detail=projects.document(folder)['pages']
        next(i for i in overview['items'] if i['kind']=='Table').update(index=INDEX,indexMode='ADS')
        panel=next(i for i in overview['items'] if i['kind']=='Frame')
        panel['args']['Aktor']=f'{ROOT}[{INDEX}]'
        panel.update(kind='Drawer',text='Aktordetails')
        projects.atomic(folder/'project.json',[overview,detail])
        projects.publish(folder,0,overview['name'])
        projects.atomic(folder/'runtime-target.json',dict(net=NET,port=851,operate=True))
        fixture=Fixture(NET,851)
        gateway=ads.Gateway(driver=lambda net,port:fixture,enable_writes=True)
        with patch.object(server,'data',data),patch.object(ads,'gateway',gateway),patch.object(ads,'DATA',data),server.ThreadingHTTPServer(('127.0.0.1',0),server.Studio) as app:
            server_thread=threading.Thread(target=app.serve_forever,daemon=True)
            server_thread.start()
            try:
                subprocess.run(['node','test_actuator.cjs',f'http://127.0.0.1:{app.server_port}',project['id']],check=True)
                assert gateway.io.values[f'{ROOT}[2].Feedback']==63
                assert gateway.io.values[f'{ROOT}[1].Enabled'] is False
                assert gateway.io.values[f'{ROOT}[3].Enabled'] is False
                assert gateway.io.values[INDEX]==3
                print('PASS actuator area from blank project through production HMI and scoped ADS')
                detail['items'].append(dict(id='test-hold',kind='PushSwitch',bind='Aktor.Running',x=0,y=0,w=30,h=30))
                projects.atomic(folder/'project.json',[overview,detail])
                projects.publish(folder,0,overview['name'])
                memory=Fixture(NET,851)
                with patch.object(ads,'Native',return_value=memory):
                    feed=viewer.read_feed(folder,dict(net=NET,port=851),derive=True,operate=True)
                with viewer.create('127.0.0.1',0,None,feed,project['id'],transport='http',data_root=data) as lan:
                    threading.Thread(target=lan.serve_forever,daemon=True).start()
                    try:
                        def send(operation,**payload):
                            with closing(http.client.HTTPConnection('127.0.0.1',lan.server_port,timeout=3)) as client:
                                client.request('POST','/ads/'+operation,json.dumps(payload),{'Origin':lan.base_url})
                                response=client.getresponse()
                                return response.status,json.loads(response.read())
                        enabled=f'{ROOT}[1].Enabled'
                        running=f'{ROOT}[3].Running'
                        assert send('toggle',path=enabled)[1]['verified']
                        assert send('read',paths=[enabled])[1]['values'][enabled] is True
                        assert send('write',path=INDEX,value=90)[0]==400
                        assert send('write',path=f'{ROOT}[1].Alarm',value=True)[0]==403
                        assert send('press',path=running)[1]['verified']
                        deadline=time.monotonic()+3
                        while memory.values[running] and time.monotonic()<deadline:
                            time.sleep(.025)
                        assert memory.values[running] is False
                        print('PASS LAN ADS write/readback, index limits and timed release on the in-memory target')
                    finally:
                        lan.shutdown()
                        feed['driver'].close()
            finally:
                app.shutdown()
                gateway.close()
