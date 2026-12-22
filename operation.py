"""Derive ADS write rules from HMI actions."""
import csv
import json
import re
from collections import defaultdict

from ads import FORMATS
from projects import document

INPUT_KINDS={'Slider','SpinControl','ComboBoxInteger','Potentiometer360'}
SWITCH_KINDS={'Button','Checkbox','RotarySwitch'}
BLIND_COMMANDS=('commandUp','commandDown','commandStop')
THERMOSTAT_MIN=5
THERMOSTAT_MAX=35
POSITION=re.compile(r'\[[^\[\]]+\]')
SYMBOL=re.compile(r'[a-z_]\w*(?:\[(?:-?\d+(?:,-?\d+)*)?\])*(?:\.[a-z_]\w*(?:\[(?:-?\d+(?:,-?\d+)*)?\])*)*')

def pattern(path):
    return POSITION.sub('[]',path).lower().lstrip('.')

def expand_local_indices(path, roots, variables, types=None, constants=None):
    """Enumerate local array choices only within declared dimensions."""
    if '$' not in path:return (path,)
    types=types or {}
    matches=[root for root in roots if path.startswith((root[0].lower().lstrip('.')+'[',root[0].lower().lstrip('.')+'.'))]
    for name,kind,dims in sorted(matches,key=lambda root:len(root[0]),reverse=True):
        prefix=name.lower().lstrip('.')
        rest=path[len(prefix):]
        choices=[(prefix,{})]
        while rest:
            field=re.match(r'\.([a-z_]\w*)',rest)
            if field:
                if dims:return ()
                members=types.get(kind,[])
                if not isinstance(members,list):return ()
                entry=next((v for v in members if v[0].lower()==field[1]),None)
                if not entry:
                    # Legacy catalogues may contain only the root.
                    if not members and re.fullmatch(r'(?:\.\w+|\[-?\d+\])+',rest):
                        return tuple(key+rest for key,_ in choices)
                    return ()
                _,kind,dims=entry[:3]
                choices=[(key+field[0],env) for key,env in choices]
                rest=rest[field.end():]
                continue
            group=re.match(r'\[([^\]]+)\]',rest)
            if not group:return ()
            for j,token in enumerate(group[1].split(',')):
                if not dims:return ()
                (lo,count),*dims=dims
                if type(lo)!=int or type(count)!=int or count<1:return ()
                token=token.strip()
                if constants and token in constants and type(constants[token]) is int:token=str(constants[token])
                local=token.startswith('$') and token[1:] in variables
                if not local and not re.fullmatch(r'-?\d+',token):return ()
                expanded=[]
                for key,env in choices:
                    indices=range(lo,lo+count) if local and token not in env else (env[token] if local else int(token),)
                    for index in indices:
                        if not lo<=index<lo+count:continue
                        if len(expanded)>=2000:return ()
                        expanded.append((key+('[' if j==0 else ',')+str(index),{**env,token:index} if local else env))
                choices=expanded
            choices=[(key+']',env) for key,env in choices]
            rest=rest[group.end():]
        return tuple(key for key,_ in choices)
    return ()


