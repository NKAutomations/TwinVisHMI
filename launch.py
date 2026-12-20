"""Open the editor or published HMI on the local Studio server."""
import argparse
from contextlib import closing
import http.client
import sys
import webbrowser
from urllib.parse import urlencode

import ads
import projects
from server import Studio,ThreadingHTTPServer,data

HOST,PORT='127.0.0.1',8765

def existing_studio():
    with closing(http.client.HTTPConnection(HOST,PORT,timeout=3)) as connection:
        try:
            connection.request('GET','/')
            response=connection.getresponse()
        except ConnectionRefusedError:
            return False
        if response.status!=200 or b'TwinVis Studio' not in response.read(1200):
            raise RuntimeError(f'Port {PORT} ist bereits belegt.')
        return True

def open_studio(webvisu=False,project=projects.HOME):
    folder=projects.directory(data,project)
    if webvisu and not (folder/'published.json').is_file():
        raise ValueError('Diese HMI bitte einmal im Editor unter Runtime veröffentlichen.')
    query='?'+urlencode({'project':project}) if project!=projects.HOME else ''
    path='/runtime' if webvisu else '/'
    url=f'http://{HOST}:{PORT}'+path+query
    if existing_studio():
        webbrowser.open(url)
        return
    ads.configure_writes()
    try:
        http=ThreadingHTTPServer((HOST,PORT),Studio)
    except OSError:
        if not existing_studio():raise
        webbrowser.open(url)
        return
    with http:
        print('TwinVis Studio',url,'  Beenden mit Strg+C')
        webbrowser.open(url)
        try:http.serve_forever()
        except KeyboardInterrupt:pass

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--webvisu',action='store_true',help='Veröffentlichte HMI im Browser öffnen')
    parser.add_argument('--project',default=projects.HOME,help='Projekt-ID aus der Editor-URL')
    parser.add_argument('--desktop',action='store_true',help=argparse.SUPPRESS)
    args=parser.parse_args()
    try:open_studio(args.webvisu,args.project)
    except (OSError,ValueError,RuntimeError) as error:
        if not args.desktop:raise
        from ctypes import windll
        windll.user32.MessageBoxW(None,str(error),'TwinVis Studio',0x10)
        return 1
    return 0

if __name__=='__main__':
    sys.exit(main())
