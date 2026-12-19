"""Launch a published HMI in an isolated Microsoft Edge full-screen window."""
import os
from pathlib import Path
import subprocess
from urllib.parse import urlencode

def launch(port,project,profile):
    paths=[Path(root)/'Microsoft/Edge/Application/msedge.exe'
           for root in (os.environ.get('ProgramFiles(x86)'),os.environ.get('ProgramFiles'),os.environ.get('LOCALAPPDATA')) if root]
    edge=next((path for path in paths if path.is_file()),None)
    if edge is None:raise FileNotFoundError('Microsoft Edge wurde nicht gefunden')
    profile.mkdir(parents=True,exist_ok=True)
    url=f'http://127.0.0.1:{port}/runtime?'+urlencode({'project':project})
    subprocess.Popen([str(edge),'--kiosk',url,'--edge-kiosk-type=fullscreen',
                      '--no-first-run','--user-data-dir='+str(profile)],
                     stdin=subprocess.DEVNULL,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
