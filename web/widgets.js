export const themes=['Modern','Classic','Retro']
export const widgets=[
 ['rotary','Schalten','Drehschalter','RotarySwitch','BOOL · Befehl und optionale Rückmeldung',{design:'Drehschalter'}],
 ['rocker','Schalten','Wippschalter','Button','BOOL · Umschalten mit optionaler Rückmeldung',{design:'Wippschalter'}],
 ['push','Schalten','Drucktaster','PushSwitch','BOOL · Drücken setzt, Loslassen nimmt zurück.',{design:'Drucktaster'}],
 ['lit','Schalten','Leuchttaster','PushSwitch','BOOL · Tastbefehl und separate Statusleuchte.',{design:'Leuchttaster'}],
 ['lamp','Anzeigen','Signallampe','SignalLamp','BOOL · Ein, Aus und unbekannter Zustand.',{}],
 ['numeric','Anzeigen','Digitalanzeige','DigitalDisplay','Zahl · Messwert und Einheit.',{}],
 ['speed','Messinstrumente','Tachometer','Gauge','Zahl · Zeiger, Skala und Grenzbereiche.',{arc:270}],
 ['half','Messinstrumente','Halbkreis','Gauge','Zahl · Halbrunde Skala mit Farbzonen.',{arc:180}],
 ['bar','Messinstrumente','Balkenanzeige','Meter360','Zahl · Horizontale Anzeige von Minimum bis Maximum.',{}],
 ['level','Messinstrumente','Füllstand','Level','Zahl · Vertikale Anzeige von Minimum bis Maximum.',{}],
 ['temperature','Gebäude','Temperatur','DigitalDisplay','Zahl · Temperatur in °C.',{unit:'°C',precision:1}],
 ['messages','Daten','Meldungstabelle','Table','Array · Text, Zeitpunkt und optionale SPS-Farbwerte.',{columns:'sZeitstempel,sMeldTxt',rowTextColor:'nColor',colorColumn:'sMeldTxt'}],
 ['drawer','Navigation','Klapppanel','Drawer','Unterseite öffnen, einklappen oder per Wischgeste schließen.',{}]
].map(([id,category,name,kind,help,config])=>({id,category,name,kind,help,config,version:'1.0.0'}))

const numericFields=new Set(['min','max','precision','arc','warnAt','alarmAt'])
const textFields=new Set(['unit','design','columns','rowTextColor','rowBackground','colorColumn'])
export function readWidget(raw){
 if(!raw||raw.schema!==1||!widgets.some(widget=>widget.kind===raw.kind)||
    typeof raw.name!=='string'||!raw.name.trim()||raw.name.length>80||
    !/^[a-z0-9][a-z0-9-]{0,62}$/.test(raw.id)||!/^\d{1,5}\.\d{1,5}\.\d{1,5}$/.test(raw.version)){
  throw Error('Ein Werkzeug mit Schema 1, ID, Name, Version und unterstütztem Elementtyp erwartet.')
 }
 if(raw.config!=null&&(typeof raw.config!=='object'||Array.isArray(raw.config)))throw Error('Werkzeug-Eigenschaften prüfen.')
 const config={}
 for(const [key,value] of Object.entries(raw.config||{})){
  const validNumber=numericFields.has(key)&&Number.isFinite(value)
  const validText=textFields.has(key)&&typeof value==='string'&&value.length<=160
  if(!(validNumber||validText))throw Error('Unbekannte oder ungültige Eigenschaft · '+key)
  config[key]=value
 }
 if(config.min!=null&&config.max!=null&&config.max<=config.min)throw Error('Maximum muss größer als Minimum sein.')
 return {id:raw.id,name:raw.name.trim(),version:raw.version,kind:raw.kind,category:'Importiert',
  group:typeof raw.category==='string'?raw.category.slice(0,40):'',help:typeof raw.help==='string'?raw.help.slice(0,400):'',config}
}

export function measurement(value,item){
 const lo=Number.isFinite(item.min)?item.min:0
 const hi=Number.isFinite(item.max)&&item.max>lo?item.max:lo+100
 const precision=Math.max(0,Math.min(6,item.precision??1))
 const available=Number.isFinite(value)
 const ratio=available?Math.max(0,Math.min(1,(value-lo)/(hi-lo))):0
 const label=(available?value.toFixed(precision):'—')+(item.unit?' '+item.unit:'')
 return {lo,hi,available,ratio,label}
}

export function drawGauge(canvas,item,value,target,theme){
 const {lo,hi,available,ratio}=measurement(value,item)
 const ctx=canvas.getContext('2d')
 const angle=item.arc===180?Math.PI:Math.PI*1.5
 const start=-Math.PI/2-angle/2
 const x=150,y=item.arc===180?126:142,r=99
 canvas.width=300;canvas.height=item.arc===180?150:230
 const paint=(from,to,color,width=14)=>{
  if(to<=from)return
  ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=width
  ctx.arc(x,y,r,start+from*angle,start+to*angle);ctx.stroke()
 }
 const fraction=v=>Math.max(0,Math.min(1,(v-lo)/(hi-lo)))
 const warning=Number.isFinite(item.warnAt)?fraction(item.warnAt):1
 const alarm=Number.isFinite(item.alarmAt)?Math.max(warning===1?0:warning,fraction(item.alarmAt)):1
 const normal=Math.min(warning,alarm)
 paint(0,normal,theme==='Retro'?'#3d7158':'#23836b')
 paint(normal,alarm,'#e1a62a')
 paint(alarm,1,'#be3d3d')
 ctx.strokeStyle='#34495c';ctx.fillStyle='#24384a';ctx.font='14px sans-serif'
 ctx.textAlign='center';ctx.textBaseline='middle'
 for(let i=0;i<=10;i++){
  const a=start+angle*i/10
  const c=Math.cos(a),s=Math.sin(a)
  ctx.beginPath();ctx.lineWidth=i%5?1:2
  ctx.moveTo(x+c*(r-10),y+s*(r-10));ctx.lineTo(x+c*(r-19),y+s*(r-19));ctx.stroke()
  if(i%5===0)ctx.fillText(String(Number((lo+(hi-lo)*i/10).toFixed(2))),x+c*(r-34),y+s*(r-34))
 }
 if(Number.isFinite(target))paint(fraction(target)-.008,fraction(target)+.008,'#2958b3',20)
 if(available){
  const needle=start+angle*ratio
  ctx.lineWidth=4;ctx.strokeStyle=theme==='Retro'?'#a44731':'#1f3a55'
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+Math.cos(needle)*(r-15),y+Math.sin(needle)*(r-15));ctx.stroke()
  ctx.beginPath();ctx.arc(x,y,6,0,Math.PI*2);ctx.fill()
 }
}
