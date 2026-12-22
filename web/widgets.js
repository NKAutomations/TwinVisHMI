export const themes=['Modern','Classic','Retro']
export const widgets=[
 ['rotary','Schalten','Drehschalter','RotarySwitch','BOOL · Befehl und optionale Rückmeldung',{design:'Drehschalter'}],
 ['rocker','Schalten','Wippschalter','Button','BOOL · Umschalten mit optionaler Rückmeldung',{design:'Wippschalter'}],
 ['push','Schalten','Drucktaster','PushSwitch','BOOL · Drücken setzt, Loslassen nimmt zurück.',{design:'Drucktaster'}],
 ['lit','Schalten','Leuchttaster','PushSwitch','BOOL · Tastbefehl und separate Statusleuchte.',{design:'Leuchttaster'}],
 ['lamp','Anzeigen','Signallampe','SignalLamp','BOOL · Ein, Aus und unbekannter Zustand.',{}],
 ['state','Anzeigen','Statusfeld','StatusField','BOOL oder ENUM · Text und Symbol für den aktuellen Zustand.',{}],
 ['numeric','Anzeigen','Digitalanzeige','DigitalDisplay','Zahl · Messwert und Einheit.',{}],
 ['speed','Messinstrumente','Tachometer','Gauge','Zahl · Zeiger, Farbzonen und Sollwert.',{arc:270,zones:[{from:75,color:'#e1a62a'},{from:90,color:'#be3d3d'}]}],
 ['half','Messinstrumente','Halbkreis','Gauge','Zahl · Halbrunde Skala mit Farbzonen und Sollwert.',{arc:180,zones:[{from:75,color:'#e1a62a'},{from:90,color:'#be3d3d'}]}],
 ['bar','Messinstrumente','Balkenanzeige','BarGauge','Zahl · Horizontale Skala mit Farbzonen und Sollwert.',{zones:[{from:75,color:'#e1a62a'},{from:90,color:'#be3d3d'}]}],
 ['level','Messinstrumente','Füllstand','Level','Zahl · Vertikale Skala mit Farbzonen und Sollwert.',{zones:[{from:75,color:'#e1a62a'},{from:90,color:'#be3d3d'}]}],
 ['temperature','Gebäude','Thermostat','Thermostat','Temperatur mit optionalem Sollwert und Rückmeldungen für Fehler, Boost und Antrieb.',{unit:'°C',precision:1}],
 ['blind','Gebäude','Jalousie','Blind','Optionale Position, Fahrt und Fehler. Separate BOOL-Impulse für Auf, Ab und Stopp.',{}],
 ['messages','Daten','Meldungstabelle','Table','Array · Text, Zeitpunkt und optionale SPS-Farbwerte.',{columns:'sZeitstempel,sMeldTxt',rowBackground:'nColor',colorColumn:'sMeldTxt'}],
 ['log','Daten','Logtabelle','Table','Array · Meldungstext mit Text- und Hintergrundfarbe aus der SPS.',{columns:'sText',rowTextColor:'dwTextColor',rowBackground:'dwBackgroundColor',colorColumn:'sText'}],
 ['trend','Daten','Trend','Trend','Numerischer Live-Wert mit Zeitfenster und Messlücken.',{durationSeconds:60}],
 ['drawer','Navigation','Klapppanel','Drawer','Unterseite öffnen, einklappen oder per Wischgeste schließen.',{}],
 ['tabs','Navigation','Register','TabControl','Mehrere Unterseiten mit eigenen Schnittstellen in einem Element anzeigen.',{}],
 ['page-menu','Navigation','Seitenmenü','PageMenu','Beschriftete Schaltflächen öffnen andere Seiten der HMI.',{}]
].map(([id,category,name,kind,help,config])=>({id,category,name,kind,help,config,version:'1.0.0'}))

// Standard pages use the same ports and elements as user-created frames.
function deviceTemplate(id,name,help,definitions,items){
 const ports=definitions.map(([name,type,direction='IN_OUT'])=>({name,type,direction,dims:[]}))
 const elements=items.map(([kind,text,bind,options],index)=>({
  kind,text,bind,size:18,x:12,y:12+index*68,w:316,h:56,...options
 }))
 widgets.push({id,name,help,category:'Gerätebausteine',kind:'Frame',version:'1.0.0',config:{},
  component:{width:340,height:12+items.length*68,ports,items:elements}})
}
deviceTemplate('device-feedback','Schalter mit Rückmeldung','Befehl, Istwert und Fehler separat verbinden.',
 [['Command','BOOL'],['Feedback','BOOL','INPUT'],['Fault','BOOL','INPUT']],
 [['Button','Schalten','Command',{event:'Umschalten',feedback:'Feedback',design:'Wippschalter'}],
  ['SignalLamp','Betrieb','Feedback'],['StatusField','Störung','Fault',{feedbackOn:'Störung',feedbackOff:'Bereit'}]])
