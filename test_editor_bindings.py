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

    def test_local_index_uses_published_table_bounds(self):
        items=[
            dict(id='motors',kind='Table',bind='Demo.Motors',index='$local_selected',
                 start=-1,count=3,columns='sName'),
            dict(kind='Label',bind='Demo.Motors[$local_selected].sName'),
        ]
        scope=PublishedReads([dict(name='Start',items=items)],{})
        for index in (-1,0,1):
            self.assertIn(f'Demo.Motors[{index}].sName',scope)
        for path in ('Demo.Motors[-2].sName','Demo.Motors[2].sName',
                     'Demo.Motors[1].bCommand','$local_selected','local_selected'):
            self.assertNotIn(path,scope)

    def test_local_frame_reads_respect_catalog(self):
        pages=[
            dict(name='Start',items=[dict(kind='Frame',targets=['Detail'],
                 args={'Actor':'Demo.Motors[$local_selected]'})]),
            dict(name='Detail',interface=[dict(name='Actor',direction='INPUT')],
                 items=[dict(kind='Label',bind='Actor.sName')]),
        ]
        scope=PublishedReads(pages,{},roots=[['Demo.Motors','ST_Motor',[[-1,3]]]],
                             local_variables=[dict(id='local_selected',type='INT')])
        self.assertIn('Demo.Motors[-1].sName',scope)
        self.assertIn('Demo.Motors[1].sName',scope)
        self.assertNotIn('Demo.Motors[2].sName',scope)
        self.assertNotIn('Demo.Motors[0].bCommand',scope)

    def test_published_colors(self):
        lamp=dict(kind='SignalLamp',fillPath='Demo.Fill',strokePath='Demo.Border',
                  colorPath='Demo.Text',lampPath='Demo.Lamp')
        frame=dict(kind='Frame',frameOn='Demo.On',frameFault='Demo.Error')
        scope=PublishedReads([dict(name='Start',items=[lamp,frame])],{})
        for field in ('Fill','Border','Text','Lamp','On','Error'):
            self.assertIn('Demo.'+field,scope)
        self.assertNotIn('Demo.Unused',scope)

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
