def demo():
    def item(kind,x,y,w,h,text='',bind='',**more):
        return dict(kind=kind,id=f'demo_{x}_{y}',x=x,y=y,w=w,h=h,text=text,bind=bind,size=20,targets=[],args={},**more)
    return dict(name='Simulation · Seitenauswahl',w=1150,h=680,items=[
        item('Label',32,25,390,60,'Navigation · 12 Instanzen'),
        item('Table',32,105,390,540,'Seite','GVL_Visu.fbVisuPage',start=1,count=12,index='demo.index'),
        item('Label',470,105,640,55,'Gewählte Instanz'),
        item('Rectangle',470,172,640,95,'Zeile %s','demo.index'),
        item('Label',470,300,640,52,'Frame · VisuPageButton'),
        dict(item('Frame',635,360,310,160),targets=['VisuPageButton'],args={'stVisuPageButton':'GVL_Visu.fbVisuPage[demo.index].Q_stVisuPageButton'}),
        item('Label',460,555,670,85,'In der Vorschau eine Zeile wählen und den Frame anklicken.')])
