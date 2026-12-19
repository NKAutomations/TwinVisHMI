"""Integration test against a fresh memory-only target registered on a dynamic port."""
import server,threading,os,subprocess,struct,ads,tempfile,shutil
from pathlib import Path
import json
from unittest.mock import patch
with tempfile.TemporaryDirectory() as tmp:
    folder=Path(tmp)
    shutil.copy('data/types.json',folder)
    shutil.copy('C:/TwinCAT/AdsApi/.NET/v4.0.30319/TwinCAT.Ads.dll',folder)
    exe=folder/'TestTarget.exe'
    subprocess.run(['C:/Windows/Microsoft.NET/Framework64/v4.0.30319/csc.exe','/nologo','/out:'+str(exe),'/reference:'+str(folder/'TwinCAT.Ads.dll'),'TestTarget.cs'],check=True)
    with subprocess.Popen([exe],stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True) as proc,patch.object(ads,'DATA',folder):
        gw=ads.Gateway(enable_writes=True)
        try:
            net,port=proc.stdout.readline().strip().split(':')
            port=int(port)
            assert port>30000 and proc.poll() is None
            addr=ads.address(net,851)[:6]+struct.pack('<H',port)
            with patch.object(ads,'address',return_value=addr):
                info=gw.call('connect',{'net':net,'port':port})
            assert info['roots']==[['Fixture.Sample','INT',[]]]
            req={'session':info['session'],'paths':['Fixture.Sample'],'path':'Fixture.Sample','value':42}
            assert gw.call('read',req)['values']['Fixture.Sample']==17
            try:gw.call('write',req)
            except PermissionError:pass
            else:raise AssertionError('missing write protection')
            gw.rules={'Fixture.Sample':{'type':'INT','min':0,'max':50}}
            try:gw.call('write',dict(req,value=51))
            except ValueError:pass
            else:raise AssertionError('missing range check')
            gw.call('write',req)
            assert gw.call('read',req)['values']['Fixture.Sample']==42
            if os.environ.get('TWINVIS_BROWSER_TEST'):
                for src in Path('data').glob('asset*.png'):shutil.copy(src,folder)
                shutil.copy('data/project.json',folder)
                (folder/'ads-permissions.json').write_text(json.dumps({'target':'127.0.0.1.1.1:851','symbols':gw.rules}))
                import projects
                test_project=projects.create(folder,'ADS Testprojekt')
                test_folder=projects.directory(folder,test_project['id'])
                projects.atomic(test_folder/'operation-target.json',{'target':'127.0.0.1.1.1:851'})
                (test_folder/'Bindungen.csv').write_text('Kontext;Element;Feld;Ausdruck;Befund;Typ\nStartseite;value;bind;Fixture.Sample;TMC;INT\n',encoding='utf-8')
                custom=json.loads((test_folder/'project.json').read_bytes())
                custom[0]['items']=[dict(id='value',kind='Button',x=50,y=50,w=200,h=60,size=18,
                                          text='',bind='Fixture.Sample',args={},targets=[],actions=[['InputType','InputWithLimits'],['InputBoxMin','0'],['InputBoxMax','50']],
                                          event='Wert setzen',setValue='44')]
                projects.atomic(test_folder/'project.json',custom)
                with patch.object(ads,'gateway',ads.Gateway(enable_writes=True)),patch.object(server,'data',folder),patch.object(ads,'address',return_value=addr),server.ThreadingHTTPServer(('127.0.0.1',0),server.Studio) as http:
                    threading.Thread(target=http.serve_forever,daemon=True).start()
                    try:
                        url='http://127.0.0.1:'+str(http.server_port)
                        subprocess.run(['node','test_designer.cjs',url],check=True)
                        subprocess.run(['node','test_write_project.cjs',url,test_project['id']],check=True)
                    finally:
                        http.shutdown()
                        ads.gateway.close()
                assert gw.call('read',req)['values']['Fixture.Sample']==44
                gw.call('write',req)
            import viewer,http.client,ssl,json
            feed=dict(driver=gw,session=req['session'],allow={'Fixture.Sample'})
            with viewer.create('127.0.0.1',0,'test',feed) as tablet:
                threading.Thread(target=tablet.serve_forever,daemon=True).start()
                try:
                    client=http.client.HTTPSConnection('127.0.0.1',tablet.server_port,context=ssl.create_default_context(cafile=str(viewer.data/'127.0.0.1.crt')))
                    headers={'Origin':'https://'+tablet.origin,'Authorization':tablet.authorization.decode()}
                    client.request('POST','/ads/read',json.dumps({'paths':['Fixture.Sample','Fixture.Secret']}),headers)
                    assert json.load(client.getresponse())['values']=={'Fixture.Sample':42}
                    client.request('POST','/ads/write','{}',headers)
                    assert client.getresponse().status==405
                    client.close()
                    print('PASS HTTPS read allowlist, tablet write blocked')
                finally:tablet.shutdown()
            proc.stdin.write('reload\n')
            proc.stdin.flush()
            assert proc.stdout.readline().strip()=='OK'
            try:gw.call('read',req)
            except ads.AdsError:assert gw.io is None
            else:raise AssertionError('stale version')
            print('PASS native ADS localhost fixture',port,'read 17, write 42, readback, range, deny, version')
        finally:
            gw.close()
            proc.stdin.close()
            proc.wait(timeout=5)
