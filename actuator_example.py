"""An original three-actuator HMI built without a TwinCAT or HomeAutomation import."""
import argparse
from pathlib import Path
import projects
from dut import parse_interface

TYPE='ST_DemoActuator'
FIELDS=[['Name','STRING(31)',[]],['Enabled','BOOL',[]],['Running','BOOL',[]],
        ['Setpoint','INT',[]],['Feedback','INT',[]],['Alarm','BOOL',[]]]
ROOT='GVL_Demo.Actuators'

def create_example(data):
    project=projects.create(data,'Beispiel · Aktorbereich')
    folder=projects.directory(data,project['id'])

    def item(identifier,kind,x,y,w,h,**props):
        return dict(id=identifier,kind=kind,x=x,y=y,w=w,h=h,text='',bind='',size=16,
                    targets=[],args={})|props

    interface_source=f'VAR_IN_OUT\n    Aktor : {TYPE};\nEND_VAR'
    detail=dict(name='Aktor-Detail',interfaceSource=interface_source,interface=parse_interface(interface_source),
                w=660,h=490,fill='#f2f7f8',items=[
        item('detail-heading','Label',24,18,600,50,bind='Aktor.Name',text='%s',size=28,bold=True,align='left'),
        item('enable','Button',24,88,284,64,bind='Aktor.Enabled',text='Freigabe umschalten',
             event='Umschalten',activeWhen='Aktor.Enabled',activeFill='#c4ead8'),
        item('running','Rectangle',328,88,296,64,bind='Aktor.Running',text='Betrieb',activeWhen='Aktor.Running',activeFill='#c4ead8'),
        item('target-label','Label',24,181,300,42,text='Sollwert in %',bold=True,align='left'),
        item('target','SpinControl',340,182,284,45,bind='Aktor.Setpoint',min=0,max=100,step=1),
        item('readback','Rectangle',24,247,600,65,bind='Aktor.Feedback',text='Rückmeldung  %d %%',
             fill='#ffffff',bold=True),
        item('alarm','Rectangle',24,337,600,60,bind='Aktor.Alarm',text='Störung',activeWhen='Aktor.Alarm',
             activeFill='#ffd3c9',fill='#e8f0f3'),
        item('note','Label',24,422,600,39,text='Sollwert und Rückmeldung werden getrennt angezeigt.',align='left'),
    ])
    start=dict(name='Aktorübersicht',w=1280,h=800,fill='#eff5f7',items=[
        item('eyebrow','Label',55,31,1168,30,text='TWINVIS  /  BEISPIELPROJEKT',size=14,bold=True,color='#20776c',align='left'),
        item('heading','Label',55,66,1170,69,text='Aktorübersicht',size=42,bold=True,align='left'),
        item('intro','Label',58,151,1150,40,text='Aktor auswählen, Freigabe umschalten und Sollwert vorgeben.',size=19,align='left'),
        item('list','Table',55,237,430,459,bind=ROOT,index='ui.Selected',start=1,count=3,
             columns='Name,Running,Alarm',knownBounds=True),
        item('frame','Frame',527,232,696,484,targets=['Aktor-Detail'],args={'Aktor':ROOT+'[ui.Selected]'}),
    ])
    projects.atomic(folder/'types.json',dict(roots=[[ROOT,TYPE,[[1,3]]]],types={TYPE:FIELDS},
                                            typeShapes={},aliases={},constants={},labels={}))
    projects.atomic(folder/'project.json',[start,detail])
    projects.publish(folder,0,start['name'])
    return project

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--data',type=Path,default=Path(__file__).resolve().parent/'data')
    args=parser.parse_args()
    project=create_example(args.data)
    print(f"http://127.0.0.1:8765/?project={project['id']}")
