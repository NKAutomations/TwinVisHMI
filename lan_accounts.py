"""Local accounts for the HTTPS runtime."""
import base64
import hashlib
import json
import re
import secrets
import threading

import projects

ITERATIONS=600_000
ROLES=('view','operate')
VERIFIERS=threading.BoundedSemaphore(4)


def load(folder):
    path=folder/'lan-accounts.json'
    return json.loads(path.read_bytes()) if path.is_file() else {}


def public(folder):
    return [dict(name=name,enabled=account['enabled'],role=account['role'])
            for name,account in sorted(load(folder).items())]


def update(folder,name,password,role,enabled):
    if not isinstance(name,str) or not re.fullmatch(r'[A-Za-z0-9._-]{1,48}',name):
        raise ValueError('Benutzername mit 1–48 Buchstaben, Ziffern, Punkten, Unterstrichen oder Bindestrichen erwartet')
    if role not in ROLES or type(enabled) is not bool:
        raise ValueError('Ungültige Kontoeinstellungen')
    accounts=load(folder)
    record=dict(accounts.get(name,{}),role=role,enabled=enabled)
    if password:
        if not isinstance(password,str) or not 8<=len(password)<=256:
            raise ValueError('Das Kennwort muss zwischen 8 und 256 Zeichen lang sein')
        salt=secrets.token_bytes(16)
        digest=hashlib.pbkdf2_hmac('sha256',password.encode(),salt,ITERATIONS)
        record.update(salt=salt.hex(),digest=digest.hex(),iterations=ITERATIONS)
    elif 'digest' not in record:
        raise ValueError('Ein neues Konto benötigt ein Kennwort')
    accounts[name]=record
    projects.atomic(folder/'lan-accounts.json',accounts)


def authorize(folder,authorization):
    if len(authorization)>1600:
        return None
    scheme,_,token=authorization.partition(' ')
    if scheme.lower()!='basic':
        return None
    try:
        name,sep,password=base64.b64decode(token,validate=True).decode('utf-8').partition(':')
    except ValueError:
        return None
    if not sep or len(password)>256:
        return None
    record=load(folder).get(name)
    if not record or not record['enabled'] or not VERIFIERS.acquire(timeout=2):
        return None
    try:
        digest=hashlib.pbkdf2_hmac('sha256',password.encode(),bytes.fromhex(record['salt']),record['iterations'])
    finally:
        VERIFIERS.release()
    if secrets.compare_digest(digest,bytes.fromhex(record['digest'])) and load(folder).get(name)==record:
        return record['role']
    return None
