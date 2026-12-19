"""Decode the packed AdsDatatypeEntry catalog returned by TwinCAT ADS."""
import struct

HEADER=struct.Struct('<8I5H')
DIMENSION=struct.Struct('<iI')

def catalog(raw,count):
    types,shapes={},{}
    def record(position,end,depth):
        if depth>32 or position+HEADER.size>end:raise ValueError('Ungültiger ADS-Typdatensatz')
        length,version,_,_,_,_,_,_,n,t,comment,rank,children=HEADER.unpack_from(raw,position)
        limit=position+length
        strings=position+HEADER.size
        dims_at=strings+n+t+comment+3
        child_at=dims_at+rank*DIMENSION.size
        if limit>end or child_at>limit or rank>32 or version!=1:
            raise ValueError('Ungültige ADS-Typlänge oder Version')
        if any(raw[off]!=0 for off in (strings+n,strings+n+t+1,dims_at-1)):
            raise ValueError('Ungültiger Terminator im ADS-Typ')
        name=raw[strings:strings+n].decode('cp1252','replace')
        typ=raw[strings+n+1:strings+n+1+t].decode('cp1252','replace')
        dims=[list(DIMENSION.unpack_from(raw,dims_at+i*DIMENSION.size)) for i in range(rank)]
        fields=[]
        for _ in range(children):
            child_at,member,member_type,member_dims,subfields=record(child_at,limit,depth+1)
            if subfields and (not member_type or member_type.upper().startswith('ARRAY')):
                member_type=f'__ads_inline_{child_at:x}'
                types[member_type]=subfields
            if member_type.upper().startswith('ARRAY'):
                from dut import specification
                try:
                    member_type,inline=specification(member_type)
                    member_dims=member_dims or inline
                except ValueError:pass
            fields.append([member,member_type,member_dims])
        return limit,name,typ,dims,fields

    position=0
    for _ in range(count):
        position,name,typ,dims,fields=record(position,len(raw),0)
        if not name:continue
        if dims and typ:
            if typ.upper().startswith('ARRAY'):
                from dut import specification
                try:typ,_=specification(typ)
                except ValueError:pass
            shapes[name]=dict(alias=[typ,dims])
        elif fields:types[name]=fields
        elif typ and typ.casefold()!=name.casefold():shapes[name]=dict(alias=[typ,[]])
    if position!=len(raw):raise ValueError('ADS-Typdaten haben eine unerwartete Länge')
    return dict(types=types,typeShapes=shapes,count=count)

def upload(io):
    info=io.read(0xF00F,0,24)
    if len(info)<16:raise ValueError('ADS-Ziel stellt keine Typinformationen bereit')
    count,size=struct.unpack_from('<II',info,8)
    if not 0<count<=100000 or not 0<size<=32000000:raise ValueError('ADS-Typkatalog fehlt oder ist zu groß')
    data=io.read(0xF00E,0,size)
    if len(data)!=size:raise ValueError('Unvollständiger ADS-Typkatalog')
    return catalog(data,count)
