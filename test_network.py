"""Start and stop the editor-managed viewer with an isolated ADS feed."""
import json
import socket
import subprocess
import tempfile
import threading
from pathlib import Path
from unittest.mock import patch

import projects
import server
import viewer


class Fixture:
    lock=threading.Lock()

    def __init__(self):
        self.rules={}
        self.operations={}
        self.value=56
        self.enabled=False

    def load_project_operations(self,folder,*,snapshot):
        from operation import project_rules
        self.operations=project_rules(folder,snapshot=snapshot)

    def call(self,op,request,folder):
        if op=='read':
            values={'Fixture.Value':self.value,'Fixture.Enabled':self.enabled}
            return {'values':{path:values.get(path,56) for path in request['paths']}}
        if request['path'].lower() not in self.operations:
            raise PermissionError()
        if op=='toggle' and request['path']=='Fixture.Enabled':
            self.enabled=not self.enabled
            return dict(verified=True,value=self.enabled)
        assert op=='write' and request['path']=='Fixture.Value'
        self.value=request['value']
        return dict(verified=True,value=self.value)

    def close(self):
        pass


with tempfile.TemporaryDirectory() as temp:
    data=Path(temp)
    projects.bootstrap(data)
    project=projects.create(data,'Netzwerktest')
    folder=projects.directory(data,project['id'])
    projects.atomic(folder/'runtime-target.json',dict(net='127.0.0.1.1.1',port=851))
    home=projects.document(folder)['pages'][0]
    home['items'].extend([
        dict(id='value',kind='DigitalDisplay',bind='Fixture.Value',text='Füllstand',x=0,y=0,w=200,h=65),
        dict(id='edit',kind='SpinControl',bind='Fixture.Value',min=0,max=100,x=0,y=70,w=200,h=40),
        dict(id='switch',kind='Button',bind='Fixture.Enabled',design='Wippschalter',text='Pumpe',
             x=240,y=110,w=200,h=100),
        dict(id='table',kind='Table',bind='Fixture.Rows',columns='Label',rowBackground='Color',
             start=-2,count=3,x=0,y=110,w=200,h=100),
        dict(id='template',kind='Label',tableOwner='table',bind='Fixture.Rows[INDEX].Detail',
             x=0,y=110,w=20,h=20),
        dict(id='child',kind='Frame',targets=['Detail'],args={'Actor':'Fixture.Actuators[Fixture.Index]'},
             x=240,y=0,w=200,h=100),
    ])
    detail=dict(name='Detail',w=200,h=100,interface=[dict(name='Actor',direction='INPUT')],
                items=[dict(id='reading',kind='Label',bind='Actor.Reading',x=0,y=0,w=150,h=80)])
    projects.atomic(folder/'project.json',[home,detail])
    with socket.socket() as reserve:
        reserve.bind(('127.0.0.1',0))
        port=reserve.getsockname()[1]
    def feed(folder,target,**policy):
        assert target['net']=='127.0.0.1.1.1'
        return dict(driver=Fixture(),session='fixture',folder=folder,**policy)
    with patch.object(server,'data',data),patch.object(viewer,'read_feed',feed),server.ThreadingHTTPServer(('127.0.0.1',0),server.Studio) as app:
        threading.Thread(target=app.serve_forever,daemon=True).start()
        try:
            subprocess.run(['node','test_network.cjs',f'http://127.0.0.1:{app.server_port}',project['id'],str(port)],check=True)
            saved=(folder/'lan-accounts.json').read_text()
            assert 'example-' not in saved
            assert json.loads(saved)['Viewer']['enabled'] is False
        finally:
            if hasattr(app,'network_services'):
                app.network_services.apply(data,folder,project['id'],{'action':'stop'})
            app.shutdown()
