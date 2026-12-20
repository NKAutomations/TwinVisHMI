"""Published runtime with deterministic browser-side ADS updates."""
import subprocess
import tempfile
import threading
from pathlib import Path
from unittest.mock import patch

import projects
import server


def element(item_id, kind, x, y, **properties):
    return dict(id=item_id, kind=kind, x=x, y=y, w=220, h=90, **properties)


with tempfile.TemporaryDirectory() as temp:
    data=Path(temp)
    projects.bootstrap(data)
    project=projects.create(data,'Runtime-Eingabe')
    folder=projects.directory(data,project['id'])
    pages=[
        dict(name='Startseite',w=860,h=500,items=[
            element('menu','PageMenu',25,25,text='Navigation',links=[dict(title='Details öffnen',target='Details')]),
            element('clock','DigitalDisplay',285,25,bind='Fixture.Tick',text='Live'),
            element('switch','Button',25,150,bind='Fixture.Enabled',text='Schalten',event='Umschalten'),
            element('table','Table',285,150,bind='Fixture.Rows',columns='Name',start=1,count=2,index='Test.Selection'),
        ]),
        dict(name='Details',w=860,h=500,items=[
            element('back','PageMenu',25,25,links=[dict(title='Zurück zur Startseite',target='Startseite')]),
            element('detail','DigitalDisplay',285,25,bind='Fixture.Detail'),
        ]),
    ]
    projects.atomic(folder/'project.json',pages)
    projects.publish(folder,0,'Startseite')
    projects.atomic(folder/'types.json',dict(readonly=True,operationMode='project',operations={'fixture.enabled':'value'}))
    with patch.object(server,'data',data),server.ThreadingHTTPServer(('127.0.0.1',0),server.Studio) as app:
        threading.Thread(target=app.serve_forever,daemon=True).start()
        try:
            subprocess.run(['node','test_runtime_input.cjs',f'http://127.0.0.1:{app.server_port}',project['id']],check=True)
        finally:
            app.shutdown()
