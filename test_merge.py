from merge import merge
from copy import deepcopy
a=[dict(name='Ground',items=[dict(id='x',w=1,h=2)])]
b=deepcopy(a)
c=deepcopy(a)
b[0]['items'][0]['w']=5
c[0]['items'][0]['h']=8
c[0]['items'].append(dict(id='y',w=9,h=10))
conflicts=[]
m=merge(a,b,c,conflicts=conflicts)
assert not conflicts and m[0]['items']==[dict(id='x',w=5,h=8),dict(id='y',w=9,h=10)]
c[0]['items'][0]['w']=4
m=merge(a,b,c,conflicts=conflicts)
assert m[0]['items'][0]['w']==5 and conflicts==['/Ground/items/x/w']
print('PASS independent edits, new element and concurrent field edits')