def project_rules(folder, published=False, *, snapshot=None):
    """Collect actions reachable on pages and through their frame bindings."""
    doc=snapshot if snapshot is not None else (json.loads((folder/'published.json').read_bytes()) if published else document(folder))
    pages={page['name']:page for page in doc['pages']}
    catalog=json.loads((folder/'types.json').read_bytes())
    constants={key.lower():value for key,value in catalog.get('constants',{}).items()}
    text_lists={entry['id']:entry['entries'] for entry in doc.get('settings',{}).get('textLists',[])}
    local_indices={entry['id'].lower() for entry in doc.get('settings',{}).get('localVariables',[])
                   if entry.get('type') in ('INT','DINT')}
    candidates=defaultdict(list)
    visited=set()

    def resolve(expression,scope):
        return re.sub(r'(?<![.\w])\w+',lambda m:scope.get(m[0].lower(),m[0]),str(expression or '').strip())

    def root(expression):
        match=re.match(r'[a-z_]\w*',str(expression or '').strip(),re.I)
        return match[0].lower() if match else None

    def add(expression,scope,inputs,rule):
        if root(expression) in inputs:return
        def bracket(match):
            parts=[str(constants.get(v.strip().lower(),v.strip())) for v in match[0][1:-1].split(',')]
            if any('!' in part or part.startswith('$') for part in parts):return '[!]'
            return '['+','.join(parts)+']' if all(re.fullmatch(r'-?\d+',v) for v in parts) else '[]'
        resolved=resolve(expression,scope).lower().lstrip('.')
        for concrete in expand_local_indices(resolved,catalog.get('roots',[]),local_indices,catalog.get('types'),constants):
            path=POSITION.sub(bracket,concrete)
            if SYMBOL.fullmatch(path):candidates[path].append(rule)

    def visit(page,scope,inputs,stack):
        if page['name'] in stack or len(stack)>=10:return
        key=(page['name'],tuple(sorted(scope.items())),frozenset(inputs))
        if key in visited:return
        visited.add(key)
        stack=(*stack,page['name'])
        for item in page['items']:
            kind=item['kind']
            if item.get('disabledWhen','').lower()=='true':continue
            if kind in ('Frame','TabControl','Drawer'):
                frames=item.get('tabs') or [dict(target=target,args=item.get('args',{})) for target in item.get('targets',[])[:1]]
                for frame in frames:
                    child=pages.get(frame.get('target'))
                    if child:
                        bindings={name.lower():expr for name,expr in (frame.get('args') or {}).items()}
                        bound={name:resolve(expr,scope) for name,expr in bindings.items()}
                        child_inputs={name for name,expr in bindings.items() if root(expr) in inputs}
                        for param in child.get('interface') or []:
                            name=param['name'].lower()
                            if not bound.get(name):bound[name]='!'
                            if param['direction']=='INPUT':child_inputs.add(name)
                        visit(child,bound,child_inputs,stack)
            if kind=='Table' and item.get('columnPresentation'):
                start=item.get('start',1)
                count=item.get('count') or 8
                if type(start) is int and type(count) is int:
                    root_path=item.get('bind','')
                    for column in item.get('columns','').split(','):
                        column=column.strip()
                        if not root_path or not re.fullmatch(r'[A-Za-z_]\w*',column):
                            continue
                        presentation=item['columnPresentation'].get(column,{})
                        rule=None
                        if presentation.get('control')=='Umschalter':
                            rule=dict(type='BOOL',mode='value')
                        elif presentation.get('control')=='Quittieren':
                            rule=dict(type='BOOL',mode='pulse',durationMs=100,managedRelease=True)
                        elif presentation.get('control')=='Zahleneingabe':
                            minimum=number(presentation.get('min'),0)
                            maximum=number(presentation.get('max'),100)
                            if minimum<=maximum:
                                rule=dict(type='NUMBER',mode='value',min=minimum,max=maximum)
                        if rule:
                            for index in range(start,start+min(2000,count)):
                                add(f'{root_path}[{index}].{column}',scope,inputs,rule)
            if kind=='Table' and item.get('indexMode')=='ADS':
                start=item.get('start',1)
                add(item.get('index'),scope,inputs,dict(type='NUMBER',mode='value',min=start,max=start+min(2000,item.get('count') or 8)-1))
            if kind=='Thermostat':
                minimum=number(item.get('setpointMin'),THERMOSTAT_MIN)
                maximum=number(item.get('setpointMax'),THERMOSTAT_MAX)
                if minimum<maximum:
                    add(item.get('setpoint'),scope,inputs,dict(type='NUMBER',mode='value',min=minimum,max=maximum))
            elif kind=='Blind':
                for field in BLIND_COMMANDS:
                    add(item.get(field),scope,inputs,dict(type='BOOL',mode='pulse',durationMs=100,managedRelease=True))
            event=item.get('event','Automatisch')
            binding=(item.get('command') if event in ('Tasten','Umschalten') else None) or item.get('bind')
            rule=None
            actions=dict(item.get('actions',[])) if snapshot is not None else {}
            signature=actions.get('SignatureName')
            if event=='Modusschalter':
                member=item.get('modeField','')
                if (kind=='Button' and not item.get('hmiActions') and
                        isinstance(member,str) and re.fullmatch(r'[A-Za-z_]\w*',member) and
                        '.' in resolve(binding,scope)):
                    add(binding,scope,inputs,dict(type='BOOL',mode='function',modeField=member,
                                                  maxHoldMs=750,managedRelease=True))
                continue
            if item.get('hmiActions'):
                if item.get('beforeActions')!='Umschalten' or event=='Keine':continue
                add(binding,scope,inputs,guard_function_control(item,dict(type='BOOL',mode='value')))
                continue
            if (snapshot is not None and (item.get('localActions') or actions.get('Assign33'))):
                continue
            if signature in ('Visu_TapInput','Visu_ToggleInput'):
                binding=item.get('command') or binding
                rule=(dict(type='BOOL',mode='hold',maxHoldMs=750,managedRelease=True)
                      if signature=='Visu_TapInput' else dict(type='BOOL',mode='value'))
            elif actions.get('InputType'):
                binding=actions.get('InputBoxVariable') or binding
                minimum,maximum=bounds(item,actions)
                rule=dict(type='SCALAR',mode='value',min=minimum,max=maximum)
            elif kind in INPUT_KINDS:
                rule=dict(type='NUMBER',mode='value',min=item.get('min'),max=item.get('max'))
                options=text_lists.get(item.get('textListId'),item.get('options'))
                if options or item.get('textListId'):
                    if not options:
                        continue
                    rule['values']=[int(n) for n in options if str(n).lstrip('-').isdigit()]
            elif event=='Tasten' or event=='Automatisch' and kind=='PushSwitch':
                rule=dict(type='BOOL',mode='hold',maxHoldMs=750,managedRelease=True)
            elif event=='Umschalten' or event=='Automatisch' and kind in SWITCH_KINDS:
                rule=dict(type='BOOL',mode='value')
            elif event in ('Eingabe','Wert setzen'):
                rule=dict(type='SCALAR',mode='value',min=item.get('min'),max=item.get('max'))
            if rule:add(binding,scope,inputs,guard_function_control(item,rule))

    for page in pages.values():
        scope={param['name'].lower():'!' for param in page.get('interface') or []}
        visit(page,scope,set(),())
    return combine(candidates)

