"""Local TwinCAT router configuration via the installed Beckhoff cmdlet."""
import json
import os
import re
import shutil
import subprocess
import xml.etree.ElementTree as ET
import ads
from twincat_paths import Installation, absolute_paths

ADD_SCRIPT=r"""
$ErrorActionPreference = 'Stop'
$moduleFound = $false
foreach ($module in @($env:TWINVIS_ROUTE_MODULES | ConvertFrom-Json) + @('TcXaeMgmt')) {
    try {
        Import-Module -Name $module -ErrorAction Stop
    } catch {
        continue
    }
    $moduleFound = $true
    $command = Get-Command Add-AdsRoute -ListImported -ErrorAction SilentlyContinue | Select-Object -First 1
    if (-not $command) { continue }
    foreach ($set in $command.ParameterSets) {
        $names = $set.Parameters.Name
        $hostParam = @('IPOrHostName','IPAddressOrHostName') | Where-Object { $_ -in $names } | Select-Object -First 1
        if (-not $hostParam -or 'NetId' -notin $names -or 'Name' -notin $names) { continue }
        $arguments = @{Name=$env:TWINVIS_ROUTE_NAME;NetId=$env:TWINVIS_ROUTE_NET}
        $arguments[$hostParam] = $env:TWINVIS_ROUTE_HOST
        foreach ($parameter in @('RemotePersistence','RemotePersistance')) {
            if ($parameter -in $names) { $arguments[$parameter] = 'None'; break }
        }
        $otherRequired = $set.Parameters | Where-Object { $_.IsMandatory -and -not $arguments.ContainsKey($_.Name) }
        if ($otherRequired) { continue }
        & $command @arguments | Out-Null
        exit 0
    }
}
if ($moduleFound) { exit 42 }
exit 41
"""

def installed():
    source=next((path for path in Installation().route_files() if path.is_file()),None)
    if source is None:return []
    raw=source.read_bytes()
    if re.search(rb'<!DOCTYPE|<!ENTITY',raw.replace(b'\0',b''),re.I):
        raise ValueError('Routerdatei enthält eine XML-Deklaration mit externen Referenzen')
    try:
        tree=ET.fromstring(raw)
    except ET.ParseError as error:
        raise ValueError('TwinCAT-Routenliste konnte nicht gelesen werden. Prüfe StaticRoutes.xml im Routenmanager.') from error
    for node in tree.iter():
        node.tag=node.tag.rsplit('}',1)[-1]
    return [dict(name=r.findtext('Name','').strip(),host=r.findtext('Address','').strip(),net=r.findtext('NetId','').strip())
            for r in tree.iter('Route') if r.findtext('NetId','').strip()]

def add(name,net,host):
    try:
        net='.'.join(str(part) for part in ads.address(net,851)[:6])
    except ValueError as error:
        raise ValueError('AMS-Net-ID mit sechs Zahlen von 0 bis 255 erwartet.') from error
    if not isinstance(name,str) or not name.strip() or len(name)>80 or any(ord(c)<32 for c in name):
        raise ValueError('Routennamen prüfen')
    if not isinstance(host,str) or not re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9.-]{0,252}',host):
        raise ValueError('IPv4-Adresse oder DNS-Namen prüfen')
    name=name.strip()
    existing=installed()
    for route in existing:
        if route['net']==net and route['host'].casefold()==host.casefold():
            return dict(route,existing=True)
    if any(r['net']==net or r['name'].casefold()==name.casefold() for r in existing):
        raise ValueError('Route mit dieser AMS-Net-ID oder diesem Namen existiert')
    modules=list(absolute_paths(Installation().route_modules()))
    env=dict(os.environ,TWINVIS_ROUTE_MODULES=json.dumps([str(path) for path in modules]),
             TWINVIS_ROUTE_NAME=name,TWINVIS_ROUTE_NET=net,TWINVIS_ROUTE_HOST=host)
    route=dict(name=name,net=net,host=host)
    for shell in absolute_paths(shutil.which(exe) for exe in ('powershell.exe','pwsh.exe')):
        try:
            result=subprocess.run([str(shell),'-NoProfile','-NonInteractive','-Command',ADD_SCRIPT],
                                  env=env,capture_output=True,timeout=20,creationflags=subprocess.CREATE_NO_WINDOW)
        except subprocess.TimeoutExpired as error:
            raise ValueError('Zeitüberschreitung. Routerliste vor erneutem Versuch aktualisieren.') from error
        if result.returncode==0:
            found=next((item for item in installed() if item['net']==net),None)
            return found if found else dict(route,pending=True)
        if result.returncode in (41,42):
            continue
        detail=result.stderr.decode('utf-8' if shell.name.lower()=='pwsh.exe' else 'cp1252',errors='replace').strip()
        raise ValueError('TwinCAT konnte die Route nicht anlegen. '+detail[:450]+
                         ' Prüfe die Rechte oder lege die Route im TwinCAT-Routenmanager an.')
    open_manager()
    return dict(route,manual=True)


def open_manager():
    manager=next((path for path in Installation().managers() if path.is_file()),None)
    if manager is None:
        raise ValueError('TwinCAT AMS Route Manager nicht gefunden. Prüfe die Installation oder öffne in TwinCAT „Router → Edit Routes“.')
    os.startfile(str(manager))
