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

def project_rules(folder, published=False, *, snapshot=None):
    """Collect actions reachable on pages and through their frame bindings."""
    doc=snapshot if snapshot is not None else (json.loads((folder/'published.json').read_bytes()) if published else document(folder))
    pages={page['name']:page for page in doc['pages']}
    catalog=json.loads((folder/'types.json').read_bytes())
    constants={key.lower():value for key,value in catalog.get('constants',{}).items()}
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
            if any('!' in part for part in parts):return '[!]'
            return '['+','.join(parts)+']' if all(re.fullmatch(r'-?\d+',v) for v in parts) else '[]'
        path=POSITION.sub(bracket,resolve(expression,scope)).lower().lstrip('.')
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
            binding=item.get('bind')
            rule=None
            actions=dict(item.get('actions',[])) if snapshot is not None else {}
            signature=actions.get('SignatureName')
            if snapshot is not None and (item.get('localActions') or actions.get('Assign33')):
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
                if item.get('options'):
                    rule['values']=[int(n) for n in item['options'] if str(n).lstrip('-').isdigit()]
            elif event=='Tasten' or event=='Automatisch' and kind=='PushSwitch':
                rule=dict(type='BOOL',mode='hold',maxHoldMs=750,managedRelease=True)
            elif event=='Umschalten' or event=='Automatisch' and kind in SWITCH_KINDS:
                rule=dict(type='BOOL',mode='value')
            elif event in ('Eingabe','Wert setzen'):
                rule=dict(type='SCALAR',mode='value',min=item.get('min'),max=item.get('max'))
            if rule:add(binding,scope,inputs,rule)

    for page in pages.values():
        scope={param['name'].lower():'!' for param in page.get('interface') or []}
        visit(page,scope,set(),())
    return combine(candidates)

def combine(candidates):
    result={}
    for path,rules in candidates.items():
        types={r['type'] for r in rules}-{'SCALAR'}
        modes={r['mode'] for r in rules}
        if len(types)>1 or len(modes)!=1:continue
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
                candidates[pattern(row['Ausdruck'])].append(rule)
    return combine(candidates)

def bounds(element,actions):
    props=element.get('props',{})
    lo=actions.get('InputBoxMin') or (props.get('1404881523') if element['kind'] in {'Slider','Potentiometer360'} else None)
    hi=actions.get('InputBoxMax') or (props.get('3837067714') if element['kind'] in {'Slider','Potentiometer360'} else None)
    return number(lo,-1e20),number(hi,1e20)

