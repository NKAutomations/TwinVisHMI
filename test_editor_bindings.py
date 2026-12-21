"""Regression tests for portable editor bindings and AMS ports. No PLC needed."""
import unittest
import ads
from read_scope import PublishedReads


class EditorTests(unittest.TestCase):
    def test_plc_ports(self):
        for port in (801,811,821,831,851,899):
            self.assertEqual(ads.address('1.2.3.4.1.1',port)[6:],port.to_bytes(2,'little'))
        for port in (800,802,850,900):
            with self.assertRaises(ads.AdsError):
                ads.address('1.2.3.4.1.1',port)

    def test_published_bindings(self):
        chart=dict(kind='Histogram',bind='Demo.Samples',start=1,count=8,
                   captionPath='Demo.Caption',namePath='Demo.Name')
        def reads():
            return PublishedReads([dict(name='Start',items=[chart])],{'cgvlparam_temphistomaxarr':288})
        scope=reads()
        for path in ('Demo.Caption','Demo.Name','Demo.Samples[288]'):
            self.assertIn(path,scope)
        self.assertNotIn('Demo.Samples[289]',scope)
        chart.update(start=-2,sampleCount=4)
        scope=reads()
        self.assertIn('Demo.Samples[-2]',scope)
        self.assertIn('Demo.Samples[1]',scope)
        self.assertNotIn('Demo.Samples[2]',scope)


if __name__=='__main__':
    unittest.main()
