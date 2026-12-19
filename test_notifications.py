import ctypes as c
import struct
import unittest
from unittest.mock import patch

from notifications import ChangeFeed, Header

class FakeTransport:
    def __init__(self):
        self.callback=None
        self.registered={}
        self.removed=[]

    def notification_callback(self,receiver):return receiver
    def subscribe(self,symbol,callback,token,interval):
        self.callback=callback
        self.registered[token]=(symbol,interval)
        return token+100
    def unsubscribe(self,handle):
        self.removed.append(handle)
        self.registered.pop(handle-100)
    def notify(self,token,value):
        contents=Header(token+100,0,2)
        buf=c.create_string_buffer(bytes(contents)+struct.pack('<h',value))
        self.callback(None,c.cast(buf,c.POINTER(Header)),token)

class NotificationTests(unittest.TestCase):
    def test_change_between_fallback_reads_and_release(self):
        io=FakeTransport()
        feed=ChangeFeed(io,lambda typ,payload,adt: struct.unpack('<h',payload)[0])
        times=[10,10.2,10.4]
        calls=[]
        def read(paths):
            calls.append(paths)
            return {'values':dict.fromkeys(paths,5)}
        lookup=lambda key:(key,'INT',0x4020,24,2,0,2)
        with patch('notifications.monotonic',side_effect=times):
            initial=feed.snapshot(['PLC.Value'],150,lookup,read,lambda:None)
            self.assertEqual(initial['values'],{'PLC.Value':5})
            token=next(iter(io.registered))
            io.notify(token,28)
            update=feed.snapshot(['PLC.Value'],150,lookup,read,lambda:None)
            self.assertEqual(update['values'],{'PLC.Value':28})
            self.assertEqual(update['notifications'],1)
            gone=feed.snapshot([],150,lookup,read,lambda:None)
            self.assertEqual(gone['values'],{})
        self.assertEqual(calls,[['PLC.Value']])
        self.assertEqual(io.removed,[token+100])

if __name__=='__main__':unittest.main()
