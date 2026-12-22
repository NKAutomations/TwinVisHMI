import argparse
from pathlib import Path
import re
import zipfile,tempfile,subprocess
root=Path(__file__).resolve().parent
version=(root/'VERSION').read_text(encoding='ascii').strip()
if not re.fullmatch(r'(?:0|[1-9][0-9]*)(?:\.(?:0|[1-9][0-9]*)){2}(?:-rc\.[1-9][0-9]*)?',version):
    raise SystemExit('Ungültige VERSION')
parser=argparse.ArgumentParser(description='Paket für eine leere TwinVis-Studio-Installation bauen')
parser.add_argument('--output',type=Path,default=root/'dist'/f'TwinVis-Studio-v{version}-Windows-x64.zip')
package=parser.parse_args().output
launcher=root/'TwinVis Studio.exe'
if not launcher.is_file():raise SystemExit('Zuerst Build-Launcher.ps1 ausführen.')
included='''
VERSION README.md GERÄTE.md CHANGELOG.md ADS-Freigaben.md
Build-Launcher.ps1 Setup.ps1 Webvisu.cmd lan_start.py TwinVisLauncher.cs
actuator_example.py ads.py ads_types.py bindings.py demo.py dut.py import_tc.py inspect_tc.py inventory.py
lan.py lan_accounts.py launch.py merge.py notifications.py operation.py projects.py read_scope.py routes.py
runtime.py server.py twincat_paths.py viewer.py
web/index.html web/studio.js web/style.css web/widgets.js
'''.split()
files={root/name for name in included}|{launcher,root/'TwinVis Runtime.exe'}
for pattern in ('*.dll','*.pyd','python.exe','pythonw.exe','LICENSE.txt','python.cat','python312.zip','python312._pth'):
    files.update((root/'.runtime').glob(pattern))
if missing:=[f.relative_to(root).as_posix() for f in sorted(files) if not f.is_file()]:
    raise SystemExit('Paketdateien fehlen: '+', '.join(missing))
package.parent.mkdir(parents=True,exist_ok=True)
with zipfile.ZipFile(package,'w',zipfile.ZIP_DEFLATED) as z:
    for f in sorted(files):z.write(f,f.relative_to(root))
with zipfile.ZipFile(package) as z,tempfile.TemporaryDirectory() as folder:
    assert z.testzip() is None
    assert not any(n.startswith('data/') for n in z.namelist())
    assert {'GERÄTE.md','TwinVis Studio.exe','TwinVis Runtime.exe','lan_start.py'}<=set(z.namelist())
    assert z.read('VERSION').decode('ascii').strip()==version
    z.extractall(folder)
    subprocess.run([str(Path(folder)/'.runtime/python.exe'),'-X','utf8','-c',"""
import launch,viewer,server,json,threading,http.client
with server.ThreadingHTTPServer(('127.0.0.1',0),server.Studio) as app:
    threading.Thread(target=app.serve_forever,daemon=True).start()
    try:
        for path in ('/','/studio/health','/studio.js','/widgets.js','/style.css','/project.json','/types.json','/runtime/network'):
            c=http.client.HTTPConnection('127.0.0.1',app.server_port)
            c.request('GET',path)
            r=c.getresponse()
            assert r.status==200
            body=r.read()
            if path=='/project.json':assert len(json.loads(body))==1 and not json.loads(body)[0]['items']
            if path=='/types.json':assert json.loads(body)['roots']==[]
            if path=='/studio/health':assert json.loads(body)['version']==server.STUDIO_VERSION
            c.close()
    finally:app.shutdown()
"""],cwd=folder,check=True)
print(package.name,package.stat().st_size,len(files),'files, portable smoke test passed')