deviceTemplate('device-time','Schaltzeit','Stunde und Minute als INT, Freigabe als BOOL. Für jedes Zeitprofil wiederverwenden.',
 [['Hour','INT'],['Minute','INT'],['Enabled','BOOL']],
 [['Textfield','Stunde','Hour',{event:'Eingabe',min:0,max:23}],
  ['Textfield','Minute','Minute',{event:'Eingabe',min:0,max:59}],
  ['Checkbox','Aktiv','Enabled',{event:'Umschalten'}]])
deviceTemplate('device-press','Taster mit Status','Tastbefehl und unabhängige Rückmeldung verbinden.',
 [['Command','BOOL'],['Feedback','BOOL','INPUT']],
 [['PushSwitch','Tasten','Command',{event:'Tasten',design:'Drucktaster'}],['SignalLamp','Rückmeldung','Feedback']])

const numericFields=new Set(['min','max','precision','arc','warnAt','alarmAt','targetSetpoint','durationSeconds','setpointMin','setpointMax','setpointStep'])
const textFields=new Set(['unit','design','columns','rowTextColor','rowBackground','colorColumn','statusLabels','handlePosition'])
const hexColor=value=>typeof value==='string'&&/^#[a-f0-9]{6}$/i.test(value)
export const MAX_ZONES=12
export function readWidget(raw){
 if(raw?.schema===2)return readComponent(raw)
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
  const validColor=(['zoneColor','fill','stroke','color'].includes(key)||
   raw.kind==='SignalLamp'&&['lampOn','lampOff','lampUnknown'].includes(key))&&hexColor(value)
  const caption=key==='showControlLabel'&&typeof value==='boolean'||
   key==='captionPosition'&&['Automatisch','Oben','Unten','Links','Rechts'].includes(value)||
   key==='align'&&['left','center','right'].includes(value)
  const validZones=key==='zones'&&Array.isArray(value)&&value.length<=MAX_ZONES&&
   value.every(zone=>zone&&Number.isFinite(zone.from)&&hexColor(zone.color))&&new Set(value.map(zone=>zone.from)).size===value.length
  if(!(validNumber||validText||validColor||validZones||caption))throw Error('Unbekannte oder ungültige Eigenschaft · '+key)
  config[key]=value
 }
 if(config.min!=null&&config.max!=null&&config.max<=config.min)throw Error('Maximum muss größer als Minimum sein.')
 return {id:raw.id,name:raw.name.trim(),version:raw.version,kind:raw.kind,category:'Importiert',
  group:typeof raw.category==='string'?raw.category.slice(0,40):'',help:typeof raw.help==='string'?raw.help.slice(0,400):'',config}
}

function readComponent(raw){
 const {id,version,name,component}=raw
 if(typeof id!=='string'||typeof version!=='string'||
    !/^[a-z0-9][a-z0-9-]{0,62}$/.test(id)||
    !/^\d{1,5}\.\d{1,5}\.\d{1,5}$/.test(version||'')||
    typeof name!=='string'||!name.trim()||name.length>80||!component){
  throw Error('Name, ID, Version und Komponente werden benötigt.')
 }
 const {width,height,parameters,elements}=component
 const dimension=value=>Number.isInteger(value)&&value>=1&&value<=4096
 const identifier=/^[A-Za-z_]\w{0,62}$/
 if(!dimension(width)||!dimension(height)||!Array.isArray(parameters)||parameters.length>32||
    !Array.isArray(elements)||!elements.length||elements.length>100)throw Error('Größe oder Inhalt der Komponente prüfen.')
 const declared=new Set()
 const ports=parameters.map(param=>{
  if(!param||!identifier.test(param.name||'')||!identifier.test(param.type||'')||
     !['INPUT','IN_OUT'].includes(param.direction)||declared.has(param.name.toLowerCase())){
   throw Error('Ungültiger oder doppelter Schnittstellenparameter.')
  }
  declared.add(param.name.toLowerCase())
  return {name:param.name,type:param.type,direction:param.direction,dims:[]}
 })
 const supported=['Label','Rectangle','Button','SignalLamp','StatusField','DigitalDisplay','Gauge','BarGauge','Level']
 const items=elements.map(item=>{
  if(!item||!supported.includes(item.kind)||
     !Number.isInteger(item.x)||item.x<0||!Number.isInteger(item.y)||item.y<0||
     !dimension(item.w)||!dimension(item.h)||item.x+item.w>width||item.y+item.h>height||
     typeof item.text!=='string'||item.text.length>160)throw Error('Elementtyp, Text oder Maße prüfen.')
  const bind=item.bind??''
  if(typeof bind!=='string'||(bind&&(!/^[A-Za-z_]\w*(?:\.[A-Za-z_]\w*)*$/.test(bind)||!declared.has(bind.split('.')[0].toLowerCase())))){
   throw Error('Komponentenbindungen müssen auf einen Schnittstellenparameter zeigen.')
  }
  const {kind,x,y,w,h,text}=item
  return {kind,x,y,w,h,text,bind,size:18,targets:[],args:{}}
 })
 return {id,version,name:name.trim(),kind:'Frame',category:'Importiert',group:typeof raw.category==='string'?raw.category.slice(0,40):'',
  help:typeof raw.help==='string'?raw.help.slice(0,400):'',config:{},component:{width,height,ports,items}}
}

