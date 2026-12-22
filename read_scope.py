"""ADS read paths derived from a published HMI."""
import re
from collections import defaultdict

from ads import PATH
from operation import BLIND_COMMANDS, POSITION, expand_local_indices, pattern

DIRECT=('bind','positionPath','temperaturePath','captionPath','namePath','fillPath','colorPath','strokePath','lampPath',
        'feedback','targetValue','fault','boost','moving','command','setpoint','movingUp','movingDown',*BLIND_COMMANDS)
CONDITIONS=('activeWhen','hidden','disabledWhen','frameOn','frameFault','shortcutFeedback')
PROPERTIES=('1999528970','401380312','654395497')
REFERENCE=re.compile(r'(?<![$\w])\.?[a-z_]\w*(?:\[[^\[\]]+\]|\.\w+)*',re.I)
LITERALS={'false','true','not','and','or'}


class PublishedReads:
    def __init__(self,pages,constants,*,roots=(),local_variables=(),types=None,aliases=None):
        # A GVL-qualified binding may refer to a global ADS symbol (.Name).
        # Mirror its dimensions only for the declared alias, never grant both paths.
        self.roots=list(roots)
        names={name.lower(): (kind,dims) for name,kind,dims in self.roots}
        for alias,target in (aliases or {}).items():
            if not isinstance(alias,str) or not isinstance(target,str):continue
            if alias.lower() in names or '.'+alias.lower() in names:continue
            shape=names.get('.'+target.lower())
            if shape and re.fullmatch(r'\w+\.\w+',alias):
                self.roots.append((alias,*shape))
        self.types=types
        self.local_indices={entry["id"].lower() for entry in local_variables if entry.get("type") in ("INT","DINT")}
        self.pages={page['name']:page for page in pages}
        self.constants={key.lower():value for key,value in constants.items()}
        self.exact=set()
        self.patterns=defaultdict(list)
        self.visited=set()
        for page in pages:
            scope={item['name'].lower():'!' for item in page.get('interface') or ()}
            self.visit(page,scope,())

    def __contains__(self,path):
        if not PATH.fullmatch(path):
            return False
        path=path.lower().lstrip('.')
        if path in self.exact:
            return True
        for matcher,rows in self.patterns.get(pattern(path),()):
            match=matcher.fullmatch(path)
            if match and (rows is None or int(match['row']) in rows):
                return True
        return False

    def add(self,path,rows=None):
        path=str(path or '').lower().lstrip('.')
        if not path or path in LITERALS or path in self.constants:
            return
        if '$' in path:
            # Resolve the selected outer device before matching the table's row.
            # Both levels must stay inside the published range and the type catalogue.
            if rows is not None and '[index]' in path:
                if path.count('[index]')!=1:return
                for index in rows:
                    self.add(path.replace('[index]',f'[{index}]'))
                return
            for concrete in expand_local_indices(path,self.roots,self.local_indices,self.types,self.constants):
                self.add(concrete,rows)
            return
        if PATH.fullmatch(path):
            self.exact.add(path)
            return
        dynamic='[-?d]'
        def bracket(match):
            if rows is not None and match[0]=='[index]':
                return '[row-counter]'
            result=[]
            for part in match[0][1:-1].split(','):
                token=part.strip()
                value=str(self.constants.get(token,token))
                if re.fullmatch(r'-?\d+',value):
                    result.append(value)
                elif value=='index':
                    return '[!]'
                elif PATH.fullmatch(value):
                    self.add(value)
                    result.append(dynamic)
                else:
                    return '[!]'
            return '['+','.join(result)+']'
        resolved=POSITION.sub(bracket,path)
        check=resolved.replace(dynamic,'0').replace('[row-counter]','[0]')
        if not PATH.fullmatch(check):
            return
        if dynamic not in resolved and '[row-counter]' not in resolved:
            self.exact.add(check)
            return
        shape=pattern(check)
        matcher=re.escape(resolved).replace(re.escape(dynamic),r'-?\d+')
        matcher=matcher.replace(re.escape('[row-counter]'),r'\[(?P<row>-?\d+)\]',1)
        self.patterns[shape].append((re.compile(matcher),rows))

    @staticmethod
    def resolve(expression,scope):
        return re.sub(r'(?<![.\w])\w+',lambda m:scope.get(m[0].lower(),m[0]),str(expression or '').strip())

    def visit(self,page,scope,stack):
        key=page['name'],tuple(sorted(scope.items()))
        if page['name'] in stack or len(stack)>=10 or key in self.visited:
            return
        self.visited.add(key)
        tables={item['id']:item for item in page['items'] if item['kind']=='Table'}
        def table_rows(table):
            start=table.get('start',1)
            return range(start,start+min(2000,table.get('count') or 8))
        for item in page['items']:
            bind=item.get('bind','')
            root=self.resolve(bind,scope)
            if item.get('event')=='Modusschalter' and '.' in root:
                member=item.get('modeField','')
                if isinstance(member,str) and re.fullmatch(r'[A-Za-z_]\w*',member):
                    self.add(root.rsplit('.',1)[0]+'.'+member)
            props=item.get('props') or {}
            owner=tables.get(item.get('tableOwner'))
            cell_rows=table_rows(owner) if owner else None
            def add_item_path(path):
                row_limit=cell_rows if '[index]' in path.lower() else None
                self.add(path,row_limit)
            for field in DIRECT:
                add_item_path(self.resolve(item.get(field),scope))
            if item['kind']=='PageMenu':
                for link in item.get('links',[]):
                    add_item_path(self.resolve(link.get('feedback'),scope))
            for action in item.get('hmiActions',[]):
                if action.get('when'):add_item_path(self.resolve(action['when'],scope))
                if action.get('kind')=='Wert setzen' and action.get('sourceMode')=='Variable':
                    add_item_path(self.resolve(action.get('source'),scope))
            for name,value in item.get('actions',[]):
                if name=='InputBoxVariable':
                    add_item_path(self.resolve(value,scope))
            for expression in [*(item.get(field) for field in CONDITIONS),*(props.get(field) for field in PROPERTIES)]:
                if not expression or expression.startswith('<') or '"' in expression:continue
                expression=re.sub(r"'(?:[^']|'')*'","",expression)
                if "'" in expression:continue
                for path in REFERENCE.findall(self.resolve(expression,scope)):
                    add_item_path(path)
            if item['kind']=='Histogram' and root:
                start=int(item.get('start',1))
                count=min(1000,max(1,int(item.get('sampleCount',self.constants.get('cgvlparam_temphistomaxarr',288)))))
                self.add(root+'[INDEX]',range(start,start+count))
            if item['kind']=='Table' and root:
                rows=table_rows(item)
                columns={part.strip() for part in item.get('columns','').split(',')}
                columns.update(item.get(prop,'') for prop in ('rowBackground','rowTextColor'))
                prefix=bind.lower()+'[index].'
                columns.update(value[len(prefix):] for value in props.values()
                               if isinstance(value,str) and value.lower().startswith(prefix))
                if bind.endswith('.arrLog'):
                    columns.add('sText')
                for column in columns:
                    if re.fullmatch(r'\w+',column):
                        self.add(root+'[INDEX].'+column,rows)
                self.add(root+'[INDEX]',rows)
                if item.get('indexMode')=='ADS':
                    self.add(self.resolve(item.get('index'),scope))
            if item['kind'] not in ('Frame','TabControl','Drawer'):
                continue
            frames=item.get('tabs') or [dict(target=name,args=item.get('args')) for name in item.get('targets',[])[:1]]
            for frame in frames:
                child=self.pages.get(frame.get('target'))
                if child:
                    bindings={name.lower():self.resolve(value,scope) for name,value in (frame.get('args') or {}).items()}
                    for field in child.get('interface') or ():
                        bindings.setdefault(field['name'].lower(),'!')
                    self.visit(child,bindings,(*stack,page['name']))
