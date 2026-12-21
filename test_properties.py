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
