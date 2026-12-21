"""TwinCAT discovery and route creation without modifying a real router."""
import json
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest
from unittest.mock import patch

import ads
import routes
from twincat_paths import Installation


class RouteTests(unittest.TestCase):
    def test_find_modern_and_configured_paths(self):
        with tempfile.TemporaryDirectory() as temp:
            program=Path(temp)/'Program Files (x86)'
            base=program/'Beckhoff/TwinCAT'
            system=base/'3.1/System'
            target=Path(temp)/'Active Target'
            system.mkdir(parents=True)
            target.mkdir()
            manager=system/'TcAmsRemoteMgr.exe'
            manager.touch()
            dll=base/'Common64/TcAdsDll.dll'
            dll.parent.mkdir()
            dll.touch()
            (target/'StaticRoutes.xml').write_text(
                '<TcConfig xmlns="urn:fixture"><RemoteConnections><Route><Name>Test</Name>'
                '<Address>192.0.2.5</Address><NetId>1.2.3.4.1.1</NetId>'
                '</Route></RemoteConnections></TcConfig>',encoding='utf-8')
            with patch.dict(os.environ,{'ProgramFiles(x86)':str(program)},clear=True), \
                    patch('twincat_paths.registry_paths',return_value={'TargetDir':[str(target)]}), \
                    patch('routes.os.startfile') as start,patch('ads.c.WinDLL') as loader:
                loader.return_value.AdsPortOpenEx.return_value=4
                loader.return_value.AdsSyncSetTimeoutEx.return_value=0
                routes.open_manager()
                start.assert_called_once_with(str(manager))
                native=ads.Native('1.2.3.4.1.1',851)
                loader.assert_called_once_with(str(dll))
                native.close()
                expected=dict(name='Test',net='1.2.3.4.1.1',host='192.0.2.5')
                self.assertEqual(routes.installed(),[expected])
                self.assertEqual(routes.add('Test','001.2.3.4.1.1','192.0.2.5'),dict(expected,existing=True))
                with self.assertRaisesRegex(ValueError,'existiert'):
                    routes.add('Test','1.2.3.4.1.1','192.0.2.6')

    def test_legacy_installation_remains_discoverable(self):
        with tempfile.TemporaryDirectory() as temp:
            base=Path(temp)/'TwinCAT'
            root=base/'3.1'
            module=base/'AdsApi/Powershell/TcXaeMgmt/TcXaeMgmt.dll'
            module.parent.mkdir(parents=True)
            module.touch()
            with patch.dict(os.environ,{'TC_INSTALLPATH':str(root)},clear=True), \
                    patch('twincat_paths.registry_paths',return_value={}):
                install=Installation()
                self.assertIn(root/'System/TcAmsRemoteMgr.exe',list(install.managers()))
                self.assertIn(root/'Target/StaticRoutes.xml',list(install.route_files()))
                self.assertIn(base/'AdsApi/TcAdsDll/x64/TcAdsDll.dll',list(install.ads_dlls()))
                self.assertIn(module,list(install.route_modules()))

    def test_manual_fallback_and_no_retry_after_write_error(self):
        with patch('routes.installed',return_value=[]), \
                patch('routes.shutil.which',side_effect=[r'C:\Windows\powershell.exe',r'C:\Tools\pwsh.exe']), \
                patch('routes.subprocess.run',side_effect=[subprocess.CompletedProcess([],42),subprocess.CompletedProcess([],41)]) as run, \
                patch('routes.open_manager') as manager:
            result=routes.add('Test','1.2.3.4.1.1','192.0.2.5')
            self.assertTrue(result['manual'])
            self.assertEqual(run.call_count,2)
            self.assertEqual(run.call_args.kwargs['env']['TWINVIS_ROUTE_HOST'],'192.0.2.5')
            manager.assert_called_once()
        with patch('routes.installed',return_value=[]), \
                patch('routes.shutil.which',return_value=r'C:\Windows\powershell.exe'), \
                patch('routes.subprocess.run',return_value=subprocess.CompletedProcess([],1,stderr=b'Access denied')) as run, \
                patch('routes.open_manager') as manager:
            with self.assertRaisesRegex(ValueError,'Access denied'):
                routes.add('Test','1.2.3.4.1.1','192.0.2.5')
            run.assert_called_once()
            manager.assert_not_called()

    @unittest.skipUnless(shutil.which('powershell.exe'),'Windows PowerShell required')
    def test_cmdlet_parameter_variants(self):
        with tempfile.TemporaryDirectory() as temp:
            result=Path(temp)/'called.json'
            for host_parameter in ('IPOrHostName','IPAddressOrHostName'):
                mock=r"""
                function Import-Module {
                  param($Name)
                  $mock = New-Module -ScriptBlock {
                    function Add-AdsRoute {
                      [CmdletBinding()]
                      param([Parameter(Mandatory)]$Name,[Parameter(Mandatory)]$NetId,
                            [Parameter(Mandatory)]$HOSTPARAM,$RemotePersistance)
                      @{Name=$Name;NetId=$NetId;Host=$HOSTPARAM;Remote=$RemotePersistance} |
                        ConvertTo-Json | Set-Content -LiteralPath $env:TWINVIS_ROUTE_TEST
                    }
                  }
                  Microsoft.PowerShell.Core\Import-Module $mock -Global
                }
                """.replace('HOSTPARAM',host_parameter)
                env=dict(os.environ,TWINVIS_ROUTE_MODULES='[]',TWINVIS_ROUTE_NAME='Fixture',TWINVIS_ROUTE_NET='1.2.3.4.1.1',
                         TWINVIS_ROUTE_HOST='192.0.2.5',TWINVIS_ROUTE_TEST=str(result))
                process=subprocess.run(['powershell.exe','-NoProfile','-NonInteractive','-Command',mock+routes.ADD_SCRIPT],
                                       env=env,capture_output=True,timeout=10)
                self.assertEqual(process.returncode,0,process.stderr)
                self.assertEqual(json.loads(result.read_text()),dict(Name='Fixture',NetId='1.2.3.4.1.1',Host='192.0.2.5',Remote='None'))


if __name__=='__main__':
    unittest.main()
