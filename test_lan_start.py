"""Run the standalone LAN entry point with only a temporary publication."""
import socket
import tempfile
import urllib.request
from pathlib import Path
from unittest.mock import patch

import lan_start
import projects

with tempfile.TemporaryDirectory() as temp:
    root=Path(temp)
    projects.bootstrap(root)
    project=projects.create(root,'Test')['id']
    folder=projects.directory(root,project)
    projects.publish(folder,0,'Startseite')
    with socket.socket() as reserve:
        reserve.bind(('127.0.0.1',0))
        port=reserve.getsockname()[1]
    projects.atomic(folder/'network.json',dict(ip='127.0.0.1',network='127.0.0.0/8',
                    port=port,transport='http',login='none',ads=False,operate=False))
    def verify(prompt):
        with urllib.request.urlopen(f'http://127.0.0.1:{port}/',timeout=4) as response:
            assert '/runtime?project='+project in response.url
            assert b'studio.js' in response.read()
    with patch.object(lan_start,'data',root),patch('sys.argv',['lan_start.py']),patch('builtins.input',verify):
        lan_start.run()
    print('PASS LAN publication without Studio')
