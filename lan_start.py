"""Run a saved LAN publication independently of Studio."""
import sys
import projects
import lan
from server import data


def run():
    choices=[p for p in projects.list_projects(data)
             if all((projects.directory(data,p['id'])/name).is_file()
                    for name in ('network.json','published.json'))]
    if not choices:raise ValueError('Zuerst im Studio veröffentlichen und LAN-Einstellungen speichern.')
    if len(sys.argv)>1:
        choices=[p for p in choices if p['id']==sys.argv[1]]
        if not choices:raise ValueError('Keine gespeicherte LAN-Veröffentlichung für dieses Projekt.')
    if len(choices)>1:
        for i,p in enumerate(choices,1):print(i,p['name'])
        index=int(input('Projekt wählen > '))-1
        if not 0<=index<len(choices):raise ValueError('Ungültige Projektnummer.')
    else:index=0
    project=choices[index]
    folder=projects.directory(data,project['id'])
    service=lan.NetworkServices()
    state=service.apply(data,folder,project['id'],dict(action='start',settings=lan.load(folder)))['active']
    try:
        print(project['name'],state['url'],flush=True)
        if state.get('password'):print('Benutzer',state['user'],'Kennwort',state['password'])
        input('Zum Beenden Eingabetaste drücken. ')
    finally:
        service.apply(data,folder,project['id'],dict(action='stop'))


if __name__=='__main__':
    try:run()
    except Exception as error:
        print('LAN-Start fehlgeschlagen.',error)
        if sys.stdin.isatty():input('Eingabetaste zum Schließen. ')
        sys.exit(1)
