import socket
import struct
import subprocess
import tempfile
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from unittest.mock import patch

import ads
import projects
import server
import viewer
from test_actuator import Fixture, NET, ROOT

class ServiceTarget(Fixture):
    def write(self,group,offset,payload):
        if group==0xF005 and not self.handles[offset].startswith(ROOT+'['):
            path=self.handles[offset]
            value=struct.unpack('<?' if self.symbols[path][0]=='BOOL' else '<h',payload)[0]
            self.values[path]=value
            self.commands.append((path,value))
            return
        super().write(group,offset,payload)

class EmbedPage(BaseHTTPRequestHandler):
    def do_GET(self):
        body=b'<!doctype html><iframe></iframe>'
        self.send_response(200)
        self.send_header('Content-Length',str(len(body)))
        self.end_headers()
        self.wfile.write(body)

with tempfile.TemporaryDirectory() as temp:
    data = Path(temp)
    projects.bootstrap(data)
    fixture = ServiceTarget(NET, 851)
    fixture.commands=[]
    for name,typ,initial in [('Hour','INT',0),('Action','BOOL',False),('Minute','INT',30),('Active','BOOL',False),('Reset','BOOL',False),
                             ('Messages[1].Ack','BOOL',False),('Messages[2].Ack','BOOL',False),
                             ('Messages[1].Name','STRING(31)','Service'),('Messages[2].Name','STRING(31)','Fehler')]:
        path='GVL_Demo.'+name
        offset=len(fixture.by_offset)+1
        fixture.values[path]=initial
        fixture.symbols[path]=(typ,offset)
        fixture.by_offset[offset]=path
    gateway = ads.Gateway(driver=lambda net, port: fixture, enable_writes=True)
    with socket.socket() as reserve:
        reserve.bind(('127.0.0.1', 0))
        port = reserve.getsockname()[1]

    def read_feed(folder, target, **policy):
        assert target['net'] == NET
        with patch.object(ads, 'Native', return_value=fixture):
            return real_feed(folder, target, **policy)

    real_feed = viewer.read_feed
    with patch.object(server, 'data', data), patch.object(ads, 'gateway', gateway), patch.object(ads, 'DATA', data), patch.object(viewer, 'read_feed', read_feed), server.ThreadingHTTPServer(('127.0.0.1', 0), server.Studio) as app:
        threading.Thread(target=app.serve_forever, daemon=True).start()
        try:
            with ThreadingHTTPServer(('127.0.0.1',0),EmbedPage) as parent:
                threading.Thread(target=parent.serve_forever,daemon=True).start()
                try:
                    subprocess.run(['node', 'test_shared_frame.cjs', f'http://127.0.0.1:{app.server_port}', str(port), str(parent.server_port)], check=True)
                finally:
                    parent.shutdown()
            assert [fixture.values[f'{ROOT}[{i}].Enabled'] for i in (1, 2, 3)] == [False, True, False]
            assert [fixture.values[f'{ROOT}[{i}].Setpoint'] for i in (1, 2, 3)] == [20, 20, 35]
            assert [fixture.values['GVL_Demo.'+key] for key in ('Hour','Minute','Active','Reset','Messages[2].Ack')]==[23,59,True,False,False]
            assert [v for k,v in fixture.commands if k=='GVL_Demo.Action']==[True,False,True],fixture.commands
            for name in ('Messages[2].Ack','Reset'):
                assert [v for k,v in fixture.commands if k=='GVL_Demo.'+name]==[True,False],fixture.commands
        finally:
            if hasattr(app, 'network_services'):
                for project in projects.list_projects(data)[1:]:
                    folder = projects.directory(data, project['id'])
                    app.network_services.apply(data, folder, project['id'], {'action': 'stop'})
            app.shutdown()
            gateway.close()
