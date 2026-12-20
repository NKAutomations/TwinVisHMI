"""Read IEC type declarations as metadata, without evaluating PLC code."""
import re
import xml.etree.ElementTree as ET

IDENT=r'[A-Za-z_]\w*'
NAME=IDENT+r'(?:\.'+IDENT+r')*'
ARRAY=re.compile(r'ARRAY\s*\[([^\]]+)\]\s*OF\s*(.+)',re.I|re.S)
COMMENTS=re.compile(r"'(?:''|[^'])*'|\"(?:\"\"|[^\"])*\"|\(\*.*?\*\)|//[^\n]*|\{[^}]*\}",re.S)

def specification(text, constants=None):
    text=text.strip()
    constants={k.casefold():v for k,v in (constants or {}).items()}
    dims=[]
    while match:=ARRAY.fullmatch(text):
        for dimension in match[1].split(','):
            parts=dimension.split('..')
            if len(parts)!=2:raise ValueError('Ungültiger Arraybereich: '+dimension)
            bounds=[]
            for token in map(str.strip,parts):
                if re.fullmatch(r'[+-]?\d+',token):bounds.append(int(token))
                elif token.casefold() in constants:bounds.append(int(constants[token.casefold()]))
                else:raise ValueError('Unbekannte Arraygrenze: '+token)
            low,high=bounds
            if low>high:raise ValueError('Array-Obergrenze liegt unter der Untergrenze')
            dims.append([low,high-low+1])
        text=match[2].strip()
    if not re.fullmatch(NAME+r'(?:\s*\(\s*\d+\s*\))?',text,re.I):
        raise ValueError('Nicht unterstützte Typangabe: '+text[:100])
    return re.sub(r'\s+','',text),dims

def parse(source,constants=None):
    if re.search(r'<!DOCTYPE|<!ENTITY',source,re.I):raise ValueError('Externe XML-Definitionen sind unzulässig')
    if source.lstrip('\ufeff \r\n\t').startswith('<'):
        root=ET.fromstring(source)
        source='\n'.join(e.text or '' for e in root.iter() if e.tag.split('}')[-1]=='Declaration')
    source=COMMENTS.sub(lambda m:m[0] if m[0][0] in "'\"" else ' ',source)
    specs={}
    for match in re.finditer(r'\bTYPE\s+('+IDENT+r')\s*:\s*(.*?)\bEND_TYPE\b',source,re.I|re.S):
        name,body=match[1],match[2].strip().rstrip(';').strip()
        if name.casefold() in {k.casefold() for k in specs}:raise ValueError('Typ doppelt: '+name)
        structure=re.fullmatch(r'STRUCT(?:\s+EXTENDS\s+('+NAME+r'))?\s+(.*?)\bEND_STRUCT\s*',body,re.I|re.S)
        if structure:
            fields=[]
            names=set()
            for item in re.split(r""";(?=(?:[^'"]|'(?:''|[^'])*'|"(?:""|[^"])*")*$)""",structure[2]):
                if not item.strip():continue
                field=re.fullmatch(r'\s*('+IDENT+r'(?:\s*,\s*'+IDENT+r')*)\s*:\s*(.+)',item,re.S)
                if not field:raise ValueError('Ungültiges Feld in '+name+': '+item.strip()[:100])
                kind,dims=specification(field[2].split(':=',1)[0],constants)
                for key in map(str.strip,field[1].split(',')):
                    if key.casefold() in names:raise ValueError('Feld doppelt: '+key)
                    names.add(key.casefold())
                    fields.append([key,kind,dims])
            specs[name]=dict(fields=fields,base=structure[1])
        elif body.startswith('('):
            enum=re.fullmatch(r'\((.*?)\)\s*('+NAME+r')?(?:\s*:=.*)?',body,re.S)
            if not enum:raise ValueError('Ungültige Aufzählung: '+name)
            entries=[]
            for item in enum[1].split(','):
                option=re.fullmatch(r'\s*('+IDENT+r')\s*(?::=\s*([+-]?\d+)\s*)?',item)
                if not option:raise ValueError('Nicht unterstützter Enum-Wert in '+name)
                value=int(option[2]) if option[2] is not None else (entries[-1][1]+1 if entries else 0)
                entries.append([option[1],value])
            specs[name]=dict(alias=[enum[2] or 'INT',[]],enum=entries)
        else:
            specs[name]=dict(alias=list(specification(body.split(':=',1)[0],constants)))
    if not specs:raise ValueError('Keine TYPE-Deklaration gefunden')
    return specs

def merge_catalog(catalog,files):
    specs={}
    for file in files:
        try:
            for name,definition in parse(file['text'],catalog.get('constants')).items():
                prior=next((k for k in specs if k.casefold()==name.casefold()),None)
                if prior and specs[prior]!=definition:raise ValueError('Widersprüchliche Definition für '+name)
                specs[prior or name]=definition
                if file.get('folder'):
                    catalog.setdefault('dutFolders',{})[name]=file['folder']
        except (ValueError,TypeError,KeyError,ET.ParseError) as error:
            raise ValueError(f"{file.get('name','DUT')}: {error}") from error
    catalog.setdefault('dut',{}).update(specs)
    return list(specs)



def parse_interface(source,constants=None):
    if not isinstance(source,str) or len(source)>100000:raise ValueError('Ungültige Schnittstelle')
    cleaned=COMMENTS.sub(lambda m:m[0] if m[0][0] in "'\"" else ' ',source)
    blocks=list(re.finditer(r'\bVAR_(IN_OUT|INPUT|OUTPUT)\b(.*?)\bEND_VAR\b',cleaned,re.I|re.S))
    if not blocks:
        if not cleaned.strip():return []
        raise ValueError('VAR_IN_OUT, VAR_INPUT oder VAR_OUTPUT mit END_VAR erwartet')
    if re.sub(r'\bVAR_(IN_OUT|INPUT|OUTPUT)\b.*?\bEND_VAR\b','',cleaned,flags=re.I|re.S).strip():
        raise ValueError('Text außerhalb der Parameterdeklaration')
    result=[]
    seen=set()
    for block in blocks:
        fields=parse('TYPE Interface : STRUCT\n'+block[2]+'\nEND_STRUCT END_TYPE',constants)['Interface']['fields']
        for name,kind,dims in fields:
            if name.casefold() in seen:raise ValueError('Parameter doppelt: '+name)
            seen.add(name.casefold())
            result.append(dict(name=name,type=kind,dims=dims,direction=block[1].upper()))
    return result
