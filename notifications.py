"""ADS notification subscription state for a single gateway session."""
import ctypes as c
from itertools import count
from threading import Lock
from time import monotonic

class Header(c.Structure):
    _pack_=1
    _fields_=[('handle',c.c_uint32),('timestamp',c.c_int64),('size',c.c_uint32)]

class ChangeFeed:
    def __init__(self,io,decode):
        self.io=io
        self.decode=decode
        self.callbacks={}
        self.subscriptions={}
        self.fallback=set()
        self.pending={}
        self.values={}
        self.lock=Lock()
        self.tokens=count(1)
        self.last_seed=0
        self.interval=None
        self.callback=self.io.notification_callback(self.receive)

    def receive(self,address,header,token):
        if not header:return
        msg=header.contents
        with self.lock:
            entry=self.callbacks.get(token)
            if entry is not None and msg.size==entry[1][4]:
                self.pending[entry[0]]=c.string_at(c.addressof(msg)+c.sizeof(Header),msg.size)

    def remove(self,path):
        handle,token,symbol=self.subscriptions.pop(path)
        with self.lock:
            self.callbacks.pop(token,None)
            self.pending.pop(path,None)
        self.io.unsubscribe(handle)
        self.values.pop(path,None)

    def close(self):
        for path in list(self.subscriptions):
            try:self.remove(path)
            except OSError:pass

    def snapshot(self,paths,interval,lookup,read,verify):
        now=monotonic()
        if self.interval!=interval:
            self.close()
            self.fallback.clear()
            self.interval=interval
            self.last_seed=0
        wanted=set(paths)
        for path in list(self.subscriptions):
            if path not in wanted:self.remove(path)
        self.fallback.intersection_update(wanted)
        for path in list(self.values):
            if path not in wanted:self.values.pop(path)
        added=[]
        for path in paths:
            if path in self.subscriptions or path in self.fallback:continue
            if len(self.subscriptions)>=192:
                self.fallback.add(path)
                continue
            symbol=lookup(path)
            if not symbol or symbol[6]==65 or not 0<symbol[4]<=2048 or symbol[5]&0x16:
                self.fallback.add(path)
                continue
            token=next(self.tokens)
            with self.lock:self.callbacks[token]=(path,symbol)
            try:handle=self.io.subscribe(symbol,self.callback,token,interval)
            except OSError:
                self.fallback.add(path)
                with self.lock:self.callbacks.pop(token,None)
            else:
                self.subscriptions[path]=(handle,token,symbol)
                added.append(path)
        if now-self.last_seed>1:
            verify()
            # Periodically refresh the snapshot and check the ADS connection.
            targets=paths
            self.last_seed=now
        else:targets=added
        if targets:
            for path in targets:self.values.pop(path,None)
            self.values.update(read(targets)['values'])
        with self.lock:
            pending=self.pending
            self.pending={}
        for path,raw in pending.items():
            entry=self.subscriptions.get(path)
            if entry is None:continue
            symbol=entry[2]
            try:self.values[path]=self.decode(symbol[1],raw,symbol[6])
            except (ValueError,OSError):pass
        result={path:self.values[path] for path in paths if path in self.values}
        return dict(values=result,missing=[path for path in paths if path not in result],
                    notifications=len(self.subscriptions),fallback=len(self.fallback))
