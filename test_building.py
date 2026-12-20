"""Build building controls from an empty HMI and exercise an isolated ADS target."""
import struct
import subprocess
import tempfile
import threading
from pathlib import Path
from unittest.mock import patch

import ads
import projects
import server
from actuator_example import ROOT
from test_actuator import Fixture, NET


class BuildingTarget(Fixture):
    def __init__(self):
        super().__init__(NET,851)
        self.writes=[]

    def write(self,group,offset,payload):
        if group==0xF005:
            path=self.handles[offset]
            value=struct.unpack('<?' if self.symbols[path][0]=='BOOL' else '<h',payload)[0]
            self.writes.append((path,value))
        super().write(group,offset,payload)


with tempfile.TemporaryDirectory() as temp:
    data=Path(temp)
    projects.bootstrap(data)
    fixture=BuildingTarget()
    gateway=ads.Gateway(driver=lambda net,port:fixture,enable_writes=True)
    with patch.object(server,'data',data),patch.object(ads,'gateway',gateway),patch.object(ads,'DATA',data),server.ThreadingHTTPServer(('127.0.0.1',0),server.Studio) as app:
        threading.Thread(target=app.serve_forever,daemon=True).start()
        try:
            subprocess.run(['node','test_building.cjs',f'http://127.0.0.1:{app.server_port}'],check=True)
            assert fixture.writes==[(f'{ROOT}[1].Setpoint',23),*[(f'{ROOT}[{i}].Enabled',value) for i in (1,2,3) for value in (True,False)]]
            assert all(fixture.values[f'{ROOT}[{i}].Enabled'] is False for i in (1,2,3))
        finally:
            app.shutdown()
            gateway.close()
