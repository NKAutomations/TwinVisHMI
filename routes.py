"""Local TwinCAT router configuration via the installed Beckhoff cmdlet."""
from pathlib import Path
import os
import re
import subprocess
import xml.etree.ElementTree as ET
import ads

MODULE=Path('C:/TwinCAT/AdsApi/Powershell/TcXaeMgmt/TcXaeMgmt.dll')
MANAGER=Path('C:/TwinCAT/3.1/System/TcAmsRemoteMgr.exe')
STATIC=Path('C:/TwinCAT/3.1/Target/StaticRoutes.xml')
ADD_SCRIPT=r"""
$ErrorActionPreference = 'Stop'
Import-Module -Name $env:TWINVIS_ROUTE_MODULE
if (-not (Get-Command Add-AdsRoute).Parameters.ContainsKey('IPOrHostName')) {
    exit 42
}
Add-AdsRoute -Name $env:TWINVIS_ROUTE_NAME -NetId $env:TWINVIS_ROUTE_NET -IPOrHostName $env:TWINVIS_ROUTE_HOST
"""

def installed():
    if not STATIC.is_file():return []
    raw=STATIC.read_bytes()
    if re.search(rb'<!DOCTYPE|<!ENTITY',raw.replace(b'\0',b''),re.I):
        raise ValueError('Routerdatei enthält eine XML-Deklaration mit externen Referenzen')
    return [dict(name=r.findtext('Name',''),host=r.findtext('Address',''),net=r.findtext('NetId',''))
            for r in ET.fromstring(raw).iter('Route') if r.findtext('NetId')]

def add(name,net,host):
    ads.address(net,851)
    if not isinstance(name,str) or not name.strip() or len(name)>80 or any(ord(c)<32 for c in name):
        raise ValueError('Routennamen prüfen')
    if not isinstance(host,str) or not re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9.-]{0,252}',host):
        raise ValueError('IPv4-Adresse oder DNS-Namen prüfen')
    if not MODULE.is_file():raise ValueError('TwinCAT-Modul TcXaeMgmt fehlt')
    existing=installed()
    if any(r['net']==net or r['name'].casefold()==name.casefold() for r in existing):
        raise ValueError('Route mit dieser AMS-Net-ID oder diesem Namen existiert')
    env=dict(os.environ,TWINVIS_ROUTE_MODULE=str(MODULE),TWINVIS_ROUTE_NAME=name,TWINVIS_ROUTE_NET=net,TWINVIS_ROUTE_HOST=host)
    try:
        result=subprocess.run(['powershell.exe','-NoProfile','-NonInteractive','-Command',ADD_SCRIPT],
                              env=env,capture_output=True,timeout=20)
    except subprocess.TimeoutExpired as e:
        raise ValueError('Zeitüberschreitung. Routerliste vor erneutem Versuch aktualisieren.') from e
    if result.returncode==42:
        raise ValueError('Diese TwinCAT-Version legt Routen über den AMS Route Manager an. Dort die Route erstellen, anschließend die Liste aktualisieren.')
    if result.returncode:
        detail=result.stderr.decode('cp1252',errors='replace').strip()
        raise ValueError('TwinCAT konnte die Route nicht anlegen. '+detail[:500])
    return dict(name=name,net=net,host=host)


def open_manager():
    if not MANAGER.is_file():raise ValueError('TwinCAT AMS Route Manager fehlt')
    os.startfile(str(MANAGER))
