from pathlib import Path
import xml.etree.ElementTree as ET,collections,re
def source_path():
    local=Path(__file__).resolve().parent/'data/import-source.txt'
    return Path(local.read_text(encoding='utf-8-sig').strip()) if local.is_file() else None

p=source_path()
def xml(f):
    b=f.read_bytes()
    if re.search(b'<!DOCTYPE|<!ENTITY',b.replace(b'\0',b''),re.I): raise ValueError(f)
    return ET.fromstring(b)
