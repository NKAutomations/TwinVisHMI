import tempfile
from pathlib import Path
import projects

with tempfile.TemporaryDirectory() as temp:
    data=Path(temp)
    source=projects.create(data,'Transfer')
    folder=projects.directory(data,source['id'])
    document=projects.document(folder)
    asset='media/'+'1'*32+'.png'
    (folder/'media').mkdir()
    (folder/asset).write_bytes(b'\x89PNG\r\n\x1a\n')
    document['pages'][0]['items'].append(dict(id='picture',kind='Image',image=asset))
    local=dict(id='local_fixture',name='Auswahl',type='INT',initial=1)
    document['settings']={'localVariables':[local]}
    document['pages'][0]['items'].append(dict(id='value',kind='Label',bind='Demo.Array[$local_fixture]'))
    projects.atomic(folder/'changes.json',document)
    projects.atomic(folder/'runtime-target.json',{'net':'local-only'})
    projects.publish(folder,0,'Startseite')
    bundle=projects.export_project(folder,'Transfer')
    assert bundle['release']['settings']['localVariables']==[local]
    assert bundle['release']['pages'][0]['items'][1]['bind']=='Demo.Array[$local_fixture]'
    target=projects.import_project(data,bundle)
    imported=projects.directory(data,target['id'])
    assert target['id']!=source['id']
    assert projects.document(imported)==document
    assert (imported/asset).read_bytes()==(folder/asset).read_bytes()
    assert (imported/'published.json').read_bytes()==(folder/'published.json').read_bytes()
    assert not (imported/'runtime-target.json').exists()
    bundle['images']['../escape.png']=''
    try:
        projects.import_project(data,bundle)
    except ValueError:
        pass
    else:
        raise AssertionError('Invalid image path accepted')
    assert len(projects.list_projects(data))==3
print('PASS project export/import, publication, media, private settings and invalid path')
