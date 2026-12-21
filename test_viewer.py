import os,subprocess,viewer,ssl,http.client,threading
with viewer.create('127.0.0.1',0,'test') as server:
    threading.Thread(target=server.serve_forever,daemon=True).start()
    try:
        for path,method,auth,code in [('/run','GET',False,401),('/project.json','GET',True,200),('/changes.json','POST',True,405),('/types.json','GET',True,200)]:
            c=http.client.HTTPSConnection('127.0.0.1',server.server_port,context=ssl.create_default_context(cafile=str(viewer.data/'127.0.0.1.crt')))
            c.request(method,path,headers={'Authorization':server.authorization.decode()} if auth else {})
            r=c.getresponse()
            assert r.status==code
            body=r.read()
            policy=r.getheader('Content-Security-Policy')
            if code==200:
                assert "frame-ancestors 'none'" not in policy
                assert "object-src 'none'" in policy
            assert b'STSnippet' not in body
            if path=='/types.json':assert b'roots' not in body and b'constants' in body
            c.close()
        if os.environ.get('TWINVIS_BROWSER_TEST'):subprocess.run(['node','test_tablet.cjs','https://127.0.0.1:'+str(server.server_port)],check=True)
    finally:server.shutdown()
