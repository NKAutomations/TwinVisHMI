"""Build and publish four instruments through the editor in an empty project."""
import subprocess
import tempfile
import threading
from pathlib import Path
from unittest.mock import patch

import launch
import projects
import server

with tempfile.TemporaryDirectory() as temp:
    data=Path(temp)
    projects.bootstrap(data)
    with patch.object(server,'data',data),server.ThreadingHTTPServer(('127.0.0.1',0),server.Studio) as app:
        threading.Thread(target=app.serve_forever,daemon=True).start()
        try:
            with patch.object(launch,'PORT',app.server_port):
                assert launch.existing_studio()
                with patch.object(launch,'STUDIO_PROTOCOL',server.STUDIO_PROTOCOL+1):
                    try:
                        launch.existing_studio()
                    except RuntimeError as error:
                        assert 'andere TwinVis-Studio-Version' in str(error)
                    else:
                        raise AssertionError('Older Studio protocol was accepted')
            subprocess.run(['node','test_instruments.cjs',f'http://127.0.0.1:{app.server_port}'],check=True)
        finally:
            app.shutdown()
