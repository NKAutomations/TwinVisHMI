import socket
import subprocess
import tempfile
import threading
from pathlib import Path
from unittest.mock import patch

import ads
import projects
import server
import viewer
from test_actuator import Fixture, NET, ROOT

with tempfile.TemporaryDirectory() as temp:
    data = Path(temp)
    projects.bootstrap(data)
    fixture = Fixture(NET, 851)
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
            subprocess.run(['node', 'test_shared_frame.cjs', f'http://127.0.0.1:{app.server_port}', str(port)], check=True)
            assert [fixture.values[f'{ROOT}[{i}].Enabled'] for i in (1, 2, 3)] == [False, True, False]
            assert [fixture.values[f'{ROOT}[{i}].Setpoint'] for i in (1, 2, 3)] == [20, 20, 35]
        finally:
            if hasattr(app, 'network_services'):
                for project in projects.list_projects(data)[1:]:
                    folder = projects.directory(data, project['id'])
                    app.network_services.apply(data, folder, project['id'], {'action': 'stop'})
            app.shutdown()
            gateway.close()
