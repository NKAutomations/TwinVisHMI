"""Discover the local TwinCAT Windows installation using Beckhoff's path settings."""
import os
from pathlib import Path
import winreg


def registry_paths():
    paths={}
    for view in (winreg.KEY_WOW64_32KEY,winreg.KEY_WOW64_64KEY):
        try:
            with winreg.OpenKey(winreg.HKEY_LOCAL_MACHINE,r'SOFTWARE\Beckhoff\TwinCAT3',0,winreg.KEY_READ|view) as key:
                for name in ('InstallDir','SystemDir','TargetDir','ConfigDir'):
                    try:
                        value,_=winreg.QueryValueEx(key,name)
                    except OSError:
                        continue
                    if isinstance(value,str) and value.strip():
                        paths.setdefault(name,[]).append(value)
        except OSError:
            continue
    return paths


def absolute_paths(values):
    seen=set()
    for value in values:
        if not value:
            continue
        path=Path(os.path.expandvars(str(value).strip().strip('"')))
        identifier=os.path.normcase(os.path.normpath(path))
        if path.is_absolute() and identifier not in seen:
            seen.add(identifier)
            yield path


class Installation:
    def __init__(self):
        settings=registry_paths()
        def configured(variable,key):
            return list(absolute_paths([os.environ.get(variable),*settings.get(key,[])]))

        program_dirs=absolute_paths([os.environ.get('ProgramFiles(x86)'),os.environ.get('ProgramW6432'),
                                     os.environ.get('ProgramFiles'),r'C:\Program Files (x86)'])
        self.roots=list(absolute_paths([*configured('TC_INSTALLPATH','InstallDir'),
                        *(path/'Beckhoff/TwinCAT/3.1' for path in program_dirs),r'C:\TwinCAT\3.1']))
        self.system=list(absolute_paths([*configured('TC_SYSTEMPATH','SystemDir'),
                                         *(root/'System' for root in self.roots)]))
        data=Path(os.environ.get('ProgramData') or r'C:\ProgramData')/'Beckhoff/TwinCAT/3.1'
        self.targets=list(absolute_paths([*configured('TC_TARGETPATH','TargetDir'),
                           *(root/'Target' for root in self.roots),
                           data/'Target',data/'Runtimes/UmRT_Default/3.1/Target',
                           *configured('TC_CONFIGPATH','ConfigDir')]))

    def managers(self):
        return (path/'TcAmsRemoteMgr.exe' for path in self.system)

    def route_files(self):
        return (path/'StaticRoutes.xml' for path in self.targets)

    def ads_dlls(self):
        for root in self.roots:
            yield root.parent/'Common64/TcAdsDll.dll'
            yield root/'Common64/TcAdsDll.dll'
            yield root.parent/'AdsApi/TcAdsDll/x64/TcAdsDll.dll'
            yield root/'AdsApi/TcAdsDll/x64/TcAdsDll.dll'
        yield Path(os.environ.get('SystemRoot') or r'C:\Windows')/'System32/TcAdsDll.dll'

    def route_modules(self):
        for root in self.roots:
            for base in (root.parent,root):
                module=base/'AdsApi/Powershell/TcXaeMgmt'
                for filename in ('TcXaeMgmt.psd1','TcXaeMgmt.dll'):
                    path=module/filename
                    if path.is_file():
                        yield path
