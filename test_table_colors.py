"""Published table regression with synthetic ADS responses in the browser."""
import subprocess
import tempfile
import threading
from pathlib import Path
from unittest.mock import patch

import projects
import server

with tempfile.TemporaryDirectory() as temp:
    data = Path(temp)
    projects.bootstrap(data)
    project = projects.create(data, 'Table colors')
    folder = projects.directory(data, project['id'])
    page = projects.document(folder)['pages'][0]
    for column, (root, fields) in enumerate((
        ('Demo.Messages', ['sZeitstempel', 'sMeldTxt', 'nColor']),
        ('Demo.History', ['sZeitstempel', 'sText', 'dwFarbe']),
        ('Demo.arrLog', ['sText', 'dwTextColor', 'dwBackgroundColor']),
    )):
        page['items'].append(dict(
            id=f'table-{column}', kind='Table', x=20 + column * 410, y=20,
            w=390, h=250, size=17, bind=root, count=120, start=1,
            index=f'Demo.Selection{column}', props={
                str(i): f'{root}[INDEX].{field}' for i, field in enumerate(fields)
            },
        ))
    page['items'].extend([
        dict(id='thermostat', kind='Thermostat', x=20, y=300, w=300, h=64,
             bind='Demo.Temp', fault='Demo.Fault', boost='Demo.Boost', moving='Demo.Moving'),
        dict(id='temperature', kind='Thermostat', x=340, y=300, w=300, h=64,
             bind='Demo.Direct'),
        dict(id='status', kind='StatusField', x=660, y=300, w=300, h=64,
             bind='Demo.Mode', statusLabels='0=Aus, 2=Bereit'),
    ])
    cover = dict(name='Beschnitt', w=1280, h=800, fit='Ausfüllen', items=[
        dict(id='edge', kind='Button', x=0, y=20, w=120, h=64, text='Randtaster',
             event='Umschalten', bind='Demo.Switch'),
    ])
    projects.atomic(folder / 'project.json', [page, cover])
    projects.publish(folder, 0, page['name'])
    metadata = dict(roots=[], readonly=True)
    projects.atomic(folder / 'types.json', metadata)
    with patch.object(server, 'data', data), server.ThreadingHTTPServer(('127.0.0.1', 0), server.Studio) as app:
        threading.Thread(target=app.serve_forever, daemon=True).start()
        try:
            subprocess.run(
                ['node', 'test_table_colors.cjs', f'http://127.0.0.1:{app.server_port}', project['id']],
                check=True,
            )
        finally:
            app.shutdown()
