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
