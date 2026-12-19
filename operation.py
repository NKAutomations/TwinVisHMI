"""Derive a project's operational write rules from the imported HMI actions."""
import csv
import json
import re
from collections import defaultdict

from ads import FORMATS

INPUT_KINDS={'Slider','SpinControl','ComboBoxInteger','Potentiometer360'}
SWITCH_KINDS={'Button','Checkbox','RotarySwitch'}
POSITION=re.compile(r'\[[^\[\]]+\]')

def pattern(path):
    return POSITION.sub('[]',path).lower().lstrip('.')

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
    result={}
    for path,rules in candidates.items():
        modes={(r['type'],r['mode']) for r in rules}
        if len(modes)!=1:continue
        rule=dict(rules[0])
        if 'min' in rule:
            rule['min']=max(r['min'] for r in rules)
            rule['max']=min(r['max'] for r in rules)
            if rule['min']>rule['max']:continue
            choices=[set(r['values']) for r in rules if 'values' in r]
            if choices:rule['values']=sorted(set.intersection(*choices))
        result[path]=rule
    return result

def bounds(element,actions):
    props=element.get('props',{})
    lo=actions.get('InputBoxMin') or (props.get('1404881523') if element['kind'] in {'Slider','Potentiometer360'} else None)
    hi=actions.get('InputBoxMax') or (props.get('3837067714') if element['kind'] in {'Slider','Potentiometer360'} else None)
    def parse(value,default):
        try:return float(value)
        except (ValueError,TypeError):return default
    return parse(lo,-1e20),parse(hi,1e20)

