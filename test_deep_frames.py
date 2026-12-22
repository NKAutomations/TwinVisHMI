from pathlib import Path
from tempfile import TemporaryDirectory
import json
import projects
from operation import project_rules, expand_local_indices
from read_scope import PublishedReads

def frame(target, **args):
    return dict(id=target,kind='Frame',targets=[target],args=args)

def panel(name,port,kind,element):
    return dict(name=name,interface=[dict(name=port,type=kind,direction='IN_OUT')],
                items=[element],w=320,h=240)

with TemporaryDirectory() as tmp:
    data=Path(tmp)
    folder=projects.directory(data,projects.create(data,'Demo')['id'])
    roots=[['Demo.Devices','Device',[[1,3]]]]
    types={'Device':[['Keys','Key',[[0,2]]]],'Key':[['Led','BOOL',[]]]}
    projects.atomic(folder/'types.json',dict(roots=roots,types=types))
    local=[dict(id='local_'+name,name=name,type='INT',initial=1) for name in ['device','key']]
    pages=projects.document(folder)['pages']
    pages[0]['items']=[frame('Panel',Unit='Demo.Devices[$local_device]')]
    pages.extend([panel('Panel','Unit','Device',frame('Row',RowDevice='Unit')),
                  panel('Row','RowDevice','Device',frame('Detail',Button='RowDevice.Keys[$local_key]')),
                  panel('Detail','Button','Key',dict(id='toggle',kind='Button',bind='Button.Led',
                      beforeActions='Umschalten',hmiActions=[dict(kind='Seite öffnen',destination='Startseite')]))])
    projects.atomic(folder/'project.json',pages)
    for page in pages:page.pop('interface',None)
    projects.atomic(folder/'changes.json',dict(revision=1,pages=pages,settings=dict(localVariables=local)))
    projects.publish(folder,1,'Startseite')
    bundle=projects.export_project(folder,'Kopie')
    copy=projects.directory(data,projects.import_project(data,bundle)['id'])
    release=json.loads((copy/'published.json').read_bytes())
    assert release['pages']==projects.document(copy)['pages']
    scope=PublishedReads(release['pages'],{},roots=roots,types=types,local_variables=local)
    rules=project_rules(copy,True)
    expected={f'demo.devices[{i}].keys[{j}].led' for i in range(1,4) for j in range(2)}
    assert set(rules)==expected,rules
    assert all(key in scope for key in expected)
    for bad in ['demo.devices[0].keys[0].led','demo.devices[1].keys[2].led']:
        assert bad not in scope
    release['pages'][1]['interface'][0]['direction']='INPUT'
    assert not project_rules(copy,snapshot=release)
    assert not expand_local_indices('x[$i,$j]',[['x','BOOL',[[0,50],[0,50]]]],{'i','j'})
    assert expand_local_indices('x[$i,$i]',[['x','BOOL',[[-1,2],[-1,2]]]],{'i'})==('x[-1,-1]','x[0,0]')
    assert expand_local_indices('x[$i,$i]',[['x','BOOL',[[0,3],[2,2]]]],{'i'})==('x[2,2]',)
    assert expand_local_indices('x.y[$i]',[['x','Root',[]],['x.y','INT',[[1,1]]]],{'i'})==('x.y[1]',)
    print('PASS four levels, nested local indices, transfer, input guard, bounds')

    selector=dict(kind='Button',bind='Button.Led',modeField='Selector',event='Modusschalter')
    release['pages'][1]['interface'][0]['direction']='IN_OUT'
    release['pages'][-1]['items']=[selector]
    rules=project_rules(copy,snapshot=release)
    assert set(rules)==expected
    assert all(rule['modeField']=='Selector' and rule['mode']=='function' for rule in rules.values())
    types['Key'].append(['Selector','INT',[]])
    scope=PublishedReads(release['pages'],{},roots=roots,types=types,local_variables=local)
    assert 'demo.devices[2].keys[1].selector' in scope
    assert 'demo.devices[2].keys[2].selector' not in scope
    selector['modeField']='Outside.Bad'
    assert not project_rules(copy,snapshot=release)
    print('PASS scoped selector through nested frame arguments')

    release['pages'][-2]['items']=[dict(id='keys',kind='Table',bind='RowDevice.Keys',
        columns='Led',start=1,count=2,columnPresentation={'Led':{'control':'Umschalter'}})]
    scope=PublishedReads(release['pages'],{},roots=roots,types=types,local_variables=local)
    rules=project_rules(copy,snapshot=release)
    for device in range(0,5):
        for row in (-1,0,1,2):
            key=f'demo.devices[{device}].keys[{row}].led'
            expected=1<=device<=3 and row==1
            assert (key in scope)==expected,key
            assert (key in rules)==expected,key
    assert 'demo.devices[2].keys[1].selector' not in scope
    print('PASS nested table bounds across selected devices')

    def aliased_scope(symbols,aliases):
        return PublishedReads(release['pages'],{},roots=symbols,types=types,local_variables=local,aliases=aliases)
    globals_only=[['.Devices','Device',[[1,3]]]]
    aliases={'Demo.Devices':'Devices'}
    scope=aliased_scope(globals_only,aliases)
    for device in range(5):
        for row in range(3):
            suffix=f'Devices[{device}].Keys[{row}].Led'
            assert ('Demo.'+suffix in scope)==(1<=device<=3 and row==1)
            assert suffix not in scope
    path='Demo.Devices[2].Keys[1].Led'
    assert path not in aliased_scope(globals_only,{'Other.Devices':'Devices'})
    assert path not in aliased_scope(globals_only,{'Demo.Devices':'Missing'})
    assert path not in aliased_scope(globals_only+[['Demo.Devices','Device',[[1,1]]]],aliases)
    print('PASS qualified global table aliases respect both bounds and exact symbol precedence')