def guard_function_control(item,rule):
    """Recognize the two mutually exclusive controls of a TwinCAT function key."""
    expected={'PushSwitch':('hold',0),'RotarySwitch':('value',1)}.get(item['kind'])
    if not expected or rule['type']!='BOOL' or rule['mode']!=expected[0]:
        return rule
    binding=item.get('bind','')
    if not binding.lower().endswith('.bfnkt'):
        return rule
    prefix=binding.rsplit('.',1)[0].lower()
    condition=re.sub(r'\s+', '', item.get('disabledWhen','')).lower()
    if condition==f'({prefix}.imode<>{expected[1]})':
        return dict(rule,functionMode=expected[1])
    return rule


def combine(candidates):
    result={}
    for path,rules in candidates.items():
        types={r['type'] for r in rules}-{'SCALAR'}
        modes={r['mode'] for r in rules}
        if (types=={'BOOL'} and modes=={'hold','value'} and path.endswith('.bfnkt')
                and all(r.get('functionMode')==(0 if r['mode']=='hold' else 1) for r in rules)):
            result[path]=dict(type='BOOL',mode='function',maxHoldMs=750,managedRelease=True)
            continue
        if len(types)>1 or len(modes)!=1:continue
        if modes=={'function'} and len({r.get('modeField','iMode').lower() for r in rules})!=1:continue
        rule=dict(rules[0],type=next(iter(types),'SCALAR'))
        if rule['type']!='BOOL' and any('min' in r for r in rules):
            rule['min']=max(number(r.get('min'),float('-inf')) for r in rules)
            rule['max']=min(number(r.get('max'),float('inf')) for r in rules)
            if rule['min']>rule['max']:continue
        choices=[set(r['values']) for r in rules if 'values' in r]
        if choices:rule['values']=sorted(set.intersection(*choices))
        result[path]=rule
    return result