export function measurement(value,item){
 const lo=Number.isFinite(item.min)?item.min:0
 const maximum=Number.isFinite(item.max)?item.max:100
 const hi=maximum>lo?maximum:lo+100
 const precision=Number.isFinite(item.precision)?Math.floor(Math.max(0,Math.min(6,item.precision))):1
 const available=Number.isFinite(value)
 const ratio=available?fractionOfScale(value,lo,hi):0
 const label=(available?value.toFixed(precision):'—')+(item.unit?' '+item.unit:'')
 const range=available?(value<lo?'below':value>hi?'above':'within'):'missing'
 return {lo,hi,available,ratio,label,range}
}
function fractionOfScale(value,lo,hi){
 if(value<=lo)return 0
 if(value>=hi)return 1
 const width=hi-lo
 return Number.isFinite(width)?(value-lo)/width:(value/2-lo/2)/(hi/2-lo/2)
}

export function configuredZones(item){
 if(Array.isArray(item.zones))return item.zones
 return [[item.warnAt,'#e1a62a'],[item.alarmAt,'#be3d3d']]
  .filter(([from])=>Number.isFinite(from)).map(([from,color])=>({from,color}))
}

export function instrumentScale(item,value,target,theme){
 const current=measurement(value,item)
 const {lo,hi}=current
 const fraction=v=>fractionOfScale(v,lo,hi)
 const colors=new Map([[lo,hexColor(item.zoneColor)?item.zoneColor:theme==='Retro'?'#3d7158':'#23836b']])
 const configured=configuredZones(item).slice(0,MAX_ZONES)
  .filter(zone=>zone&&Number.isFinite(zone.from)&&zone.from<hi&&hexColor(zone.color))
  .sort((a,b)=>a.from-b.from)
 for(const zone of configured){
  colors.set(Math.max(lo,zone.from),zone.color)
 }
 const stops=[...colors].sort(([start],[next])=>start-next)
 const zones=stops.map(([start,color],index)=>({from:fraction(start),to:fraction(stops[index+1]?.[0]??hi),color}))
 return {current,target:measurement(target,item),zones}
}

export function drawGauge(canvas,item,value,target,theme){
 const scale=instrumentScale(item,value,target,theme)
 const {lo,hi,available,ratio}=scale.current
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
 for(const zone of scale.zones)paint(zone.from,zone.to,zone.color)
 ctx.strokeStyle='#34495c';ctx.fillStyle='#24384a';ctx.font='14px sans-serif'
 ctx.textAlign='center';ctx.textBaseline='middle'
 for(let i=0;i<=10;i++){
  const a=start+angle*i/10
  const c=Math.cos(a),s=Math.sin(a)
  ctx.beginPath();ctx.lineWidth=i%5?1:2
  ctx.moveTo(x+c*(r-10),y+s*(r-10));ctx.lineTo(x+c*(r-19),y+s*(r-19));ctx.stroke()
  if(i%5===0){
   const fraction=i/10
   const label=Number((lo*(1-fraction)+hi*fraction).toFixed(2))
   ctx.fillText(String(label),x+c*(r-34),y+s*(r-34))
  }
 }
 if(scale.target.available){
  const n=scale.target.ratio
  paint(Math.max(0,n-.008),Math.min(1,n+.008),'#2958b3',23)
 }
 if(available){
  const needle=start+angle*ratio
  ctx.lineWidth=4;ctx.strokeStyle=theme==='Retro'?'#a44731':'#1f3a55'
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+Math.cos(needle)*(r-15),y+Math.sin(needle)*(r-15));ctx.stroke()
  ctx.beginPath();ctx.arc(x,y,6,0,Math.PI*2);ctx.fill()
 }
}
