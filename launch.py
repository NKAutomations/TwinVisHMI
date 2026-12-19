"""Open this installation, or reuse the local Studio server if it is already running."""
import http.client
import webbrowser
import sys
import ads
from server import Studio,ThreadingHTTPServer,data

if __name__=='__main__':
    if '--write' in sys.argv or (data/'operation-target.json').exists():ads.configure_writes()
    url='http://127.0.0.1:8765/'
    try:
        http=ThreadingHTTPServer(('127.0.0.1',8765),Studio)
    except OSError:
        conn=http.client.HTTPConnection('127.0.0.1',8765,timeout=3)
        conn.request('GET','/')
        if b'TwinVis Studio' not in conn.getresponse().read(1200):
            raise RuntimeError('Port 8765 ist bereits belegt.')
        conn.close()
        webbrowser.open(url)
    else:
        with http:
            print('TwinVis Studio',url,'  Beenden mit Strg+C')
            webbrowser.open(url)
            try:http.serve_forever()
            except KeyboardInterrupt:pass
