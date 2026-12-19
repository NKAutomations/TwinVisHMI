import json,shutil,subprocess,tempfile,threading
from pathlib import Path
from unittest.mock import patch
import routes,server

with tempfile.TemporaryDirectory() as temp:
    folder=Path(temp)
    for name in ('project.json','types.json',*(f.name for f in Path('data').glob('asset*.png'))):
        shutil.copy(Path('data')/name,folder)
    route=dict(name='Example',net='127.0.0.1.1.1',host='127.0.0.1')
    with patch.object(server,'data',folder),patch.object(routes,'installed',return_value=[route]),server.ThreadingHTTPServer(('127.0.0.1',0),server.Studio) as app:
        threading.Thread(target=app.serve_forever,daemon=True).start()
        try:
            subprocess.run(['node','test_projects.cjs',f'http://127.0.0.1:{app.server_port}'],check=True)
            subprocess.run(['node','test_interfaces.cjs',f'http://127.0.0.1:{app.server_port}'],check=True)
            assert not (folder/'changes.json').exists()
            assert len(list((folder/'projects').glob('*/published.json')))==1
        finally:app.shutdown()
