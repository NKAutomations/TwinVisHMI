"""Empty-project checks plus optional read-only local reference rendering."""
import subprocess
import tempfile
import threading
from pathlib import Path
from unittest.mock import patch

import projects
import server


def check(mode):
    with server.ThreadingHTTPServer(('127.0.0.1',0),server.Studio) as app:
        threading.Thread(target=app.serve_forever,daemon=True).start()
        try:
            subprocess.run(['node','test_properties.cjs',f'http://127.0.0.1:{app.server_port}',mode],check=True)
        finally:
            app.shutdown()


with tempfile.TemporaryDirectory() as temp:
    projects.bootstrap(Path(temp))
    with patch.object(server,'data',Path(temp)):
        check('editor')
if (server.data/'Bindungen.csv').exists():
    check('reference')

    package=projects.export_project(server.data,'Portabilität')
    with tempfile.TemporaryDirectory() as temp:
        data=Path(temp)
        projects.bootstrap(data)
        project=projects.import_project(data,package)
        folder=projects.directory(data,project['id'])
        for version in (package['draft'],package['release']):
            if version:
                assert all(p.get('legacyPresentation') for p in version['pages'])
        with patch.object(server,'data',data):
            check('portable-'+project['id'])
