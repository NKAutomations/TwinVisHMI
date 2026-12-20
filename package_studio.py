import argparse
from pathlib import Path
import zipfile,tempfile,subprocess
root=Path(__file__).resolve().parent
parser=argparse.ArgumentParser(description='Paket für eine leere TwinVis-Studio-Installation bauen')
parser.add_argument('--output',type=Path,default=root/'TwinVis-Studio-Windows-x64.zip')
package=parser.parse_args().output
launcher=root/'TwinVis Studio.exe'
if not launcher.is_file():raise SystemExit('Zuerst Build-Launcher.ps1 ausführen.')
included=['*.py','*.md','*.cmd','*.ps1','*.cs','*.cjs','web/*.css','web/*.html','web/*.js',launcher.name,
          '.runtime/*.dll','.runtime/*.pyd','.runtime/*.exe','.runtime/*.txt','.runtime/*.zip','.runtime/*._pth']
files={f for pattern in included for f in root.glob(pattern) if f.is_file()}
with zipfile.ZipFile(package,'w',zipfile.ZIP_DEFLATED) as z:
    for f in sorted(files):z.write(f,f.relative_to(root))
with zipfile.ZipFile(package) as z,tempfile.TemporaryDirectory() as folder:
    assert z.testzip() is None
    assert not any(n.startswith('data/') for n in z.namelist())
    z.extractall(folder)
    subprocess.run([str(Path(folder)/'.runtime/python.exe'),'-X','utf8','-c',"""
import launch,viewer,server,json,threading,http.client
with server.ThreadingHTTPServer(('127.0.0.1',0),server.Studio) as app:
    threading.Thread(target=app.serve_forever,daemon=True).start()
    try:
        for path in ('/','/studio.js','/style.css','/project.json','/types.json'):
            c=http.client.HTTPConnection('127.0.0.1',app.server_port)
            c.request('GET',path)
            r=c.getresponse()
            assert r.status==200
            body=r.read()
            if path=='/project.json':assert len(json.loads(body))==1 and not json.loads(body)[0]['items']
            if path=='/types.json':assert json.loads(body)['roots']==[]
            c.close()
    finally:app.shutdown()
"""],cwd=folder,check=True)
print(package.name,package.stat().st_size,len(files),'files, portable smoke test passed')