def number(value,default):
    try:return float(value)
    except (ValueError,TypeError):return default

def action_rules(folder):
    """Use the original bound controls and statically resolved frame contexts."""
    project=json.loads((folder/'project.json').read_bytes())
    pages={page['name']:{i['id']:i for i in page['items']} for page in project}
    candidates=defaultdict(list)
    catalog=folder/'types.json'
    constants=json.loads(catalog.read_bytes()).get('constants',{}) if catalog.is_file() else {}
    with (folder/'Bindungen.csv').open(encoding='utf-8-sig',newline='') as source:
        for row in csv.DictReader(source,delimiter=';'):
            if row['Feld']=='index' or row['Befund'].startswith('Altbindung'):continue
            element=pages.get(row['Kontext'].split(' > ')[-1],{}).get(row['Element'])
            if not element:continue
            actions=dict(element.get('actions',[]))
            kind=element['kind']
            typ=row['Typ'].split('.')[-1].upper()
            signature=actions.get('SignatureName')
            field='command' if element.get('command') and element['command']!=element['bind'] else 'bind'
            if row['Feld']!=field:continue
            if element.get('disabledWhen','').lower()=='true':continue
            if element.get('localActions') or actions.get('Assign33'):continue
            rule=None
            if (signature=='Visu_TapInput' or kind=='PushSwitch') and typ=='BOOL':
                rule=dict(type='BOOL',mode='hold',maxHoldMs=750,managedRelease=True)
            elif (signature=='Visu_ToggleInput' or kind in SWITCH_KINDS) and typ=='BOOL':
                rule=dict(type='BOOL',mode='value')
            elif actions.get('InputType') or kind in INPUT_KINDS:
                if typ in FORMATS and typ!='BOOL':
                    lo,hi=bounds(element,actions)
                    rule=dict(type=typ,mode='value',min=lo,max=hi)
                    if element.get('options'):
                        rule['values']=[int(n) for n in element['options'] if str(n).lstrip('-').isdigit()]
                elif typ.startswith(('STRING','WSTRING')):rule=dict(type=typ,mode='value')
            if rule and re.fullmatch(r'[a-z_]\w*(?:\[\])*(?:\.[a-z_]\w*(?:\[\])*)*',pattern(row['Ausdruck'])):
                rule=guard_function_control(element,rule)
                key=pattern(row['Ausdruck'])
                if 'functionMode' in rule:
                    def index(match):
                        token=match[0][1:-1].lower()
                        return '['+str(constants.get(token,token))+']'
                    key=POSITION.sub(index,row['Ausdruck']).lower().lstrip('.')
                    if not SYMBOL.fullmatch(key) or '[]' in key:
                        continue
                candidates[key].append(rule)
    return combine(candidates)

def bounds(element,actions):
    props=element.get('props',{})
    lo=actions.get('InputBoxMin') or (props.get('1404881523') if element['kind'] in {'Slider','Potentiometer360'} else None)
    hi=actions.get('InputBoxMax') or (props.get('3837067714') if element['kind'] in {'Slider','Potentiometer360'} else None)
    return number(lo,-1e20),number(hi,1e20)

