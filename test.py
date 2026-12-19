import server,threading,subprocess
with server.ThreadingHTTPServer(('127.0.0.1',0),server.Studio) as http:
    threading.Thread(target=http.serve_forever,daemon=True).start()
    try: subprocess.run(['node','test.cjs','http://127.0.0.1:'+str(http.server_port)],check=True)
    finally: http.shutdown()
