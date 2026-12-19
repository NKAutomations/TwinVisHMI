from pathlib import Path
import zipfile,tempfile,subprocess
root=Path(__file__).resolve().parent
package=root/'TwinVis-Studio-Windows-x64.zip'
included=['*.py','*.md','*.cmd','*.ps1','*.cs','*.cjs','web/*.css','web/*.html','web/*.js',
          '.runtime/*.dll','.runtime/*.pyd','.runtime/*.exe','.runtime/*.txt','.runtime/*.zip','.runtime/*._pth',
          'data/asset*.png','data/project.json','data/types.json','data/Analyse.md','data/Bindungen.csv','data/ADS-Pruefung.csv','data/operation-target.json']
files={f for pattern in included for f in root.glob(pattern) if f.is_file()}
with zipfile.ZipFile(package,'w',zipfile.ZIP_DEFLATED) as z:
    for f in sorted(files):z.write(f,f.relative_to(root))
with zipfile.ZipFile(package) as z,tempfile.TemporaryDirectory() as folder:
    assert z.testzip() is None
    assert not any(n.endswith(('.key','.crt','.log','.jsonl','permissions.json','changes.json','tablet.json')) for n in z.namelist())
    z.extractall(folder)
    subprocess.run([str(Path(folder)/'.runtime/python.exe'),'-X','utf8','-c',"""
import launch,viewer,server,json,threading,http.client
with server.ThreadingHTTPServer(('127.0.0.1',0),server.Studio) as app:
    threading.Thread(target=app.serve_forever,daemon=True).start()
    try:
        for path in ('/','/studio.js','/style.css','/project.json','/types.json','/asset0.png'):
            c=http.client.HTTPConnection('127.0.0.1',app.server_port)
            c.request('GET',path)
            r=c.getresponse()
            assert r.status==200
            body=r.read()
            if path=='/project.json':assert len(json.loads(body))==115
            if path=='/types.json':assert len(json.loads(body)['roots'])==1236
            c.close()
    finally:app.shutdown()
"""],cwd=folder,check=True)
print(package.name,package.stat().st_size,len(files),'files, portable smoke test passed')
