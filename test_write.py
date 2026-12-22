"""Write contract tests with a memory-only ADS transport."""
import ads,struct

class Memory:
    def __init__(self):
        self.data=b'\0'
        self.writes=[]
        self.fail_release=False
    def read(self,group,offset,size,payload=None):
        if group==0xF003:return struct.pack('<I',77)
        if group==0xF080:return b'\0'*4+self.data
        raise AssertionError(group)
    def write(self,group,offset,payload):
        if group==0xF006:return
        assert group==0xF005 and offset==77
        if self.fail_release and payload==b'\0':raise ads.AdsError('release failed')
        self.writes.append(payload)
        self.data=payload

path='Fixture.Bool'
g=ads.Gateway(enable_writes=True)
g.io=Memory()
g.cache[path]=(path,'BOOL',0x4020,24,1,0,33)
g.names={path.lower():path}
g.version=lambda: b'\1'
g.rev=b'\1'
g.rules={path:{'type':'BOOL'}}
assert g.write_one(path,None,toggle=True)==dict(accepted=True,verified=True,value=True)
assert g.write_one(path,None,toggle=True)==dict(accepted=True,verified=True,value=False)
g.rules[path]={'type':'BOOL','mode':'pulse','durationMs':50}
for operation in (lambda: g.write_one(path,True),lambda: g.write_one(path,None,pulse=True)):
    try:operation()
    except PermissionError:pass
    else:raise AssertionError('unsafe operation accepted')
g.rules[path]['plcTimeoutVerified']=True
assert g.write_one(path,None,pulse=True)==dict(accepted=True,verified=True,value=False)
assert g.io.writes[-2:]==[b'\1',b'\0']
g.io.fail_release=True
try:g.write_one(path,None,pulse=True)
except ads.AdsError as error:assert str(error)=='release failed'
else:raise AssertionError('failed release treated as success')
print('PASS BOOL toggle, pulse mode, release, rejection, failed release')



g.io.fail_release=False
g.io.data=b'\0'
g.rules[path]={'type':'BOOL','mode':'hold','maxHoldMs':100,'plcTimeoutVerified':True}
first=g.begin_hold(path)
assert first['verified'] and g.io.data==b'\1'
assert not g.end_hold(path,'wrong-token')['accepted']
assert g.end_hold(path,first['token'])['verified'] and g.io.data==b'\0'
second=g.begin_hold(path)
g.holds[path][1].join(timeout=1)
assert second['verified'] and path not in g.holds and g.io.data==b'\0'
print('PASS momentary press, explicit release, token isolation and timeout')

# Two controls share a BOOL but are enabled in mutually exclusive PLC modes.
from operation import guard_function_control, combine
key='fixture[5].key.bfnkt'
controls=[]
for kind,mode,number in [('PushSwitch','hold',0),('RotarySwitch','value',1)]:
    controls.append(guard_function_control(
        dict(kind=kind,bind='key.bFnkt',disabledWhen=f'(key.iMode<> {number})'),
        dict(type='BOOL',mode=mode)))
assert not combine({key:[controls[0],dict(type='BOOL',mode='value')]})
g.rules={}
g.operations=combine({key:controls})
g.operation_mode='imported'
g.cache[key]=(key,'BOOL',0x4020,24,1,0,33)
g.names[key]=key
assert g.write_rule('fixture[6].key.bfnkt') is None
mode_path='fixture[5].key.iMode'
read=g.read_many
mode=0
g.read_many=lambda paths: {'values':{mode_path:mode}} if paths==[mode_path] else read(paths)
press=g.begin_hold(key)
mode=1
assert g.end_hold(key,press['token'])['verified']
assert g.write_one(key,None,toggle=True)['value'] is True
assert g.write_one(key,None,toggle=True)['value'] is False
for mode in (0,2,None,False):
    try:g.write_one(key,None,toggle=True)
    except PermissionError:pass
    else:raise AssertionError('Toggle outside rotary mode')
print('PASS function selector, mode change on release, missing mode and index isolation')

# Arbitrary structure and field names, same protected release contract.
alternative='fixture[5].valve.command'
mode_path='fixture[5].valve.Selector'
rule=dict(type='BOOL',mode='function',modeField='Selector',managedRelease=True,maxHoldMs=750)
assert not combine({alternative:[rule,dict(rule,modeField='Other')]})
g.operations=combine({alternative:[rule]})
g.cache[alternative]=(alternative,'BOOL',0x4020,24,1,0,33)
g.names[alternative]=alternative
mode=0
press=g.begin_hold(alternative)
mode=1
assert g.end_hold(alternative,press['token'])['verified']
assert g.write_one(alternative,None,toggle=True)['value'] is True
mode=None
try:g.write_one(alternative,None,toggle=True)
except PermissionError:pass
else:raise AssertionError('missing mode')
print('PASS independent selector member, release and fail closed')
