import {themes,widgets,readWidget,measurement,drawGauge,instrumentScale,configuredZones,MAX_ZONES} from './widgets.js'

const $=id=>document.getElementById(id)
function el(p,tag,t='',cls=''){
 const e=document.createElement(tag);e.className=cls;e.textContent=t;p.append(e);return e
}
const btn=(p,t,f,c)=>Object.assign(el(p,'button',t,c),{onclick:f})
const status=t=>$('status').textContent=t
const query=new URLSearchParams(location.search)
const project=query.get('project')||'homeautomation'
const production=location.pathname==='/runtime'
const preview=production||location.pathname==='/run',draft=!production&&preview&&query.has('draft')
const published=production||preview&&query.has('published'),kiosk=production||published&&query.has('kiosk')
function url(path,flags={}){
 const params=new URLSearchParams(flags)
 if(project!=='homeautomation')params.set('project',project)
 return path+(params.size?'?'+params:'')
}
async function request(path,body,scoped=true){
 const response=await fetch(scoped?url(path):path,body===undefined?undefined:{
  method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)
 })
 const result=await response.json()
 if(!response.ok)throw Error(result.error||'Anfrage fehlgeschlagen')
 return result
}
const [base,db,changes,release,profile]=await Promise.all([
 request('/project.json'),request('/types.json'),request('/changes.json'),
 published?request('/published.json').catch(error=>({error:error.message})):null,
 preview?null:request('/local-profile').catch(()=>null)
])
if(release?.error){
 document.querySelector('main').textContent=release.error
 throw Error(release.error)
}
const values=new Map(),undos=[]
const offlineTypes=new Map((db.roots||[]).map(root=>[root[0].toLowerCase(),root]))
const draftKey='twinvis.draft.'+project,targetKey='twinvis.target.'+project,adsKey='twinvis.ads.'+project
let pages=release?.pages||(draft&&sessionStorage.getItem(draftKey)?JSON.parse(sessionStorage.getItem(draftKey)):changes.pages||structuredClone(base))
const settings=release?.settings||(draft?JSON.parse(sessionStorage.getItem(draftKey+'.settings')||'{}'):changes.settings)||{}
const library=()=>[...widgets,...(settings.tools||[])]
const referencePages=new Set(project==='homeautomation'&&base.some(p=>p.name==='MASTER_VISU')?base.map(p=>p.name):[])
const legacyPresentation=p=>p?.legacyPresentation===true||referencePages.has(p?.name)
let page=pages.find(p=>p.name===decodeURIComponent(location.hash.slice(1)))||pages.find(p=>p.name===(release?.start||'Vis_EGGrundriss'))||pages[0]
let revision=changes.revision||0,selected,target=false,bindKey='bind',scale
if(pages.some(legacyPresentation))for(let n=1;n<=12;n++)values.set('GVL_Visu.fbVisuPage['+n+'].Q_stVisuPageButton.sText','Demo '+n)
const icons={
 projects:'M3 6h7l2 2h9v12H3z M5 6V3h8l2 3h4v2',
 types:'M12 2l9 5v10l-9 5-9-5V7z M3 7l9 5 9-5 M12 12v10',
 plug:'M8 3v5m8-5v5M6 8h12v3a6 6 0 01-6 6 6 6 0 01-6-6z M12 17v4',
 pages:'M5 3h10l4 4v14H5z M14 3v6h5 M8 13h8 M8 17h6',
 tree:'M3 3h7v5H3z M14 10h7v5h-7z M14 18h7v4h-7z M6 8v12h8 M6 12h8',
 layers:'M2 7l10-5 10 5-10 5z M2 12l10 5 10-5 M2 17l10 5 10-5',
 tools:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
 save:'M4 3h13l4 4v14H4z M8 3v6h8V3 M8 21v-8h9v8',play:'M6 3l14 9-14 9z',
 undo:'M9 5l-6 6 6 6 M3 11h11q7 0 7 8',redo:'M15 5l6 6-6 6 M21 11H10q-7 0-7 8',
 pointer:'M4 3l16 10-7 1 4 6-3 2-4-7-5 5z',pan:'M6 12V6a2 2 0 014 0v5-8a2 2 0 014 0v8-6a2 2 0 014 0v7-3a2 2 0 014 0v7a7 7 0 01-7 7H9l-7-9q0-4 4-2z',
 grid:'M8 3v18 M16 3v18 M3 8h18 M3 16h18',panels:'M2 4h20v16H2z M8 4v16 M16 4v16',
 panel:'M2 4h20v16H2z M15 4v16',focus:'M3 9V3h6 M15 3h6v6 M21 15v6h-6 M9 21H3v-6',
 plus:'M4 12h16 M12 4v16',minus:'M4 12h16',close:'M6 6l12 12 M18 6L6 18',float:'M12 3h9v9 M21 3L11 13 M9 5H3v16h16v-6',
 clock:'M3 12a9 9 0 109-9 9 9 0 00-8 5 M3 3v6h6 M12 7v5l4 3'
}
function icon(b,k){
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),p=document.createElementNS(ns,'path')
 for(const [a,v] of Object.entries({viewBox:'0 0 24 24',width:b.closest('#rail')?19:16,height:b.closest('#rail')?19:16,fill:'none',stroke:'currentColor','stroke-width':1.7,'stroke-linecap':'round','stroke-linejoin':'round'}))svg.setAttribute(a,v)
 p.setAttribute('d',icons[k]);svg.append(p);b.prepend(svg)
 if(b.title)b.setAttribute('aria-label',b.title)
}
document.querySelectorAll('[data-icon]').forEach(b=>icon(b,b.dataset.icon))
const body=document.body,desk=$('desk'),canvas=$('canvas'),redos=[],selection=new Set(),tabs=[]
let offline=db.roots
const kinds={Label:'Text',Rectangle:'Rechteck',Button:'Schaltfläche',Checkbox:'Kontrollkästchen',Table:'Tabelle',Frame:'Frame',Ellipse:'Ellipse',Textfield:'Textfeld',Slider:'Schieberegler',PushSwitch:'Taster',SpinControl:'Zahleneingabe',GroupBox:'Gruppe',Image:'Bild',Line:'Linie',ComboBoxInteger:'Auswahlliste',Meter360:'Messgerät'}
let pane='pages',manual=null,dragging=false,clipboard=[],dirty=false,space=false,live=null,watchPath='',liveValues=new Map(),bindObj=null
const saved=JSON.parse(localStorage.getItem('twinvis.layout')||'{}')
const layout=Object.assign({left:280,right:264,hideLeft:innerWidth<850,hideRight:innerWidth<700,floating:false},saved)
function arrange(){
 if(preview)return
 body.classList.toggle('noLeft',layout.hideLeft);body.classList.toggle('noRight',layout.hideRight);body.classList.toggle('floating',layout.floating)
 body.style.setProperty('--left',Math.min(layout.left,innerWidth*.4)+'px')
 body.style.setProperty('--right',Math.min(layout.right,innerWidth*.4)+'px')
 $('dock').classList.toggle('active',!layout.hideRight)
 for(const button of $('rail').querySelectorAll('button:not(#restore)'))button.setAttribute('aria-expanded',String(button.id===pane&&!layout.hideLeft))
 localStorage.setItem('twinvis.layout',JSON.stringify(layout))
}
function drag(e,move,done=()=>{}){
 e.preventDefault();e.stopPropagation()
 const startX=e.clientX,startY=e.clientY
 function track(m){move(m.clientX-startX,m.clientY-startY,m)}
 function end(){window.removeEventListener('pointermove',track);for(const t of ['pointerup','pointercancel','blur'])window.removeEventListener(t,end);done()}
 window.addEventListener('pointermove',track)
 for(const t of ['pointerup','pointercancel','blur'])window.addEventListener(t,end)
}
for(const side of ['Left','Right']){
 $('split'+side).onpointerdown=e=>{
 const k=side.toLowerCase(),w=$(k).offsetWidth
 drag(e,x=>{layout[k]=Math.max(180,Math.min(innerWidth*.4,w+(side==='Left'?x:-x)));arrange()})
 }
 $('close'+side).onclick=()=>{layout['hide'+side]=true;arrange()}
}
$('grip').onpointerdown=e=>{
 if(!layout.floating||e.target.closest('button'))return
 const b=$('right').getBoundingClientRect()
 drag(e,(x,y)=>Object.assign($('right').style,{left:Math.max(0,Math.min(innerWidth-b.width,b.left+x))+'px',top:Math.max(0,Math.min(innerHeight-48,b.top+y))+'px'}))
}
$('float').onclick=()=>{layout.floating=!layout.floating;$('right').removeAttribute('style');arrange()}
$('restore').onclick=()=>{Object.assign(layout,{left:280,right:264,hideLeft:false,hideRight:false,floating:false});$('right').removeAttribute('style');arrange();fit()}
$('dock').onclick=()=>{layout.hideRight=!layout.hideRight;arrange()}
$('focus').onclick=()=>{layout.hideLeft=layout.hideRight=!(layout.hideLeft&&layout.hideRight);arrange()}
function closeTabs(names){
 const remaining=tabs.filter(name=>!names.includes(name))
 tabs.splice(0,tabs.length,...remaining)
 if(tabs.length){
  if(tabs.includes(page.name))refreshTabs()
  else openPage(pages.find(candidate=>candidate.name===tabs.at(-1)))
  return
 }
 selection.clear();selected=null;bindObj=null
 $('tabs').replaceChildren()
 body.classList.add('workspaceClosed')
 $('emptyWorkspace').hidden=false
 $('inspector').replaceChildren()
 showPane('pages')
 status('Alle Reiter geschlossen')
}
$('browsePages').onclick=()=>showPane('pages')
$('createPage').onclick=()=>$('new').click()
$('tabActions').onchange=event=>{
 const choice=event.target.value
 event.target.selectedIndex=0
 if(choice==='all')closeTabs([...tabs])
 else if(choice==='others')closeTabs(tabs.filter(name=>name!==page.name))
 else if(choice==='right')closeTabs(tabs.slice(tabs.indexOf(page.name)+1))
 else if(choice.startsWith('page:'))openPage(pages.find(candidate=>candidate.name===choice.slice(5)))
}
function refreshTabs(){
 if(preview)return
 body.classList.remove('workspaceClosed')
 $('emptyWorkspace').hidden=true
 if(!tabs.includes(page.name))tabs.push(page.name)
 const menu=$('tabActions')
 menu.replaceChildren()
 for(const [text,value,disabled] of [['Reiter ('+tabs.length+')',''],['Alle schließen','all'],['Andere schließen','others',tabs.length<2],['Rechts schließen','right',tabs.at(-1)===page.name]]){
  const option=el(menu,'option',text)
  option.value=value;option.disabled=!!disabled
 }
 const choices=el(menu,'optgroup')
 choices.label='Seite öffnen'
 $('tabs').replaceChildren()
 for(const n of tabs){
  el(choices,'option',n).value='page:'+n
  const tab=el($('tabs'),'div','','pageTab'+(n===page.name?' currentTab':''))
  const b=btn(tab,'',()=>openPage(pages.find(p=>p.name===n)),n===page.name?'active':'')
  icon(b,'pages')
  el(b,'span',n,'tabTitle')
  b.title=n
  if(n===page.name)b.setAttribute('aria-current','page')
  const close=btn(tab,'×',()=>closeTabs([n]),'closeTab')
  close.title=n+' schließen'
  close.setAttribute('aria-label',close.title)
 }
 $('tabs').querySelector('.currentTab')?.scrollIntoView({block:'nearest',inline:'nearest'})
}
const expandedFolders=new Set()
function folderPath(value){
 return String(value||'').split(/[\\/]/).map(part=>part.trim()).filter(Boolean).join('/')
}
function pageFolder(p){
 if(p.folder!==undefined)return p.folder
 if(project!=='homeautomation'||!base.some(original=>original.name===p.name))return ''
 if(/^Vis_.*Grundriss/.test(p.name))return 'Grundrisse'
 if(/^Aufruf/.test(p.name))return 'Bedienseiten'
 return 'Frames und Komponenten'
}
function foldersFor(paths){
 const folders=new Set()
 for(const path of paths){
  let current=''
  for(const name of path.split('/').filter(Boolean)){
   current=current?current+'/'+name:name
   folders.add(current)
  }
 }
 return [...folders].sort((a,b)=>a.localeCompare(b))
}
function resourceTree(root,entries,query,scope,open){
 const paths=new Map([['',root]])
 for(const path of foldersFor([...entries.map(entry=>entry.folder),...(!query&&scope==='pages'?settings.pageFolders||[]:[])])){
  const parts=path.split('/'),label=parts.pop()
  const folder=el(paths.get(parts.join('/')),'details','','resourceFolder')
  el(folder,'summary',label)
  const key=scope+'/'+path
  folder.open=!!query||expandedFolders.has(key)
  folder.ontoggle=()=>{
   if(!query&&folder.isConnected){
    if(folder.open)expandedFolders.add(key)
    else expandedFolders.delete(key)
   }
  }
  paths.set(path,folder)
 }
 for(const entry of entries){
  const button=btn(paths.get(entry.folder),'',()=>open(entry),entry.active?'active':'')
  icon(button,entry.icon)
  el(button,'span',entry.name);button.title=entry.name
 }
}
function revealPage(){
 const folder=pageFolder(page)
 for(const path of foldersFor([folder]))expandedFolders.add('pages/'+path)
}
function showPath(){
 if(preview)return
 const bar=$('pathBar');bar.replaceChildren()
 const link=(name,action)=>{
  if(bar.childElementCount)el(bar,'span','›')
  const button=btn(bar,name,action);button.title=name
 }
 link('Seiten',()=>{revealPage();$('filter').value='';showPane('pages')})
 frameTrail.forEach((name,index)=>{
  const parent=pages.find(candidate=>candidate.name===name)
  if(parent)link(name,()=>openPage(parent,frameTrail.slice(0,index)))
 })
 let current=''
 for(const name of pageFolder(page).split('/').filter(Boolean)){
  current=current?current+'/'+name:name
  const path=current
  link(name,()=>{revealPage();showPane('pages');$('filter').value=path+'/';list()})
 }
 link(page.name,()=>{select(null);showPane('pages')})
 if(selected)link(selected.alias||selected.targets?.[0]||selected.text||kinds[selected.kind]||selected.kind,()=>showPane('pages'))
 bar.lastChild.setAttribute('aria-current','location')
 bar.scrollLeft=bar.scrollWidth
}
function select(i,extend=false){
 if(!extend)selection.clear()
 if(i){
  const members=i.groupId?page.items.filter(item=>item.groupId===i.groupId):[i]
  const remove=extend&&selection.has(i)
  for(const item of members)if(remove)selection.delete(item);else selection.add(item)
 }
 selected=[...selection].at(-1);bindKey='bind';bindObj=null
 inspect();handles()
 if(pane==='tree'||pane==='pages')list()
}
function snapshot(){
 rememberEdit([structuredClone(page),pages.indexOf(page),selected?.id])
}
function rememberEdit(entry){
 undos.push(entry)
 if(undos.length>70)undos.shift()
 redos.length=0;dirty=true;status('Ungespeicherte Änderungen')
}
function historyStep(from,to){
 if(!from.length)return
 const [old,i,focusId]=from.pop()
 if(i==='tableSelection'){
  to.push([{page:structuredClone(page),locals:structuredClone(localDefinitions())},i,focusId])
  const index=pages.findIndex(p=>p.name===old.page.name)
  if(index<0)return
  to[to.length-1][0].page=structuredClone(pages[index])
  pages[index]=old.page
  settings.localVariables=old.locals
  dirty=true;openPage(old.page);select(old.page.items.find(item=>item.id===focusId))
  return
 }
 if(i==='pages'){
  to.push([{pages:structuredClone(pages),folders:[...(settings.pageFolders||[])]},'pages',page.name])
  pages=old.pages;settings.pageFolders=old.folders;tabs.length=0;dirty=true
  openPage(pages.find(candidate=>candidate.name===focusId)||pages[0])
  return
 }
 if(i==='tools'){
  to.push([structuredClone(settings.tools||[]),i]);settings.tools=old
  dirty=true;list();return
 }
 if(i==='textLists'){
  to.push([structuredClone(settings.textLists||[]),i])
  settings.textLists=old
  dirty=true;list();draw();inspect();return
 }
 if(i==='localVariables'){
  to.push([structuredClone(localDefinitions()),i]);settings.localVariables=old
  dirty=true;list();draw();inspect();return
 }
 if(i==='theme'){
  to.push([settings.theme,'theme'])
  settings.theme=old
  dirty=true;applyTheme();draw();inspect();list()
  return
 }
 to.push([structuredClone(pages[i]),i,selected?.id||focusId])
 if(old)pages[i]=old
 else{const [gone]=pages.splice(i,1);tabs.splice(tabs.indexOf(gone.name),1)}
 dirty=true;openPage(old||pages[0]);if(old&&focusId)select(old.items.find(a=>a.id===focusId))
}
$('undo').onclick=()=>historyStep(undos,redos)
$('redo').onclick=()=>historyStep(redos,undos)
function rememberPages(){
 rememberEdit([{pages:structuredClone(pages),folders:[...(settings.pageFolders||[])]},'pages',page.name])
}
function changePageName(removePage=false){
 const current=page.name
 if(removePage&&pages.length===1)return
 const name=removePage?'':prompt('Seitenname',current)?.trim()
 if(removePage?!confirm('Seite „'+current+'“ löschen?'):!name||pages.some(p=>p.name===name))return
 rememberPages()
 for(const p of pages)for(const item of p.items){
  if(item.targets)item.targets=item.targets.map(target=>target===current?name:target)
  for(const entry of [...(item.tabs||[]),...(item.links||[])])if(entry.target===current)entry.target=name
  if(item.destination===current)item.destination=name
  for(const action of item.hmiActions||[])if(action.destination===current)action.destination=name
  for(const entry of item.actions||[])if(entry[0]==='Assign33'&&entry[1]===current)entry[1]=name
 }
 if(removePage)pages=pages.filter(p=>p!==page)
 else page.name=name
 tabs.length=0;openPage(removePage?pages[0]:page)
}
let frameTrail=[],frameScopes=[]
function finishPage(){
 desk.classList.remove('loadingValues')
}
function openPage(p,trail=[],scopes=frameScopes.slice(0,trail.length)){
 if(preview&&p!==page){activeDetail=null;floorFilter='';floorChosen=''}
 frameScopes=scopes
 frameTrail=trail
 const legacyTarget=legacyPresentation(p)&&{
  Aufruf_SmartJalousie:'AufrufSmarteFunktionen',
  Taster8FachAufruf:'AufrufTasterZuordnung'
 }[p.name]
 if(preview&&legacyTarget){
  const replacement=pages.find(candidate=>candidate.name===legacyTarget)
  if(replacement){
   document.querySelector('header select').value=replacement.name
   openPage(replacement)
   status(p.name+' · aktuelle Ansicht geöffnet')
   return
  }
 }
 const switching=live&&preview&&page!==p&&!liveFailure
 if(switching){
  pollGeneration++
  schedulePoll(0)
 }
 page=p;selection.clear();selected=null;bindObj=null;bindKey='bind';location.hash=p.name
 $('run').href=url(preview?'/':'/run')+location.hash
 revealPage();refreshTabs();fit();inspect();list()
 if(switching){
  const cached=[...displayPaths].every(key=>{
   const entry=recentValues.get(key)
   return entry&&entry.session===live.session&&Date.now()-entry.time<3000
  })
  if(cached)finishPage()
  else desk.classList.add('loadingValues')
 }
 status(p.name+' · '+p.w+' × '+p.h+' · '+p.items.length+' Elemente')
}
$('versions').onclick=async()=>{
 const dialog=$('history'),list=dialog.querySelector('section')
 list.replaceChildren()
 const versions=await fetch(url('/versions')).then(r=>r.json())
 const proposal=await fetch(url('/merge.json')).then(r=>r.json())
 if(proposal.sourceRevision===revision){
 const conflicts=proposal.conflicts
 if(conflicts.length)el(list,'pre','Manuelle Änderungen bleiben bei Konflikten erhalten.\n'+conflicts.join('\n'))
 btn(list,'Neuimport vergleichen · '+conflicts.length+' Konflikte',()=>{
 if(!confirm('Vorschlag als Entwurf laden? Der bisherige Stand bleibt bis zum Speichern erhalten.'))return
 pages=proposal.pages;dirty=merged=true;undos.length=redos.length=tabs.length=0;dialog.close();openPage(pages.find(p=>p.name===page.name)||pages[0])
 })
 }
 for(const n of [0,...versions])btn(list,n?'Version '+n+' laden':'Importstand laden',async()=>{
 if(!confirm('Arbeitsstand ersetzen? Erst beim Speichern entsteht eine neue Version.'))return
 merged=!n;pages=n?(await fetch(url('/versions/'+n+'.json')).then(r=>r.json())).pages:structuredClone(base)
 undos.length=redos.length=tabs.length=0;dirty=true;dialog.close();openPage(pages.find(p=>p.name===page.name)||pages[0])
 })
 dialog.showModal()
}
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}})
let saving
let networkEdited=false
function networkForm(){
 return {ip:$('lanIP').value.trim(),network:$('lanNetwork').value.trim(),port:$('lanPort').valueAsNumber,
  transport:$('lanTransport').value,login:$('lanLogin').value,ads:$('lanADS').checked,operate:$('lanOperate').checked}
}
async function saveProject(){
 if(saving)return saving
 $('save').disabled=true
 saving=(async()=>{
  try{
   const snapshot=JSON.stringify({revision:revision+1,pages,merged,settings})
   const response=await fetch(url('/changes.json'),{method:'POST',body:JSON.stringify({...JSON.parse(snapshot),localProfile:{
    net:$('net').value.trim(),port:Number($('port').value),operate:$('operate').checked,
    network:networkEdited?networkForm():null}})})
   if(!response.ok)throw Error(response.status===409?'Versionskonflikt · Speichern abgebrochen':(await response.json().catch(()=>({}))).error||'Speichern fehlgeschlagen')
   networkEdited=false
   dirty=snapshot!==JSON.stringify({revision:revision+1,pages,merged,settings})
   revision++;merged=false;status('Gespeichert · Version '+revision)
   if(live?.operationMode==='project'){
    try{
     const refreshed=await api('refresh')
     if(refreshed.session===live?.session){Object.assign(live,refreshed);rememberConnection();indicator();draw()}
    }catch(error){status('Gespeichert. ADS-Freigaben konnten nicht aktualisiert werden: '+error.message)}
   }
   return true
  }catch(error){status(error.message);return false}
 })()
 try{return await saving}finally{saving=null;$('save').disabled=false}
}
$('save').onclick=saveProject
if(preview){
 document.body.className=production?'preview production':kiosk?'preview kiosk':'preview';
 $('fullscreen').hidden=false
 if(kiosk)$('run').hidden=true
if(!db.roots)$('run').hidden=true;$('run').textContent='Editor'
 const s=el(document.querySelector('header div'),'select')
 pages.forEach(p=>el(s,'option',p.name));s.value=page.name
 s.onchange=()=>openPage(pages[s.selectedIndex])
 if(draft&&window.opener)$('run').onclick=e=>{e.preventDefault();window.close()}
}else $('run').onclick=e=>{
 e.preventDefault();if(!live)sessionStorage.removeItem(adsKey);sessionStorage.setItem(draftKey,JSON.stringify(pages));sessionStorage.setItem(draftKey+'.settings',JSON.stringify(settings));window.open(url('/run',{draft:'1'})+location.hash,'_blank')
}
$('new').onclick=()=>{
 const name=prompt('Seitenname')?.trim()
 if(!name||pages.some(p=>p.name===name))return
 dirty=true;redos.length=0;undos.push([null,pages.length]);pages.push({name,folder:pageFolder(page),w:1280,h:800,items:[]});openPage(pages.at(-1))
}
const controlDesigns={Drehschalter:'RotarySwitch',Wippschalter:'Button',Drucktaster:'PushSwitch',Leuchttaster:'PushSwitch'}
const instrumentKinds=['Gauge','BarGauge','Level']
Object.assign(kinds,{Polygon:'Polygon',Histogram:'Array-Verlauf',DipSwitch:'Kippschalter',Potentiometer360:'Potentiometer',RotarySwitch:'Drehschalter',Gauge:'Rundinstrument',SignalLamp:'Signallampe',StatusField:'Statusfeld',DigitalDisplay:'Digitalanzeige',BarGauge:'Balkenanzeige',Level:'Füllstand',Drawer:'Klapppanel',TabControl:'Register',PageMenu:'Seitenmenü',Thermostat:'Thermostat',Blind:'Jalousie',Trend:'Trend'})
function applyTheme(){
 document.body.dataset.theme=themes.includes(settings.theme)?settings.theme:'Modern'
 $('projectTheme').value=document.body.dataset.theme
}
function findComponentPage(preset){
 return pages.find(candidate=>candidate.toolPackage?.id===preset.id&&candidate.toolPackage?.version===preset.version)
}
function insertComponentPage(preset){
 const existing=findComponentPage(preset)
 if(existing)return existing
 const component=preset.component
 const stem=preset.name+' '+preset.version
 let name=stem,suffix=1
 while(pages.some(candidate=>candidate.name===name))name=stem+' ('+(++suffix)+')'
 const {width,height,ports,items}=component
 const componentPage={
  name,w:width,h:height,folder:'Komponenten',toolPackage:{id:preset.id,version:preset.version},
  interface:structuredClone(ports),
  interfaceSource:['INPUT','IN_OUT'].filter(direction=>ports.some(port=>port.direction===direction)).map(direction=>
   'VAR_'+direction+'\n'+ports.filter(port=>port.direction===direction).map(port=>'    '+port.name+' : '+port.type+';').join('\n')+'\nEND_VAR').join('\n'),
  items:items.map(item=>({...structuredClone(item),id:crypto.randomUUID()}))
 }
 pages.push(componentPage)
 return componentPage
}
function changeComponentVersion(item,current,tool){
 const oldPorts=pageInterface(current)
 const existing=findComponentPage(tool)
 const newPorts=existing?pageInterface(existing):tool.component.ports
 const signature=ports=>ports.map(port=>JSON.stringify([port.name,port.type,port.direction,port.dims||[]])).sort().join('|')
 if(signature(oldPorts)!==signature(newPorts)){
  status('Diese Version hat eine andere Schnittstelle. Neue Instanz einfügen und Parameter verbinden.')
  return
 }
 const nextItems=existing?.items||tool.component.items
 const currentKinds=current.items.map(element=>element.kind).join(', ')
 const nextKinds=nextItems.map(element=>element.kind).join(', ')
 const width=existing?.w??tool.component.width,height=existing?.h??tool.component.height
 if(!confirm(current.toolPackage.version+' → '+tool.version+'\n'+current.w+' × '+current.h+' → '+width+' × '+height+'\n'+currentKinds+' → '+nextKinds))return
 rememberPages()
 item.targets=[insertComponentPage(tool).name]
 item.toolVersion=tool.version
 inspect();draw();list()
}
function add(kind,x,y,preset=null,binding=''){
 if(body.classList.contains('workspaceClosed'))openPage(page)
 const kindSize={Histogram:[420,200],SignalLamp:[180,140],Gauge:[280,230],BarGauge:[300,104],Level:[170,265],Drawer:[360,250],TabControl:[480,300],Table:[420,300],Blind:[240,220],Thermostat:[260,145],Trend:[410,230],PageMenu:[280,180]}
 const [defaultWidth,defaultHeight]=kindSize[kind]||[220,60]
 const component=preset?.component
 let componentPage
 if(component&&!findComponentPage(preset))rememberPages()
 else snapshot()
 if(component)componentPage=insertComponentPage(preset)
 const w=Math.min(page.w,component?.width??defaultWidth),h=Math.min(page.h,component?.height??defaultHeight)
 const i={id:crypto.randomUUID(),kind,x:x??Math.round((page.w-w)/2),y:y??Math.round((page.h-h)/2),w,h,text:['Table','Frame','Image'].includes(kind)?'':kinds[kind],bind:'',size:18,targets:[],args:{},start:1,count:8,index:''}
 if(kind==='Histogram')Object.assign(i,{sampleCount:100,unit:''})
 if(kind==='DipSwitch')i.design='Wippschalter'
 if(kind==='Button'||kind==='Checkbox'||kind==='DipSwitch')i.event='Umschalten'
 if(kind==='TabControl')i.tabs=[]
 if(kind==='PageMenu')i.links=[]
 if(kind==='Polygon')i.points=[[50,0],[100,100],[0,100]]
 if(preset){
  Object.assign(i,structuredClone(preset.config))
  i.text=preset.name;i.toolVersion=preset.version
 }
 if(componentPage)i.targets=[componentPage.name]
 if(binding)i.bind=binding
 page.items.push(i);select(i);draw()
}
for(const [k,v] of Object.entries(kinds))el($('tool'),'option',v).value=k
$('add').onclick=()=>add($('tool').value)
const rootList=$('list')
const paneLabels={projects:'Projekte',pages:'Seiten',tools:'Werkzeuge',adsPane:'ADS-Verbindung',tree:'Variablen',types:'Datentypen',runtimePane:'Runtime'}
const settingsPanes=['projects','adsPane','types','runtimePane']
function showPane(k,toggle=false){
 if(toggle&&!layout.hideLeft&&pane===k){layout.hideLeft=true;arrange();return}
 if(pane!==k)$('filter').value=''
 pane=k;target=k==='tree';layout.hideLeft=false;arrange();list()
 if(k==='projects')void loadProjects()
 if(k==='adsPane'){indicator();monitor();void loadRoutes();void loadOperation()}
 if(k==='runtimePane'){renderReleasePicker();void loadRelease();if(!networkEdited)void updateNetwork()}
}
for(const k of Object.keys(paneLabels))$(k).onclick=()=>showPane(k,true)
const localDefinitions=()=>settings.localVariables||[]
const localReference=variable=>'$'+variable.id
const localDefinition=key=>localDefinitions().find(variable=>localReference(variable)===key)
function editLocalVariable(variable){
 const name=prompt('Name der HMI-Variable',variable?.name||'')?.trim()
 if(name===undefined)return
 if(!/^[A-Za-z_]\w*$/.test(name)||localDefinitions().some(entry=>entry!==variable&&entry.name.toLowerCase()===name.toLowerCase())){
  status('Eindeutigen Variablennamen ohne Leerzeichen eingeben');return
 }
 const type=prompt('Datentyp (BOOL, INT, DINT, REAL, STRING)',variable?.type||'INT')?.trim().toUpperCase()
 if(type===undefined)return
 if(!['BOOL','INT','DINT','REAL','STRING'].includes(type)){status('Datentyp prüfen');return}
 const input=prompt('Startwert',String(variable?.initial??(type==='STRING'?'':type==='BOOL'?false:0)))
 if(input===null)return
 let initial=input
 if(type==='BOOL'){
  if(!/^(true|false)$/i.test(input.trim())){status('BOOL erwartet TRUE oder FALSE');return}
  initial=input.trim().toLowerCase()==='true'
 }else if(type!=='STRING'){
  initial=Number(input)
  const bounds=type==='INT'?[-32768,32767]:[-2147483648,2147483647]
  if(!input.trim()||!Number.isFinite(initial)||(type!=='REAL'&&(!Number.isInteger(initial)||initial<bounds[0]||initial>bounds[1]))){
   status('Startwert passt nicht zum Datentyp');return
  }
 }
 const entry={id:variable?.id||'local_'+crypto.randomUUID().replaceAll('-',''),name,type,initial}
 rememberEdit([structuredClone(localDefinitions()),'localVariables'])
 settings.localVariables=[...localDefinitions().filter(item=>item!==variable),entry]
 list();draw()
}
function list(){
 if(preview)return
 const root=rootList,q=$('filter').value.toLowerCase();root.replaceChildren()
 for(const k of Object.keys(paneLabels))$(k).classList.toggle('active',pane===k)
 for(const k of settingsPanes)$(k+'Panel').hidden=pane!==k
 const isSettingsPane=settingsPanes.includes(pane)
 $('search').hidden=root.hidden=isSettingsPane
 $('new').hidden=pane!=='pages';$('paneTitle').textContent=paneLabels[pane]
 $('filter').placeholder=target?'Variable oder Typ …':paneLabels[pane]+' suchen …'
 if(pane==='types')renderDuts()
 if(isSettingsPane)return
 function item(name,f,active,k){
 const b=btn(root,'',f,active?'active':'');icon(b,k);el(b,'span',name);b.title=name;return b
 }
 if(pane==='pages'){
 btn(root,'Ordner anlegen',()=>{
  const folder=prompt('Ordnerpfad',pageFolder(page))?.split('/').map(part=>part.trim()).filter(Boolean).join('/')
  if(!folder||foldersFor([...pages.map(pageFolder),...(settings.pageFolders||[])]).includes(folder))return
  rememberPages();settings.pageFolders=[...(settings.pageFolders||[]),folder]
  for(const path of foldersFor([folder]))expandedFolders.add('pages/'+path)
  list()
 })
 btn(root,'Seite umbenennen',()=>changePageName())
 btn(root,'Seite löschen',()=>changePageName(true)).disabled=pages.length===1
 const entries=pages.map(p=>({name:p.name,folder:pageFolder(p),active:p===page,icon:pageInterface(p).length?'layers':'pages',page:p}))
 const filtered=entries.filter(entry=>(entry.folder+'/'+entry.name).toLowerCase().includes(q))
 const move=btn(root,'Seite in Ordner verschieben',()=>editFolder())
 icon(move,'projects')
 resourceTree(root,filtered,q,'pages',entry=>openPage(entry.page))
 if(!filtered.length)el(root,'p','Keine passenden Seiten.','fieldHint')
 el(root,'strong','Seiteninhalt · '+page.items.length,'group')
 for(const i of [...page.items].reverse()){
 const n=i.alias||i.targets?.[0]||i.text||kinds[i.kind]||i.id
 if((i.kind+n).toLowerCase().includes(q))item((i.locked?'🔒 ':'')+n,e=>{select(i,e.ctrlKey||e.shiftKey);draw()},selection.has(i),'layers')
 }return
 }
 if(pane==='tools'){
 const tools=library().filter(widget=>[widget.name,widget.category,widget.group,widget.kind,widget.help].join(' ').toLowerCase().includes(q))
 const grouped=new Map()
 for(const widget of tools){
  const key=widget.group?widget.category+' / '+widget.group:widget.category
  if(!grouped.has(key))grouped.set(key,[])
  grouped.get(key).push(widget)
 }
 for(const [category,entries] of grouped){
  const section=el(root,'details','','toolCategory')
  el(section,'summary',category)
  section.open=!!q||category==='Schalten'||category==='Messinstrumente'
  for(const entry of entries){
   const preset=btn(section,'',()=>add(entry.kind,undefined,undefined,entry),'preset')
   const sample=el(preset,'span','','toolSample')
   sample.setAttribute('aria-hidden','true')
   if(entry.kind==='Gauge'){
    drawGauge(el(sample,'canvas'),entry.config,65,undefined,document.body.dataset.theme)
   }else{
    const glyph={RotarySwitch:'◉',Button:'◩',PushSwitch:'⏺',SignalLamp:'●',DigitalDisplay:'42',
     Meter360:'▰',BarGauge:'▰',Level:'▥',Thermostat:'21°',Table:'▤',Drawer:'▾',TabControl:'▧',StatusField:'✓',Blind:'▥',Trend:'⌁',PageMenu:'☰'}
    sample.textContent=glyph[entry.kind]||'◇'
   }
   el(preset,'span',entry.name)
   preset.title=entry.help
   if(entry.config.design)preset.dataset.design=entry.config.design
   preset.draggable=true
   preset.ondragstart=e=>e.dataTransfer.setData('text/twinvis-widget',entry.id+'@'+entry.version)
   el(section,'p',entry.help,'toolHelp')
  }
 }
 if(q&&!tools.length&&!Object.entries(kinds).some(([k,v])=>(v+k).toLowerCase().includes(q))){
  el(root,'p','Keine passenden Werkzeuge.','fieldHint')
 }
 const basics=el(root,'details','','toolCategory')
 el(basics,'summary','Grundelemente');basics.open=!!q
 for(const [k,v] of Object.entries(kinds))if((v+k).toLowerCase().includes(q)){
  const b=btn(basics,v,()=>add(k));b.draggable=true;b.ondragstart=e=>e.dataTransfer.setData('text/twinvis',k)
 }
 const label=el(root,'label','Werkzeug importieren','toolImport')
 const input=el(label,'input')
 input.type='file';input.accept='.tvtool,.json,application/json'
 input.onchange=async()=>{
  try{
   const file=input.files[0]
   if(!file||file.size>128000)throw Error('Eine .tvtool-Datei bis 128 KB auswählen.')
   const tool=readWidget(JSON.parse(await file.text()))
   if(library().some(entry=>entry.id===tool.id&&entry.version===tool.version))throw Error('Diese Werkzeugversion ist bereits vorhanden.')
   if(tool.component){
    const builtin=new Set(['BOOL','INT','UINT','DINT','UDINT','REAL','LREAL','TIME','STRING','WSTRING'])
    const known=new Set([...builtin,...Object.keys(db.dut||{}),...Object.keys(db.types||{})].map(name=>name.toLowerCase()))
    const missing=tool.component.ports.find(port=>!known.has(port.type.toLowerCase()))
    if(missing)throw Error('Datentyp fehlt · '+missing.type)
    if(!confirm(tool.name+' '+tool.version+' · '+tool.component.items.length+' Elemente · '+tool.component.ports.length+' Parameter importieren?'))return
   }
   rememberEdit([structuredClone(settings.tools||[]),'tools'])
   settings.tools=[...(settings.tools||[]),tool]
   status(tool.name+' importiert · zum Übernehmen speichern')
   list();inspect()
  }catch(error){status(error.message)}
 }
 return
 }
 const locals=el(root,'section')
 el(locals,'div','HMI lokal','group')
 btn(locals,'HMI-Variable anlegen',()=>editLocalVariable())
 for(const variable of localDefinitions()){
  if(colorKeys.has(bindKey)&&bindObj===selected&&!colorType(typeShape(variable.type)))continue
  if(!variable.name.toLowerCase().includes(q))continue
  const row=el(locals,'div','','pair')
  btn(row,variable.name+' · '+variable.type,()=>choose(localReference(variable)))
  btn(row,variable.name+' bearbeiten',()=>editLocalVariable(variable))
  btn(locals,variable.name+' löschen',()=>{
   const ref=localReference(variable)
   const usages=pages.filter(candidate=>JSON.stringify(candidate).includes(ref)).map(candidate=>candidate.name)
   if(usages.length){status('Variable wird verwendet · '+usages.join(', '));return}
   if(!confirm(variable.name+' löschen?'))return
   rememberEdit([structuredClone(localDefinitions()),'localVariables'])
   settings.localVariables=localDefinitions().filter(item=>item!==variable)
   list();draw()
  })
 }
 if(!live&&!db.roots.length){
  el(root,'p','Verbinde eine SPS, um den Variablenbaum zu laden.','fieldHint')
  btn(root,'ADS-Verbindung öffnen',()=>showPane('adsPane'))
 }
 el(root,'div',(live?'ADS · ':'TMC · ')+db.roots.length+' Symbole'+(live?.catalog?' · '+live.catalog.count+' Online-Typen':''),'group')


 const groups=new Map()
 const aliases=new Map(Object.entries(db.aliases||{}).map(([k,v])=>['.'+v,k]))
 const reachable=new Map()
 function matches(type,depth=0,trail=new Set()){
 if(!q||depth>12||trail.has(type))return false
 if(reachable.has(type))return reachable.get(type)
 const next=new Set([...trail,type])
 const found=typeFields(type).some(([field,child])=>field.toLowerCase().includes(q)||child.toLowerCase().includes(q)||matches(child,depth+1,next))
 if(found)reachable.set(type,true)
 return found
 }
 const parameters=pageInterface(page).filter(param=>param.name.toLowerCase().includes(q)||param.type.toLowerCase().includes(q)||matches(param.type))
 if(parameters.length)branch(root,'Seitenschnittstelle · '+parameters.length,d=>parameters.forEach(param=>node(d,[param.name,param.type,param.dims],'')))
 for(const [original,type,dims] of db.roots){
 const name=aliases.get(original)||original
 if(![name,type].join(' ').toLowerCase().includes(q)&&!matches(type))continue
 const i=name.indexOf('.'),g=i>0?name.slice(0,i):'Globale Variablen'
 if(!groups.has(g))groups.set(g,[])
 const stored=offlineTypes.get(original.toLowerCase())
 if(colorKeys.has(bindKey)&&bindObj===selected){
  const shape=typeShape(type||stored?.[1])
  if(!shape.fields.length&&!colorType(shape))continue
 }
 groups.get(g).push([name.slice(i+1),type||stored?.[1],dims?.length?dims:stored?.[2]||[]])
 }
 for(const [g,fields] of [...groups].sort(([a],[b])=>a.localeCompare(b)))branch(root,g+' ('+fields.length+')',d=>fields.forEach(f=>node(d,f,g==='Globale Variablen'?'':g)))
}

$('filter').oninput=list
function choose(k){
 watchPath=k
 if(!selected){
 status(k+' · '+(live?'ADS beobachten':'Zuerst ein Element auswählen'))
 if(live)showPane('adsPane')
 return
 }
 if(selection.size>1)return status('Für eine Bindung ein einzelnes Element auswählen.')
 if(colorKeys.has(bindKey)&&bindObj===selected){
  const type=describePath(k,page)
  if(type.shape&&(!colorType(type.shape)||type.dims.length))return status('Eine Farbvariable vom Typ DWORD, DINT oder UDINT auswählen.')
 }
 snapshot();(bindObj||selected)[bindKey]=k
 if(selected.kind==='StatusField'&&bindKey==='bind'&&!selected.statusLabels){
  selected.statusLabels=statusMapText(describePath(k,page).shape?.enum)
 }
 draw();inspect();status(k)
}
function branch(p,t,fill){
 const d=el(p,'details');el(d,'summary',t)
 d.ontoggle=()=>{if(d.open&&d.childElementCount===1)fill(d)}
}
let typeIndex
function rebuildTypes(){
 const exact=new Map(),short=new Map()
 for(const catalog of [db.types,db.typeShapes,db.dut,live?.catalog?.types,live?.catalog?.typeShapes]){
  for(const [name,value] of Object.entries(catalog||{})){
   const id=name.toLowerCase(),suffix=id.split('.').at(-1)
   exact.set(id,Array.isArray(value)?{fields:value}:value)
   if(!short.has(suffix))short.set(suffix,new Set())
   short.get(suffix).add(id)
  }
 }
 typeIndex={exact,short}
 pathChecks.clear()
}
function typeEntry(type){
 if(!typeIndex)rebuildTypes()
 const id=String(type||'').toLowerCase(),matches=typeIndex.short.get(id.split('.').at(-1))
 const key=typeIndex.exact.has(id)?id:matches?.size===1?[...matches][0]:id
 return {key,definition:typeIndex.exact.get(key)}
}
function typeShape(type,seen=new Set()){
 const id=String(type||'').toLowerCase()
 if(seen.has(id))return {fields:[],dims:[],key:id}
 const next=new Set([...seen,id])
 const {key,definition}=typeEntry(type)
 if(!definition)return {fields:[],dims:[],key}
 if(definition.alias){
  const [base,dims]=definition.alias
  const resolved=typeShape(base,next)
  return {fields:resolved.fields,dims:[...dims,...resolved.dims],key:resolved.key,enum:definition.enum||resolved.enum}
 }
 const inherited=definition.base?typeShape(definition.base,next).fields:[]
 const result=new Map([...inherited,...(definition.fields||[])].map(field=>[field[0].toLowerCase(),field]))
 return {fields:[...result.values()],dims:[],key}
}
function typeFields(type){return typeShape(type).fields}
function statusMapText(members){
 return members?.map(([name,value])=>value+'='+name).join(', ')||''
}
function sourcePage(p){return base.find(original=>original.name===p.name)}
function pageInterface(p){return p?.interface??(p?sourcePage(p)?.interface:null)??[]}
function pageInterfaceSource(p){return p.interfaceSource??sourcePage(p)?.interfaceSource??'VAR_IN_OUT\n\nEND_VAR'}
function hasPathPrefix(path,head){
 return path===head||path.startsWith(head+'.')||path.startsWith(head+'[')
}
const pathChecks=new Map()
function describePath(expression,owner,depth=0){
 if(depth>4)return {error:'Indexausdruck zu tief verschachtelt.'}
 const text=expression.trim().replace(/^\./,'').toLowerCase()
 const params=pageInterface(owner)
 const candidates=[
  ...params.map(p=>({name:p.name,kind:p.type,dims:p.dims,input:p.direction==='INPUT',formal:true})),
  ...(db.roots||[]).map(([name,kind,dims])=>({name,kind,dims}))
 ]
 for(const [alias,original] of Object.entries(db.aliases||{})){
  const found=candidates.find(item=>item.name.replace(/^\./,'').toLowerCase()===original.toLowerCase())
  if(found)candidates.push({...found,name:alias})
 }
 const root=candidates.map(c=>({...c,head:c.name.replace(/^\./,'').toLowerCase()}))
  .filter(c=>hasPathPrefix(text,c.head)).sort((a,b)=>b.head.length-a.head.length||Number(!!b.formal)-Number(!!a.formal))[0]
 if(!root)return {error:'Variable oder Schnittstellenparameter nicht gefunden.'}
 let shape=typeShape(root.kind),dims=[...(root.dims||[]),...shape.dims],rest=text.slice(root.head.length)
 while(rest){
  const indices=rest.match(/^\[([^\]]+)\]/)
  if(indices){
   const parts=indices[1].split(',').map(p=>p.trim())
   if(!dims.length||parts.length>dims.length)return {error:'Arrayindizes passen nicht zum Typ.'}
   for(let j=0;j<parts.length;j++){
    const [lo,count]=dims[j],value=/^-?\d+$/.test(parts[j])?Number(parts[j]):db.constants?.[parts[j]]
    if(!Number.isFinite(value)){
     const token=parts[j]
     const index=token.startsWith('$')?localDefinitions().find(v=>localReference(v).toLowerCase()===token):null
     const info=index?{shape:{key:index.type},dims:[]}:describePath(token,owner,depth+1)
     if(info.error||info.dims.length||!/^([us]?int|u?dint|u?lint|usint)$/i.test(info.shape.key))return {error:'Ganzzahliger Index nicht nachweisbar · '+token}
    }
    if(Number.isFinite(value)&&(value<lo||value>=lo+count))return {error:'Arrayindex liegt außerhalb des Bereichs.'}
   }
   dims=dims.slice(parts.length);rest=rest.slice(indices[0].length);continue
  }
  const member=rest.match(/^\.([a-z_]\w*)/)
  if(!member||dims.length)return {error:'Vor dem Feld muss ein gültiges Arrayelement gewählt werden.'}
  const field=shape.fields.find(f=>f[0].toLowerCase()===member[1])
  if(!field)return {error:'Feld nicht im Typkatalog gefunden.'}
  shape=typeShape(field[1]);dims=[...(field[2]||[]),...shape.dims];rest=rest.slice(member[0].length)
 }
 return {shape,dims,input:root.input}
}
function checkFrameBinding(param,expression,owner){
 if(!expression?.trim())return {state:'unbound',text:'Noch nicht verbunden'}
 const cacheKey=JSON.stringify([owner?.name,pageInterface(owner),expression])
 let actual=pathChecks.get(cacheKey)
 if(!actual){
  if(pathChecks.size>4000)pathChecks.clear()
  actual=describePath(expression,owner)
  pathChecks.set(cacheKey,actual)
 }
 const expected=typeShape(param.type)
 if(actual.error)return {state:'unknown',text:actual.error}
 if(actual.input&&param.direction!=='INPUT')return {state:'invalid',text:'Ein Eingang kann keinen schreibbaren Parameter versorgen.'}
 const dimensions=[...(param.dims||[]),...expected.dims]
 if(JSON.stringify(dimensions)!==JSON.stringify(actual.dims))return {state:'invalid',text:'Arraygrenzen stimmen nicht überein.'}
 if(actual.shape.key!==expected.key)return {state:'invalid',text:'Typ passt nicht. Erwartet: '+iecType(param.type,param.dims)+'.'}
 return {state:'valid',text:'Typ und Arraygrenzen stimmen überein.'}
}
const inputBindings=Symbol('frame inputs')
function readOnlyPath(expression,scope){
 const key=String(expression||'').trim().match(/^([a-z_]\w*)/i)?.[1]?.toLowerCase()
 return !!key&&scope[inputBindings]?.has(key)
}
function frameArguments(child,bindings,parent,owner){
 const values=Object.fromEntries(Object.entries(bindings||{}).map(([name,value])=>[name,resolve(value,parent)]))
 const inputs=new Set()
 for(const param of pageInterface(child)){
  const key=Object.keys(values).find(name=>name.toLowerCase()===param.name.toLowerCase())||param.name
  const expression=bindings?.[key]
  const verdict=checkFrameBinding(param,expression,owner)
  if(!values[key]||verdict.state==='invalid')values[key]='!unbound!'
  if(param.direction==='INPUT'||readOnlyPath(expression,parent))inputs.add(param.name.toLowerCase())
 }
 values[inputBindings]=inputs
 return values
}
function colorType(shape){return ['dword','dint','udint'].includes(shape.key)&&!shape.enum}
function node(p,[name,type,declaredDims=[]],prefix){
 const path=prefix?prefix+'.'+name:name
 const shape=typeShape(type),fields=shape.fields,dims=[...declaredDims,...shape.dims]
 function leaf(box,n,k){
 if(fields.length)branch(box,n+' · '+type,d=>{if(!colorKeys.has(bindKey)||bindObj!==selected)btn(d,'↳ '+k,()=>choose(k));fields.forEach(f=>node(d,f,k))})
 else{
 if(colorKeys.has(bindKey)&&bindObj===selected&&!colorType(shape))return
 bindingDrag(btn(box,n+' · '+type,()=>choose(k)),k,type)
 }
 }
 function array(box,i,ix){
 const [lo,len]=dims[i]
 function range(b,a,end){
 if(end-a>100){
 const step=Math.ceil((end-a)/50)
 for(let j=a;j<end;j+=step)branch(b,j+' … '+(Math.min(j+step,end)-1),d=>range(d,j,Math.min(j+step,end)))
 }else for(let j=a;j<end;j++){
 const indices=[...ix,j],n='['+indices.join(',')+']'
 if(i+1<dims.length)branch(b,n,d=>array(d,i+1,indices))
 else leaf(b,n,path+n)
 }}
 range(box,lo,lo+len)
 }
 if(dims.length)branch(p,name+' ['+dims.map(([l,n])=>l+'..'+(l+n-1)).join(',')+']',d=>{if(!colorKeys.has(bindKey)||bindObj!==selected)bindingDrag(btn(d,'↳ '+path,()=>choose(path)),path,type);array(d,0,[])})
 else leaf(p,name,path)
}
function bindingDrag(button,path,type){
 button.title=path
 button.draggable=true
 button.ondragstart=e=>e.dataTransfer.setData('text/twinvis-binding',JSON.stringify({path,type}))
}
function resolve(path,args){
 let s=(path||'').trim().replace(/(?<![$.\w])\w+/g,k=>{const key=Object.keys(args).find(a=>a.toLowerCase()===k.toLowerCase());return key===undefined?k:args[key]})
 for(let i=0;i<8;i++){
 const next=s.replace(/\[([^\[\]]+)\]/g,(_,k)=>'['+(k.split(',').map(part=>{const token=part.trim();return db.constants?.[token.toLowerCase()]??valueAt(token)??token}).join(','))+']')
 if(next===s)break
 s=next
 }
 return s
}
const labels=['Erdgeschoss','Obergeschoss','Taster','Jalousien','Dimmer','Relais','Heizung','Aktoren','Funktionen','Smart','Parameter']
// Map imported defaults to editable properties. User overrides, including empty strings, win.
function applyReferenceDefaults(p){
 if(!legacyPresentation(p))return
 const floor=/^Vis_(EG|OG)Grundriss$/.test(p.name)
 if(p.name==='AufrufFunktionen'){
  p.cardGrid??=true;p.columns??=5;p.gridTop??=127;p.gridBottom??=177
 }
 for(const i of p.items){
  const child=i.targets?.[0],args=i.args||{}
  if(p.name==='AufrufFunktionen'&&child==='MASTER_VISU')i.fixedFrame??=true
  if(p.name==='FrameFktTaste'){
   if(i.kind==='Rectangle'){
    i.activeWhen??='stFunktionTaster.bFnkt'
    i.activeFill??='#ceefe2'
   }
   if(i.kind==='PushSwitch')i.design??='Drucktaster'
   if(i.kind==='RotarySwitch')i.design??='Drehschalter'
  }
  if(i.bind==='GVL_Visu.bQuitError')i.foldWithMenu??=true
  if(child==='JalousieBewegAnzeige'&&args.diActPos){
   i.frameView??='Position';i.positionPath??=args.diActPos
  }
  if(p.name==='MASTER_VISU'&&child==='VisuPageButton'){
   const n=Number(args.stVisuPageButton?.match(/\[(\d+)\]/)?.[1])
   i.frameView??='Navigation';i.navigationText??=labels[n-1]||''
   i.foldWithMenu??=true
  }
  if(!floor)continue
  if(/^BTN_(Licht|Dimm)_/.test(child)){
   const root=args.stLEDRelaisStatus||args.stLEDDimmStatus
   if(root){i.frameOn??=root+'.bStatusEin';i.frameFault??=root+'.bStatusError'}
  }
  if(/^BTN_Thermo_1(?:_2)?$/.test(child)){
   const root=args.stHeizkreisStatus
   i.frameView??='Temperatur'
   i.temperaturePath??=args.lrActTemp||(root?root+'.lrActTemp':'')
   if(root)for(const [name,field] of thermostatStates)i[name]??=root+'.'+field
  }
 }
}
if(pages.some(legacyPresentation))values.set('GVL_Visu.iAktrSelectRelais',1)
for(const p of pages)for(const i of p.items){
 if(i.index&&!i.index.startsWith('$')&&i.indexMode!=='ADS')values.set(i.index,i.start??1)
 if(legacyPresentation(p)&&/Ausblenden$/i.test(i.hidden))values.set(i.hidden,true)
}

const localPaths=new Set([...values.keys()].filter(k=>!k.startsWith('GVL_Visu.fbVisuPage')))
if(pages.some(legacyPresentation))localSet('GVL_Visu.iGlobalZeitschaltTagModeVisu',1)
if(pages.some(legacyPresentation))localSet('GVL_Visu.iGlobalRaumTagModeVisu',1)
let merged=false
let adsBusy=false,lastData=0,liveFailure='',liveToken=0,watchPending=false
const dialog=$('adsDialog')
async function api(op,payload={}){
 const r=await fetch(url('/ads/'+op),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({session:live?.session,...payload}),signal:AbortSignal.timeout(9000)})
 const result=await r.json()
 if(!r.ok)throw Error(result.error||'ADS-Fehler')
 return result
}
function indicator(){
 const b=$('connection')
 b.classList.toggle('online',!!live&&!liveFailure);b.classList.toggle('error',!!liveFailure)
 b.querySelector('em').textContent=liveFailure?'ADS · Fehler':live?'ADS · '+(live.operationMode?'Lesen & Schreiben':live.allowed.length?'Freigaben':'Lesen'):'Simulation'
 $('disconnect').disabled=!live;$('connect').disabled=!!live&&!liveFailure
 $('connect').textContent=$('operate').checked?'Lesen & Schreiben verbinden':'Nur lesend verbinden'
 $('net').disabled=$('port').disabled=!!live&&!liveFailure
 $('operate').disabled=!!live&&!liveFailure
 $('adsPane').classList.toggle('connected',!!live&&!liveFailure)
 $('browseVariables').hidden=!live||!!liveFailure
 if(live)$('message').textContent=live.target+' · '+live.roots.length+' Symbole'+(live.operationMode?' · '+Object.keys(live.operations||{}).length+' schreibbare Projektbindungen':'')+(live.catalog?' · '+live.catalog.count+' Online-Typen':live.catalogError?' · Online-Typkatalog nicht verfügbar':'')
 if(liveFailure)$('message').textContent=liveFailure
}
function monitor(){
 const w=$('watch');w.replaceChildren()
 if(live){
 const d=el(w,'details')
 el(d,'summary','Werte auf dieser Seite · '+displayPaths.size)
 for(const path of [...displayPaths].sort()){
 const b=btn(d,path,()=>{watchPath=path;monitor()})
 b.title=path
 el(b,'strong',String(liveValues.get(path)??'—'))
 }
 }
 if(!live||!watchPath)return
 el(w,'strong',watchPath);el(w,'p',String(liveValues.get(watchPath)??'—')).id='watched'
 if(canWrite(watchPath)){
  const input=el(w,'input')
  input.setAttribute('aria-label','Neuer ADS-Wert')
  input.placeholder='Neuer Wert'
  btn(w,'Wert schreiben',()=>{
   const current=liveValues.get(watchPath)
   if(current===undefined){status('ADS · Wert zuerst lesen');return}
   const value=typeof current==='string'?input.value:typeof current==='boolean'
    ?({"true":true,"false":false})[input.value.trim().toLowerCase()]
    :input.value.trim()?Number(input.value.trim().replace(',','.')):undefined
   if(value===undefined||typeof value==='number'&&!Number.isFinite(value)){
    status('ADS · Bitte einen Wert im passenden Format eingeben')
    return
   }
   void submitValue(watchPath,value)
  })
 }

}
$('connection').onclick=()=>{
 if(!offline)return
 if(selected?.bind)watchPath=resolve(selected.bind,page.previewArgs||{})
 if(!preview){showPane('adsPane');return}
 dialog.append($('adsSettings'));indicator();monitor();dialog.showModal();loadRoutes();loadOperation()
}
$('browseVariables').onclick=()=>showPane('tree')
function rememberConnection(){
 const {session,allowed,pulses,holds,operations,operationMode,target,version}=live
 sessionStorage.setItem(adsKey,JSON.stringify({session,allowed,pulses,holds,operations,operationMode,target,version}))
}
$('connect').onclick=async()=>{
 if(liveFailure){live=null;liveValues.clear();liveToken++;sessionStorage.removeItem(adsKey)}
 $('connect').disabled=true;$('message').textContent='Router und Symboltabelle werden geprüft …'
 try{
 if(!preview&&$('operate').checked&&dirty&&(!await saveProject()||dirty))throw Error('Bitte den Entwurf speichern und erneut verbinden.')
 const net=$('net').value.trim(),port=Number($('port').value)
 const found=await api('connect',{net,port,operate:$('operate').checked,includeTypes:!preview})
 live=found;liveFailure='';liveToken++;lastData=Date.now();db.roots=found.roots;rebuildTypes()
 localStorage.setItem(targetKey,JSON.stringify({net,port}))
 rememberConnection()
 list()
 draw();monitor()
 void poll()
 }catch(e){liveFailure=e.message}
 indicator()
}
$('disconnect').onclick=async()=>{
 try{await api('close')}catch{}
 liveToken++;live=null;liveFailure='';liveValues.clear();finishPage();db.roots=offline;rebuildTypes();sessionStorage.removeItem(adsKey)
 $('message').textContent='Getrennt · Simulation';monitor();indicator();list();draw()
}
const previousTarget=JSON.parse(localStorage.getItem(targetKey)||'null')
if(project!=='homeautomation')$('net').value=''
if(previousTarget){$('net').value=previousTarget.net;$('port').value=previousTarget.port}
if(!offline)$('connection').disabled=true
if(db.readonly){
 live={target:'LAN',allowed:[],roots:[],version:'–',operations:db.operations,operationMode:db.operationMode}
 lastData=Date.now()
}
if(!production&&preview&&(draft||published)&&offline&&sessionStorage.getItem(adsKey)){
 live={...JSON.parse(sessionStorage.getItem(adsKey)),roots:offline}
 lastData=Date.now()
}
indicator()
const symbolPattern=/^\.?[A-Za-z_]\w*(?:\[-?\d+(?:,-?\d+)*\]|\.\w+)*$/
const dependencies=new Set()
const tableDependencies=new Map()
function valueAt(key, observed=dependencies){
 if(!key)return undefined
 if(Object.prototype.hasOwnProperty.call(db.constants||{},key.toLowerCase()))return db.constants[key.toLowerCase()]
 if(key.startsWith('$'))return localDefinition(key)?values.get(key)??localDefinition(key).initial:undefined
 if(values.has(key)&&(!live||localPaths.has(key)))return values.get(key)
 if(live&&symbolPattern.test(key)){
 observed.add(key)
 if(liveValues.has(key))return liveValues.get(key)
 const cached=recentValues.get(key)
 if(cached&&cached.session===live.session&&Date.now()-cached.time<3000)return cached.value
 return undefined
 }
 return live?undefined:values.get(key)
}
function localSet(key,value){localPaths.add(key);values.set(key,value)}
const pendingWrites=new Set()
const operationMatchers=new WeakMap()
function writeMode(path){
 const rules=live.operations
 if(!rules)return
 const normalized=path.replace(/^\./,'').toLowerCase()
 const shape=normalized.replace(/\[[^\[\]]+\]/g,'[]')
 if(live.operationMode!=='project')return rules[normalized]||rules[shape]
 if(rules[normalized])return rules[normalized]
 if(!operationMatchers.has(rules)){
  const grouped=new Map()
  for(const [key,mode] of Object.entries(rules)){
   if(!key.includes('[]'))continue
   const group=key.replace(/\[[^\[\]]+\]/g,'[]')
   const source=key.replace(/[.\[\]]/g,'\\$&').replaceAll('\\[\\]','\\[-?\\d+(?:,-?\\d+)*\\]')
   if(!grouped.has(group))grouped.set(group,[])
   grouped.get(group).push([new RegExp('^'+source+'$'),mode])
  }
  operationMatchers.set(rules,grouped)
 }
 return operationMatchers.get(rules).get(shape)?.find(([matcher])=>matcher.test(normalized))?.[1]
}
function canWrite(key,operation='write'){
 if(!live)return true
 if(liveFailure)return false
 const mode=writeMode(key)
 if(mode==='function')return operation==='press'||operation==='toggle'
 const pulse=live.pulses?.includes(key)||mode==='pulse'
 const hold=live.holds?.includes(key)||mode==='hold'
 if(operation==='press')return !!hold
 if(operation==='pulse')return !!pulse
 return !pulse&&!hold&&(mode==='value'||live.allowed.includes(key))
}
function setCommandPending(key,pending){
 for(const node of canvas.querySelectorAll('[data-command]')){
  if(node.dataset.command!==key)continue
  node.setAttribute('aria-busy',String(pending))
  const badge=node.querySelector('.writePending')
  if(badge)badge.hidden=!pending
 }
}
let writeNoticeTimer
function writeNotice(message){
 status(message)
 if(!production)return
 const notice=desk.querySelector('.write-notice')||el(desk,'div','','write-notice')
 notice.setAttribute('role','alert')
 notice.textContent=message
 clearTimeout(writeNoticeTimer);writeNoticeTimer=setTimeout(()=>notice.remove(),4500)
}
async function submitValue(key,val,operation='write'){
 if(key?.startsWith('$'))return
 if(!live){
  if(production){writeNotice('Keine ADS-Verbindung für diese HMI');return}
  if(operation==='pulse'){status(key+' · Impuls simuliert');return}
  const value=operation==='toggle'?!valueAt(key):val
  values.set(key,value);draw();status(key+' = '+value+' · simuliert')
  return {verified:true}
 }
 if(!canWrite(key,operation)||Date.now()-lastData>4000){
  writeNotice(Date.now()-lastData>4000?'Keine aktuellen ADS-Daten':'Keine ADS-Schreibfreigabe für '+key)
  return
 }
 if(pendingWrites.has(key))return
 const target=live
 pendingWrites.add(key)
 setCommandPending(key,true)
 try{
  const result=await api(operation,{path:key,value:val})
  if(live!==target)return
  if(result.value!==undefined&&result.value!==null)liveValues.set(key,result.value)
  draw()
  if(result.verified)status('ADS · Rücklesen bestätigt · '+key)
  else writeNotice('ADS · Rücklesewert weicht ab · '+key)
  return result
 }catch(error){writeNotice('ADS · '+error.message+' · '+key)}
 finally{
  pendingWrites.delete(key)
  setCommandPending(key,false)
 }
}
const updateKey='twinvis.updates.'+project
const updateDefaults={mode:'fixed',ms:300}
let updateSettings=updateDefaults
try{updateSettings={...updateDefaults,...JSON.parse(localStorage.getItem(updateKey)||'{}')}}catch{}
let nextPoll,pollGeneration=0,notificationBackoff=false
const recentValues=new Map()
let displayPaths=new Set()
function refreshBindings(){
 if(!live)return
 const paths=new Set(dependencies)
 for(const observed of tableDependencies.values())for(const key of observed)paths.add(key)
 const changed=paths.size!==displayPaths.size||[...paths].some(key=>!displayPaths.has(key))
 if(!changed)return
 displayPaths=paths
 pollGeneration++
 schedulePoll(0)
}
const notificationOwner=globalThis.crypto?.randomUUID?.()||String(Math.random())
function schedulePoll(delay){
 clearTimeout(nextPoll)
 nextPoll=setTimeout(poll,delay??(updateSettings.mode==='notification'?(notificationBackoff?Math.max(700,updateSettings.ms):Math.min(updateSettings.ms,150)):updateSettings.ms))
}
$('updateMode').value=updateSettings.mode
$('updateMs').value=updateSettings.ms
function updatePolling(){
 const ms=Math.min(2000,Math.max(100,Number($('updateMs').value)||300))
 $('updateMs').value=ms
 updateSettings={mode:$('updateMode').value,ms}
 localStorage.setItem(updateKey,JSON.stringify(updateSettings))
 pollGeneration++
 schedulePoll(0)
}
$('updateMode').onchange=$('updateMs').onchange=updatePolling
window.addEventListener('storage',e=>{
 if(e.key!==updateKey||!e.newValue)return
 const config=JSON.parse(e.newValue)
 $('updateMode').value=config.mode;$('updateMs').value=config.ms
 updateSettings=config;pollGeneration++;schedulePoll(0)
})
document.addEventListener('visibilitychange',()=>{if(!document.hidden)schedulePoll(0)})
async function poll(){
 if(adsBusy)return
 clearTimeout(nextPoll)
 if(!live||document.hidden){schedulePoll();return}
 const token=liveToken,generation=pollGeneration,config=updateSettings
 adsBusy=true
 try{
 const paths=[...new Set([watchPath,...displayPaths])].filter(s=>symbolPattern.test(s))
 const next=new Map()
 let subscribed=0,fallback=0
 const notification=config.mode==='notification'&&!!offline
 const initial=notification?paths.slice(0,300):[]
 if(notification){
  const r=await api('read',{paths:initial,notificationMs:config.ms,notificationOwner})
  if(token!==liveToken||generation!==pollGeneration)return
  subscribed=r.notifications||0;fallback=r.fallback||0
  notificationBackoff=subscribed===0
  for(const [k,v] of Object.entries(r.values))next.set(k,v)
 }
 for(let n=initial.length;n<(notification?paths.length:Math.max(1,paths.length));n+=300){
  const r=await api('read',{paths:paths.slice(n,n+300),notificationsOff:!notification&&n===0,notificationOwner})
  if(token!==liveToken||generation!==pollGeneration)return
  for(const [k,v] of Object.entries(r.values))next.set(k,v)
 }
 if(token!==liveToken||generation!==pollGeneration)return
 const changed=paths.some(key=>recentValues.has(key)&&!next.has(key))||next.size!==liveValues.size||[...next].some(([k,v])=>v!==liveValues.get(k))
 if(liveFailure){
  liveFailure=''
  desk.querySelector('.runtime-error')?.remove()
  status('ADS · Lesebetrieb wiederhergestellt')
  indicator()
 }
 liveValues=next;lastData=Date.now()
 for(const path of paths){
  if(next.has(path))recentValues.set(path,{value:next.get(path),time:lastData,session:live.session})
  else recentValues.delete(path)
 }
 if(recentValues.size>5000)for(const [path,entry] of recentValues)if(lastData-entry.time>3000)recentValues.delete(path)
 $('updateStatus').textContent=(notification?subscribed+' Notifications · '+(fallback+paths.length-initial.length)+' zyklisch':config.ms+' ms · festes Intervall')+' · '+next.size+' von '+paths.length+' Werten gelesen'
 if($('watched'))$('watched').textContent=String(next.get(watchPath)??'Kein Skalar oder Symbol fehlt')
 if(recordTrends(next,lastData)||changed||desk.classList.contains('loadingValues'))draw()
 if(generation===pollGeneration)finishPage()
 }catch(e){
 if(token!==liveToken||generation!==pollGeneration)return
 recordTrends(new Map(),Date.now())
 liveFailure=e.message;liveValues.clear();recentValues.clear();finishPage();indicator();draw();status('ADS getrennt · '+liveFailure)
 if(production&&!desk.querySelector('.runtime-error'))el(desk,'div','SPS-Verbindung unterbrochen','runtime-error')
 }finally{
  adsBusy=false
  schedulePoll(liveFailure?2000:generation===pollGeneration?undefined:0)
 }
}
schedulePoll()
setInterval(()=>{
 if(live&&!liveFailure&&Date.now()-lastData>4500&&liveValues.size){
 liveValues.clear();recentValues.clear();draw();status('ADS · Werte veraltet')
 }
},600)
function condition(expr,args){
 if(!expr)return false
 let s=expr.trim()
 // Remove only parentheses that wrap the entire expression.
 while(s.startsWith('(')&&s.endsWith(')')){
  let depth=0,quote=false,whole=true
  for(let n=0;n<s.length-1;n++){
   if(s[n]==="'")quote=!quote
   if(quote)continue
   if(s[n]==='(')depth++
   if(s[n]===')'&&--depth===0){whole=false;break}
  }
  if(!whole)break
  s=s.slice(1,-1).trim()
 }
 for(const op of ['or','and']){
  let depth=0,quote=false
  for(let n=0;n<s.length;n++){
   if(s[n]==="'")quote=!quote
   if(quote)continue
   if(s[n]==='(')depth++
   if(s[n]===')')depth--
   if(!depth&&/\s/.test(s[n-1])&&/\s/.test(s[n+op.length])&&s.slice(n,n+op.length).toLowerCase()===op){
    const left=condition(s.slice(0,n),args),right=condition(s.slice(n+op.length),args)
    return op==='or'?left||right:left&&right
   }
  }
 }
 if(/^not\s+/i.test(s))return !condition(s.slice(4),args)
 const match=s.match(/^([$\w.[\],]+)\s*(<>|=|>=|<=|>|<)\s*(-?\d+(?:\.\d+)?|true|false|'(?:[^']|'')*')$/i)
 if(match){
  const path=resolve(match[1],args)
  const raw=/^-?\d+(?:\.\d+)?$/.test(path)?Number(path):valueAt(path)
  const text=match[3].startsWith("'")
  const a=text?raw:Number(raw??1)
  const b=text?match[3].slice(1,-1).replaceAll("''","'"):Number(match[3].toLowerCase().replace('true','1').replace('false','0'))
  return {'<>':a!==b,'=':a===b,'>':a>b,'<':a<b,'>=':a>=b,'<=':a<=b}[match[2]]
 }
 return /^true$/i.test(s)||!!valueAt(resolve(s,args))
}
function hidden(i,args){return condition(i.hidden,args)}
function plcColor(value){
 if(!Number.isInteger(value)||value< -0x80000000||value>0xffffffff)return ''
 const rgb=(value&0xffffff).toString(16).padStart(6,'0')
 // TwinCAT projects also store opaque colors as 00RRGGBB.
 return '#'+rgb
}
function contrastingText(color){
 const rgb=color.slice(1).match(/../g).map(hex=>{
  const v=parseInt(hex,16)/255
  return v<=.04045?v/12.92:((v+.055)/1.055)**2.4
 })
 return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722>.179?'#000000':'#ffffff'
}
const thermostatStates=[
 ['fault','bStatusError','Fehler','!'],
 ['boost','bStatusBoost','Boost','B'],
 ['moving','bStatusStellantriebFaehrt','Antrieb fährt','↕']
]
pages.forEach(applyReferenceDefaults)
function renderTemperature(box,key,states,settings={}){
 const temperature=valueAt(key)
 box.classList.add('temperatureBadge')
 const readout=el(box,'strong',measurement(temperature,{unit:'°C',precision:1,...settings}).label)
 if(!Number.isFinite(temperature))readout.title='Kein Temperaturwert'
 for(const [name,,label,mark] of thermostatStates){
  if(valueAt(states[name])!==true)continue
  const badge=el(box,'abbr',mark,name)
  badge.title=label
  badge.setAttribute('aria-label',label)
 }
}
function widgetCanWrite(path,expression,args,operation){
 return preview&&(!production||!!live)&&!readOnlyPath(expression,args)&&canWrite(path,operation)
}
function renderThermostat(box,item,key,args){
 const settings={unit:item.unit??'°C',precision:item.precision??1}
 const states=Object.fromEntries(thermostatStates.map(([name])=>[name,resolve(item[name],args)]))
 box.classList.add('thermostatWidget')
 const actual=item.setpoint?el(box,'div','','thermostatActual'):box
 renderTemperature(actual,key,states,settings)
 const path=resolve(item.setpoint,args)
 if(!path)return
 box.classList.add('measurement','thermostatControl')
 box.prepend(el(box,'span',item.text||'Thermostat','widgetCaption'))
 const form=el(box,'form','','thermostatSetpoint')
 const label=el(form,'label','Sollwert')
 const input=el(label,'input')
 input.type='number';input.inputMode='decimal';input.required=true
 const current=valueAt(path)
 input.value=Number.isFinite(current)?current:''
 input.placeholder='—'
 input.min=item.setpointMin??5
 input.max=item.setpointMax??35
 input.step='any'
 const allowed=widgetCanWrite(path,item.setpoint,args,'write')
 input.readOnly=!allowed
 if(settings.unit)el(form,'span',settings.unit)
 if(!allowed)return
 const step=Number.isFinite(item.setpointStep)&&item.setpointStep>0?item.setpointStep:.5
 for(const [delta,text,name] of [[-step,'−','Sollwert senken'],[step,'+','Sollwert erhöhen']]){
  const control=btn(form,text,()=>{
   if(!Number.isFinite(input.valueAsNumber))return
   input.value=Math.min(Number(input.max),Math.max(Number(input.min),Number((input.valueAsNumber+delta).toFixed(6))))
   input.focus()
  })
  control.type='button';control.setAttribute('aria-label',name)
 }
 const save=el(form,'button','Setzen')
 const result=el(form,'small','','setpointResult')
 result.setAttribute('role','status')
 form.onsubmit=async event=>{
  event.preventDefault()
  if(save.disabled||!input.reportValidity())return
  input.focus()
  save.disabled=true
  result.textContent='Warte auf Bestätigung'
  try{
   const reply=await submitValue(path,input.valueAsNumber)
   if(form.isConnected){
    if(Number.isFinite(reply?.value))input.value=reply.value
    result.textContent=reply?.verified?'Sollwert bestätigt':live?'Sollwert nicht bestätigt':'Sollwert simuliert'
   }
  }finally{save.disabled=false}
 }
}
const blindCommands=[['commandUp','Auf'],['commandDown','Ab'],['commandStop','Stopp']]
function renderBlind(box,item,value,args){
 box.classList.add('measurement','blindWidget')
 el(box,'span',item.text||'Jalousie','widgetCaption')
 if(item.bind){
  const position=measurement(value,{min:0,max:100,precision:0,unit:'%'})
  const readout=el(box,'div','','blindPosition')
  const track=el(readout,'div','','blindTrack')
  if(position.available)el(track,'span').style.height=position.ratio*100+'%'
  el(readout,'strong',position.available?position.label:'Position unbekannt')
 }
 const signals=[['movingUp','Fährt auf'],['movingDown','Fährt ab'],['fault','Störung']]
 const configured=signals.filter(([name])=>item[name]).map(([name,label])=>[valueAt(resolve(item[name],args)),label])
 const active=configured.filter(([state])=>state===true).map(([,label])=>label)
 if(active.length)el(box,'strong',active.join(' · '),'blindFeedback')
 else if(configured.some(([state])=>state===undefined))el(box,'small','Rückmeldung fehlt','blindFeedback')
 const commands=blindCommands.filter(([name])=>item[name])
 if(!commands.length)return
 const controls=el(box,'div','','blindCommands')
 for(const [name,label] of commands){
  const path=resolve(item[name],args)
  const button=btn(controls,label,()=>void submitValue(path,null,'pulse'))
  button.disabled=!widgetCanWrite(path,item[name],args,'pulse')
  button.dataset.command=path
  const pending=pendingWrites.has(path)
  button.setAttribute('aria-busy',String(pending))
  el(button,'small','Warte auf Bestätigung','writePending').hidden=!pending
 }
}
const trendHistory=new Map(),renderedTrends=new Map()
const trendLimit=240
function recordTrends(samples,time){
 let changed=false
 for(const [key,trace] of renderedTrends){
  const series=trendHistory.get(key)||[]
  const last=series.at(-1)
  const reading=samples.get(trace.path)
  const value=Number.isFinite(reading)?reading:null
  if(last&&time-last.time<trace.window/(trendLimit-1)&&(last.value===null)===(value===null))continue
  series.push({time,value})
  while(series.length>trendLimit||series[0].time<time-trace.window)series.shift()
  trendHistory.delete(key)
  trendHistory.set(key,series)
  if(trendHistory.size>256)trendHistory.delete(trendHistory.keys().next().value)
  changed=true
 }
 return changed
}
function renderTrend(box,item,path,value){
 const duration=Number.isFinite(item.durationSeconds)?Math.min(3600,Math.max(10,item.durationSeconds)):60
 const window=duration*1000
 const key=JSON.stringify([liveToken,item.id,path,duration])
 if(live&&symbolPattern.test(path))renderedTrends.set(key,{path,window})
 const now=Date.now(),series=(trendHistory.get(key)||[]).filter(point=>point.time>=now-window)
 const m=measurement(value,item)
 box.classList.add('measurement','trendWidget')
 box.dataset.samples=String(series.filter(point=>point.value!==null).length)
 box.dataset.gaps=String(series.filter(point=>point.value===null).length)
 const heading=el(box,'div','','trendHeading')
 el(heading,'strong',item.text||'Trend','widgetCaption')
 el(heading,'span',m.label)
 const plot=el(box,'canvas')
 plot.width=500;plot.height=160
 plot.setAttribute('aria-label','Trend der letzten '+duration+' Sekunden')
 const ctx=plot.getContext('2d')
 ctx.strokeStyle='#d5e0e9';ctx.lineWidth=1
 for(const y of [8,80,152]){
  ctx.beginPath();ctx.moveTo(5,y);ctx.lineTo(495,y);ctx.stroke()
 }
 ctx.strokeStyle='#24668a';ctx.lineWidth=2.5
 ctx.beginPath()
 let previousTime
 for(const point of series){
  if(point.value===null){previousTime=undefined;continue}
  const x=5+490*(1-(now-point.time)/window)
  const y=152-144*measurement(point.value,item).ratio
  if(previousTime!==undefined&&point.time-previousTime<=Math.max(1250,window/trendLimit*3,updateSettings.ms*3))ctx.lineTo(x,y)
  else{ctx.moveTo(x,y);ctx.lineTo(x+.5,y)}
  previousTime=point.time
 }
 ctx.stroke()
 const axis=el(box,'div','','trendHeading')
 el(axis,'small','−'+duration+' s')
 el(axis,'small',m.lo+' bis '+m.hi+(item.unit?' '+item.unit:''))
 el(axis,'small','Jetzt')
}
function renderInstrument(box,item,value,args){
 const theme=item.theme||document.body.dataset.theme
 const targetValue=item.targetValue?valueAt(resolve(item.targetValue,args)):item.targetSetpoint
 const {current,target,zones}=instrumentScale(item,value,targetValue,theme)
 box.classList.add('measurement','instrument')
 box.dataset.range=current.range
 el(box,'span',item.text||kinds[item.kind],'widgetCaption')
 if(item.kind==='Gauge'){
  drawGauge(el(box,'canvas'),item,value,targetValue,theme)
 }else{
  const scale=el(box,'div','','linearScale')
  const track=el(scale,'div','','instrumentTrack')
  const vertical=item.kind==='Level'
  track.style.backgroundImage='linear-gradient(to '+(vertical?'top':'right')+', '+
   zones.map(zone=>zone.color+' '+(100*zone.from)+'%, '+zone.color+' '+(100*zone.to)+'%').join(', ')+')'
  track.style.setProperty('--reading',current.ratio*100+'%')
  el(track,'span','','instrumentUnfilled').setAttribute('aria-hidden','true')
  if(current.available){
   const indicator=el(track,'span','','instrumentActual')
   indicator.style.setProperty('--reading',current.ratio*100+'%')
   indicator.setAttribute('aria-hidden','true')
  }
  if(target.available){
   const indicator=el(track,'span','','instrumentTarget')
   indicator.style.setProperty('--reading',target.ratio*100+'%')
   indicator.setAttribute('aria-hidden','true')
  }
  el(scale,'span',String(current.lo),'instrumentMin')
  el(scale,'span',String(current.hi),'instrumentMax')
 }
 const readout=el(box,'div','','instrumentReadout')
 el(readout,'strong',current.label).title=current.available?'Istwert':'Kein Istwert'
 if(item.targetValue||Number.isFinite(item.targetSetpoint))el(readout,'small','Soll '+target.label,'instrumentSetpoint')
 if(current.range==='below'||current.range==='above'){
  el(readout,'small',current.range==='below'?'Unter Skala':'Über Skala','instrumentOverflow')
 }
}
function editInstrumentZones(parent,item){
 const region=el(parent,'div','','zoneEditor')
 el(region,'strong','Farbzonen')
 const rows=el(region,'div')
 const addZone=btn(region,'Farbzone hinzufügen',()=>{
  const {lo,hi}=measurement(undefined,item)
  const stops=[lo,...configuredZones(item).map(zone=>zone.from).filter(from=>from>lo&&from<hi),hi].sort((a,b)=>a-b)
  const gaps=stops.slice(0,-1).map((from,index)=>[from,stops[index+1]-from]).sort((a,b)=>b[1]-a[1])
  const [from,width]=gaps[0]
  commit([...configuredZones(item),{from:from+width/2,color:'#e1a62a'}])
 })
 function commit(zones){
  snapshot()
  item.zones=zones.sort((a,b)=>a.from-b.from)
  draw()
  render()
 }
 function render(){
  const zones=configuredZones(item)
  rows.replaceChildren()
  addZone.disabled=zones.length>=MAX_ZONES
  for(const [index,zone] of zones.entries()){
   const row=el(rows,'div','','zoneEditorRow')
   const limit=el(el(row,'label','Ab Wert'),'input')
   limit.type='number';limit.step='any';limit.value=zone.from
   limit.setAttribute('aria-label','Grenzwert Farbzone '+(index+1))
   const color=el(el(row,'label','Farbe'),'input')
   color.type='color';color.value=zone.color
   color.setAttribute('aria-label','Farbe Farbzone '+(index+1))
   const next=()=>zones.map((entry,n)=>n===index?{from:limit.valueAsNumber,color:color.value}:entry)
   limit.onchange=()=>{
    const value=limit.valueAsNumber
    const {lo,hi}=measurement(undefined,item)
    if(!Number.isFinite(value)||value<lo||value>=hi||zones.some((entry,n)=>index!==n&&entry.from===value)){
     status('Farbzonengrenze muss eindeutig sein und innerhalb der Skala liegen.')
     limit.value=zone.from
     return
    }
    commit(next())
   }
   color.onchange=()=>commit(next())
   const remove=btn(row,'×',()=>commit(zones.filter((_,n)=>n!==index)))
   remove.setAttribute('aria-label','Farbzone '+(index+1)+' entfernen')
  }
 }
 render()
}
function tableColorFields(item){
 return Object.values(item.props||{}).filter(value=>typeof value==='string'&&value.startsWith(item.bind+'[INDEX].'))
  .map(value=>value.slice(value.lastIndexOf('.')+1))
}
function table(box,i,key,args,p){
 const index=resolve(i.index,args)
 const adsIndex=live&&!index.startsWith('$')&&i.indexMode==='ADS'
 const selectedIndex=index?(adsIndex||index.startsWith('$')?valueAt(index):values.get(index)??i.start??1):undefined
 const templates=p.items.filter(t=>t.tableOwner===i.id)
 let cols=i.columns?i.columns.split(',').map(s=>s.trim()).filter(Boolean):[...new Set(Object.values(i.props||{}).filter(x=>x.startsWith(i.bind+'[INDEX].')).map(x=>x.split('[INDEX].')[1]).filter(x=>/^\w+$/.test(x)))]
 const titles={sName:'Name',sState:'Status',bStatusError:'Fehler',bStatusEin:'Ein',sParamName:'Parameter',bStatusFahre:'Fahrt',iStatusZeitwegProz:'Pos. %',lrActTemp:'Ist °C',lrActHumi:'rF %',iStatusDimm:'Dimmung',bBewegungErkannt:'Bewegung',bFreigabeBewegung:'Freigabe',bBewegungTempOff:'Beweg. aus',bStatusBoost:'Boost',sText:'Meldung',sZeitstempel:'Zeit',sBereich:'Bereich',sMeldTxt:'Meldung',bParam_Bool:'Bool',tParam_Time:'Zeit',iParam_Int:'Int',lrParam_Lreal:'Real',diParam_Dint:'Dint',lrUniStatus1:'Wert 1',bUniStatus1:'Status 1'}
 const fields=new Set(tableColorFields(i))
 const textField=i.rowTextColor||(fields.has('dwTextColor')?'dwTextColor':'')
 const fillField=i.rowBackground||(fields.has('dwBackgroundColor')?'dwBackgroundColor':
  fields.has('dwFarbe')?'dwFarbe':fields.has('nColor')&&!i.rowTextColor?'nColor':'')
 const messageColumn=i.colorColumn|| (fields.has('nColor')?'sMeldTxt':fields.has('dwFarbe')?'sText':'')
 if(textField||fillField)box.classList.add('plcColors')
 const relay=legacyPresentation(p)&&/^\.?stLEDRelaisStatus$/i.test(i.bind)
 if(!i.columns){
 if(relay)cols=['sState','bStatusError','bStatusEin','bBewegungErkannt','bFreigabeBewegung','bBewegungTempOff'].filter(n=>cols.includes(n))
 else if(i.index&&i.knownBounds){
 cols=['sName','sState','bStatusFahre','iStatusZeitwegProz','bStatusEin','iStatusDimm','lrActTemp','lrActHumi','lrUniStatus1','bUniStatus1','bStatusError'].filter(n=>n==='sName'||cols.includes(n))
 }else if(i.bind.endsWith('.arrLog'))cols=['sText']
 else cols=cols.filter(v=>!['nColor','dwFarbe','dwTextColor','dwBackgroundColor'].includes(v))
 }
 const width='2.1em '+(cols.length?cols.map(c=>i.columnPresentation?.[c]?.weight?
  'minmax(0,'+Math.max(1,Math.min(12,Number(i.columnPresentation[c].weight)||1))+'fr)':['sName','sParamName','sMeldTxt','sText'].includes(c)?'minmax(0,3fr)':c==='sState'?(relay?'minmax(0,4fr)':'minmax(0,2fr)'):'minmax(0,1fr)').join(' '):'1fr')
 if(i.index)box.classList.add('actorTable')
 if(relay)box.classList.add('relayTable')
 if(cols.length){
 const head=el(box,'div','','cols')
 head.style.gridTemplateColumns=width
 const short={bBewegungErkannt:'Beweg.',bBewegungTempOff:'Bew. aus'}
 for(const col of ['#',...cols]){
  const title=i.columnPresentation?.[col]?.title||titles[col]||col
  el(head,'span',i.columnPresentation?.[col]?.title||relay&&short[col]||title).title=title
 }
 }
 const rows=[]
 const ackColumn=column=>i.columnPresentation?.[column]?.control==='Quittieren'
 const toggleColumn=column=>ackColumn(column)||i.columnPresentation?.[column]?.control==='Umschalter'
 const numericColumn=column=>i.columnPresentation?.[column]?.control==='Zahleneingabe'
 const hasControls=cols.some(column=>toggleColumn(column)||numericColumn(column))
 for(let r=0;r<Math.min(2000,i.count||8);r++){
 const n=(i.start??1)+r
 const selectRow=async()=>{
 if(preview&&index){
 if(adsIndex){
  if(readOnlyPath(i.index,args))return
  const result=await submitValue(index,n)
  if(!result?.verified)return
 }else{
  if(index.startsWith('$')&&!['INT','DINT'].includes(localDefinition(index)?.type)){
   status('Der Zeilenindex braucht eine lokale Ganzzahl');return
  }
  const limit=localDefinition(index)?.type==='INT'?32768:2147483648
  if(index.startsWith('$')&&(!Number.isInteger(n)||n < -limit||n>=limit)){status('Zeilenindex liegt außerhalb des Datentyps');return}
  localSet(index,n)
 }
 draw();status(index+' = '+n+(adsIndex?' · ADS':live?' · lokale Auswahl':' · simuliert'))
 }
 }
 const row=hasControls?el(box,'div','','tableControlRow'):btn(box,'',selectRow)
 row.classList.toggle('active',selectedIndex===n)
 const names=cols.map(c=>key+'['+n+'].'+c)
 if(!cols.length)names.push(key+'['+n+']')
 row.style.gridTemplateColumns=width;row.title=names.join('\n')
 if(hasControls){
  const selector=btn(row,String(n),selectRow,'rowSelector')
  selector.disabled=!preview||!index
  selector.setAttribute('aria-label','Zeile '+n+' auswählen')
 }else el(row,'span',String(n))
 for(const [columnIndex,name] of names.entries()){
 const toggle=toggleColumn(cols[columnIndex])
 if(numericColumn(cols[columnIndex])){
  const column=i.columnPresentation[cols[columnIndex]]
  const input=el(row,'input','','tableNumber')
  input.type='number'
  input.min=column.min??0
  input.max=column.max??100
  input.step='any'
  input.title=name
  input.setAttribute('aria-label',(column.title||cols[columnIndex])+' · Zeile '+n)
  input.disabled=true
  input.onchange=()=>{
   if(input.value&&input.checkValidity()&&Number.isFinite(input.valueAsNumber))void submitValue(name,input.valueAsNumber)
   else input.value=valueAt(name)??''
  }
  continue
 }
 const cell=toggle?btn(row,'—',()=>submitValue(name,null,ackColumn(cols[columnIndex])?'pulse':'toggle'),'tableCellToggle'):el(row,'span',cols.length?'—':name)
 if(toggle){
  cell.title=name
  cell.setAttribute('aria-label',(i.columnPresentation[cols[columnIndex]].title||cols[columnIndex])+' · Zeile '+n)
  cell.disabled=true
  continue
 }
 const template=templates.find(t=>resolve(t.bind.replace('[INDEX]','['+n+']'),args)===name)
 if(template?.actions?.length&&preview){
 cell.className='editable';cell.title=name
 const cellSpec={...template,command:template.command?.replace('[INDEX]','['+n+']')}
 interaction(cell,cellSpec,name,args,p)
 const click=cell.onclick
 if(click)cell.onclick=e=>{e.stopPropagation();click(e)}
 }
 }
 rows.push([row,names,key+'['+n+']'])
 }
 function visible(){
 const observed=new Set()
 tableDependencies.set(box,observed)
 const top=box.scrollTop
 const bottom=top+box.clientHeight
 let first=0,end=rows.length
 while(first<end){
  const middle=(first+end)>>1
  const [row]=rows[middle]
  if(row.offsetTop+row.offsetHeight<=top)first=middle+1
  else end=middle
 }
 for(let r=Math.max(0,first-1);r<rows.length;r++){
 const [row,names,rowPath]=rows[r]
 if(r>first&&rows[r-1][0].offsetTop>bottom)break
 const fill=fillField?plcColor(valueAt(rowPath+'.'+fillField,observed)):''
 const color=textField?plcColor(valueAt(rowPath+'.'+textField,observed)):''
 names.forEach((name,j)=>{
 const paintCell=!messageColumn||cols[j]===messageColumn
 let v=valueAt(name,observed)
 if(!live&&(name.endsWith('.sName')||relay&&name.endsWith('.sState')))v??=db.labels?.[name.slice(0,name.lastIndexOf('.'))]
 const cell=row.children[1+j],column=cols[j]
 const presentation=i.columnPresentation?.[column]
 if(numericColumn(column)){
  cell.disabled=!preview||!Number.isFinite(v)||readOnlyPath(i.bind,args)||!canWrite(name)
  if(document.activeElement!==cell)cell.value=Number.isFinite(v)?v:''
  return
 }
 const list=projectTextList(presentation?.textListId)
 if(list&&Number.isInteger(v))v=list.entries[v]??'Unbekannt ('+v+')'
 if(Number.isFinite(v)&&Number.isInteger(presentation?.decimals))v=v.toFixed(Math.min(8,Math.max(0,presentation.decimals)))
 else if(typeof v==='number'&&!Number.isInteger(v))v=v.toFixed(2)
 if(ackColumn(column)){
  cell.disabled=!preview||v!==false||readOnlyPath(i.bind,args)||!canWrite(name,'pulse')
  cell.textContent=v===true?'Aktiv':v===false?'Quittieren':'—'
  return
 }
 if(toggleColumn(column)){
  cell.disabled=!preview||typeof v!=='boolean'||readOnlyPath(i.bind,args)||!canWrite(name)
  cell.setAttribute('aria-pressed',String(v===true))
 }
 cell.classList.toggle('plcColor',paintCell&&!!(color||fill))
 cell.style.backgroundColor=paintCell?fill:''
 cell.style.color=paintCell?(color||(fill&&contrastingText(fill))):''
 if(typeof v==='boolean'&&!cell.classList.contains('editable')){
  const alert=presentation?.stateRole==='Störung'||(!presentation?.stateRole||presentation.stateRole==='Automatisch')&&/error|alarm|fehler|störung|tempoff/i.test(column||'')
  const power=presentation?.stateRole==='Ein/Aus'||(!presentation?.stateRole||presentation.stateRole==='Automatisch')&&/^(?:bStatusEin|Running|Enabled)$/i.test(column||'')
  cell.classList.add('stateCell')
  cell.dataset.state=v?(alert?'alert':'on'):'off'
  cell.textContent=presentation?.control==='Leuchte'?(v?'●':'○'):power?(v?'Ein':'Aus'):v?'✓':'–'
  cell.title=(titles[column]||column||name)+' · '+(v?'aktiv':'inaktiv')
 }else{
  cell.classList.remove('stateCell')
  delete cell.dataset.state
  cell.textContent=v===true?'●':v===false?'○':String(v??(cols.length?'—':name))
  if(!cell.classList.contains('editable'))cell.title=v==null?'Kein Wert · '+name:String(v)
 }
 })
 }
 }
 box.renderRows=visible
 box.onscroll=()=>{if(box.isConnected){visible();refreshBindings()}}
}

function action(i,k){return i.actions?.find(a=>a[0]===k)?.[1]}
function tapInteraction(box,key){
 if(production&&!live)return
 if(live&&!canWrite(key,'press')){
  box.onclick=()=>submitValue(key,null,'pulse')
  return
 }
 const start=e=>{
  if(e.button!==undefined&&e.button!==0||e.repeat)return
  e.preventDefault();e.stopPropagation()
  const pointer=e.pointerId
  const target=live
  let released=false
  const stop=async()=>{
   if(released)return
   released=true
   for(const event of ['pointerup','pointercancel','keyup','blur'])window.removeEventListener(event,onEnd,true)
   document.removeEventListener('visibilitychange',onVisibility)
   box.classList.remove('current')
   if(!target){values.set(key,false);status(key+' = FALSE · simuliert');return}
   try{
    const pressed=await requestPress
    if(!pressed.token)return
    const reply=await api('release',{session:target.session,path:key,token:pressed.token})
    if(live===target)status(reply.verified?'ADS · Loslassen bestätigt · '+key:'ADS · Loslassen nicht bestätigt · '+key)
   }catch(error){status('ADS · '+error.message+' · '+key)}
  }
  const onEnd=ev=>{
   if(ev.type==='blur'||ev.type==='keyup'&&ev.key===e.key||pointer!==undefined&&ev.pointerId===pointer)void stop()
  }
  const onVisibility=()=>{if(document.hidden)void stop()}
  if(target&&(liveFailure||Date.now()-lastData>4000)){
   status('ADS · Kein aktueller Wert · '+key)
   return
  }
  const requestPress=target?api('press',{session:target.session,path:key}).catch(error=>{
   status('ADS · '+error.message+' · '+key);return {}
  }):null
  box.classList.add('current')
  if(!target){values.set(key,true);status(key+' = TRUE · simuliert')}
  for(const event of ['pointerup','pointercancel','keyup','blur'])window.addEventListener(event,onEnd,true)
  document.addEventListener('visibilitychange',onVisibility)
 }
 box.onpointerdown=start
 box.onkeydown=e=>{if(e.key===' '||e.key==='Enter')start(e)}
 if(!box.matches('button')){box.tabIndex=0;box.setAttribute('role','button')}
}
function applyLocalActions(i,args){
 const updates=[]
 for(const [path,expression] of i.localActions||[]){
  const token=resolve(expression,args)
  let value
  if(/^true$/i.test(token))value=true
  else if(/^false$/i.test(token))value=false
  else if(/^-?\d+$/.test(token))value=Number(token)
  else value=db.constants?.[token.toLowerCase()]??valueAt(token)
  if(value===undefined){status('HMI-Wert fehlt · '+token);return}
  updates.push([path,value])
 }
 for(const [key,value] of updates)localSet(key,value)
 const selectedActor=updates.find(([key])=>/^GVL_Visu\.iAkt(?:Jalousie|LEDRelais|LEDDimm|Heizkreis)Auswahl$/i.test(key))
 if(selectedActor){
  const symbol=i.localActions.find(([path])=>path===selectedActor[0])[1]
  floorChosen=roomTitle(symbol)
 }
 draw()
}
function numericInput(text){
 const raw=String(text).trim()
 if(!raw)return NaN
 const time=raw.match(/^(?:time|t)#(.+)$/i)
 if(!time)return Number(raw.replace(',','.'))
 const parts=[...time[1].matchAll(/(\d+(?:[.,]\d+)?)(ms|d|h|m|s)/gi)]
 if(parts.map(p=>p[0]).join('')!==time[1])return NaN
 const scale={d:86400000,h:3600000,m:60000,s:1000,ms:1}
 return Math.round(parts.reduce((sum,p)=>sum+Number(p[1].replace(',','.'))*scale[p[2].toLowerCase()],0))
}
async function runHmiActions(actions,args,item){
 const updates=new Map()
 let destination
 for(const [index,action] of actions.entries()){
  const fail=reason=>writeNotice('Aktion '+(index+1)+' · '+reason)
  if(action.when){
   const path=resolve(action.when,args)
   const guard=updates.has(path)?updates.get(path):valueAt(path)
   if(typeof guard!=='boolean')return fail('BOOL-Bedingung ohne gültigen Wert · '+path)
   if(guard!==(action.whenState!=='FALSE'))continue
  }
  if(action.kind==='Seite öffnen'){
   destination=pages.find(candidate=>candidate.name===action.destination)
   if(!destination)return fail('Zielseite fehlt')
   continue
  }
  const key=action.target
  const definition=localDefinition(key)
  if(!definition)return fail('HMI-Ziel fehlt')
  const current=updates.has(key)?updates.get(key):valueAt(key)
  let next
  if(action.kind==='Invertieren'){
   if(definition.type!=='BOOL')return fail('Invertieren erwartet BOOL')
   next=!current
  }else if(action.kind==='Wert setzen'){
   if(action.sourceMode==='Variable'){
    const source=resolve(action.source,args)
    next=updates.has(source)?updates.get(source):valueAt(source)
   }else if(definition.type==='STRING')next=action.source??''
   else if(definition.type==='BOOL'){
    if(!/^(true|false)$/i.test(action.source?.trim()||''))return fail('TRUE oder FALSE eingeben')
    next=action.source.trim().toLowerCase()==='true'
   }else if(action.source?.trim())next=Number(action.source)
  }else return fail('Unbekannte Aktion')
  const limit=definition.type==='INT'?32768:2147483648
  const valid=definition.type==='STRING'?typeof next==='string':
   definition.type==='BOOL'?typeof next==='boolean':
   definition.type==='REAL'?Number.isFinite(next):
   Number.isInteger(next)&&next>=-limit&&next<limit
  if(!valid)return fail('Wert passt nicht zu '+definition.type)
  updates.set(key,next)
 }
 if(item?.beforeActions==='Umschalten'){
  const target=resolve(item.bind,args)
  if(!target||readOnlyPath(item.bind,args)||typeof valueAt(target)!=='boolean')return writeNotice('Schritt 1 benötigt eine beschreibbare BOOL-Variable mit aktuellem Wert.')
  const currentPage=page
  const result=await submitValue(target,null,'toggle')
  if(!result?.verified||currentPage!==page)return
 }
 for(const [key,value] of updates)localSet(key,value)
 if(destination)openPage(destination)
 else draw()
}
function controlMode(i,key){
 if(!key?.includes('.')||!/^[a-z_]\w*$/i.test(i.modeField||''))return
 return valueAt(key.slice(0,key.lastIndexOf('.')+1)+i.modeField)
}
function interaction(box,i,key,args,parentPage){
 if(i.kind==='Button'&&i.event==='Modusschalter'){
  const mode=controlMode(i,key)
  if(i.hmiActions?.length||readOnlyPath(i.bind,args)||condition(i.disabledWhen,args)||
     mode!==0&&mode!==1||live&&writeMode(key)!=='function'){
   box.inert=true
   box.title+=' · Modus oder Freigabe fehlt'
   box.style.opacity='.5'
   return
  }
  if(mode===0)tapInteraction(box,key)
  else box.onclick=()=>submitValue(key,null,'toggle')
  return
 }
 if(i.hmiActions?.length){
  for(const step of i.hmiActions){
   if(step.when)valueAt(resolve(step.when,args))
   if(step.sourceMode==='Variable'&&step.source)valueAt(resolve(step.source,args))
  }
  if(i.event!=='Keine'&&!condition(i.disabledWhen,args))box.onclick=()=>runHmiActions(i.hmiActions,args,i)
  return
 }
 if(readOnlyPath(i.command||i.bind,args)&&!i.localActions?.length&&!action(i,'Assign33')&&i.event!=='Seite öffnen')return
 const dest=pages.find(p=>p.name===(i.event==='Seite öffnen'?i.destination:action(i,'Assign33')))
 if(i.event==='Keine'||condition(i.disabledWhen,args))return
 if(i.event==='Wert setzen'&&key){box.onclick=()=>{
  const input=String(i.setValue??'')
  const current=valueAt(key)
  const val=typeof current==='string'?input:/^(?:true|false)$/i.test(input)?input.toLowerCase()==='true':input.trim()&&Number.isFinite(Number(input))?Number(input):input
  void submitValue(key,val)
 };return}
 if(['Umschalten','Tasten'].includes(i.event)&&i.command)key=resolve(i.command,args)
 if(i.event==='Umschalten'&&key){
  if(key.startsWith('$')){
   if(localDefinition(key)?.type!=='BOOL'){box.inert=true;return}
   box.onclick=()=>{localSet(key,!valueAt(key));draw()}
  }else box.onclick=()=>submitValue(key,null,'toggle')
  return
 }
 if(i.event==='Tasten'&&key){tapInteraction(box,key);return}
 if(i.localActions?.length){
  box.onclick=()=>applyLocalActions(i,args)
  return
 }
 const mode=i.props?.['1999528970']?.match(/^(GVL_Visu\.iGlobal(?:Raum|Zeitschalt)TagModeVisu) = ([1-4])$/)
 if(legacyPresentation(parentPage)&&mode){box.onclick=()=>{localSet(mode[1],Number(mode[2]));draw()};return}
 if(dest&&i.event==='Seite öffnen'){box.onclick=()=>openPage(dest);return}
 if(i.kind==='RotarySwitch'&&key){box.onclick=()=>submitValue(key,null,'toggle');return}
 if(i.kind==='DipSwitch'&&legacyPresentation(parentPage)){
  const visible=!values.get(key)
  box.textContent='Taster'
  box.setAttribute('role','switch');box.setAttribute('aria-checked',String(visible))
  box.title=visible?'Taster ausblenden':'Taster anzeigen'
  box.tabIndex=0
  box.onclick=()=>{localSet(key,visible);draw()}
  box.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();box.click()}}
  return
 }
 if(legacyPresentation(parentPage)&&i.targets?.[0]==='BTN_Taster_1'&&!pages.some(p=>p.name==='BTN_Taster_1'&&p.items.some(item=>item.localActions?.length))){box.onclick=()=>{const id=i.args.iId||i.args.iID||Object.values(i.args)[0];localSet('GVL_Visu.iAktTasterAuswahl',db.constants?.[id?.toLowerCase()]??id);draw()};return}
 const sel=i.props?.['1999528970']?.match(/^\(GVL_Visu.iAktrSelectRelais = ([1-4])\)$/)
 const family=Object.keys(i.args||{}).find(k=>/Status$/.test(k))?.match(/^st(Jalousie|LEDRelais|LEDDimm|Heizkreis)Status$/)?.[1]
 const signature=action(i,'SignatureName')
 const command=resolve(i.command,args)||key
 if(signature==='Visu_ToggleInput'&&command){
 box.onclick=()=>submitValue(command,null,'toggle')
 return
 }
 const input=i.event==='Eingabe'?'Eingabe':action(i,'InputType')
 const variable=resolve(action(i,'InputBoxVariable'),args)||key
 if(dest)box.onclick=()=>{
 document.querySelector('header select').value=dest.name;openPage(dest)
 }
 else if(legacyPresentation(parentPage)&&sel)box.onclick=()=>{values.set('GVL_Visu.iAktrSelectRelais',Number(sel[1]));draw();status(i.text+' · simuliert')}
 else if(legacyPresentation(parentPage)&&family&&i.targets?.[0]?.startsWith('BTN_')&&parentPage.name.includes('Grundriss'))box.onclick=()=>{
 floorChosen=family;const id=Object.values(i.args)[0]?.match(/\[(\w+)\]/)?.[1]
 if(!id)return
 floorChosen=roomTitle(id)
 for(const k of values.keys())if(/^GVL_Visu\.bVisu.*Ausblenden$/i.test(k))values.set(k,!k.includes(family))
 const number=db.constants?.[id.toLowerCase()]??id
 floorChosen=db.labels?.['st'+family+'Status['+number+']']||floorChosen
 localSet('GVL_Visu.iAkt'+family+'Auswahl',number);draw();status(family+' · '+id+' · simuliert')
 }
 else if(input&&variable){
 box.inputTarget=variable
 box.inputOwner=i.id
 box.onclick=()=>{
 const ownerPage=page
 const current=valueAt(variable)
 const numeric=input.includes('Numpad')||input==='InputWithLimits'||typeof current==='number'||/\.(iParam_Int|lrParam_Lreal|diParam_Dint|tParam_Time)$/.test(variable)
 const boolean=i.event==='Eingabe'&&typeof current==='boolean'
 const limit=raw=>raw==null||raw===''?null:numericInput(Number.isFinite(Number(raw))?raw:valueAt(resolve(String(raw),args))??raw)
 const lo=limit(i.min??action(i,'InputBoxMin')),hi=limit(i.max??action(i,'InputBoxMax'))
 const dialog=el(document.body,'dialog','','valueEditor')
 const form=el(dialog,'form')
 el(form,'strong',i.text||'Wert bearbeiten')
 el(form,'small',variable)
 const edit=el(form,boolean?'select':'input')
 edit.setAttribute('aria-label','Neuer Wert')
 if(boolean)for(const option of ['true','false'])el(edit,'option',option)
 edit.value=current??''
 if(numeric){
  edit.inputMode='decimal'
  el(form,'small','Bereich '+(lo??'−∞')+' … '+(hi??'∞')+' '+(i.unit||''))
 }
 const error=el(form,'output')
 error.setAttribute('role','alert')
 const buttons=el(form,'div','','valueButtons')
 btn(buttons,'Abbrechen',()=>dialog.close()).type='button'
 el(buttons,'button','Übernehmen','primary').type='submit'
 form.onsubmit=e=>{
  e.preventDefault()
  const val=boolean?edit.value==='true':numeric?numericInput(edit.value):edit.value
  if(numeric&&(!Number.isFinite(val)||lo!==null&&!(val>=lo)||hi!==null&&!(val<=hi))){
   error.textContent='Bitte einen gültigen Wert im Bereich eingeben.'
   edit.focus();return
  }
  const stillVisible=box.isConnected||Array.from(canvas.querySelectorAll('.item,.editable')).some(node=>node.inputOwner===i.id&&node.inputTarget===variable)
  if(page!==ownerPage||!stillVisible){
   error.textContent='Auswahl geändert. Bitte erneut öffnen.';return
  }
  dialog.close()
  submitValue(variable,val)
 }
 dialog.onclose=()=>dialog.remove()
 dialog.showModal();edit.focus();edit.select?.()
 }
 }
 else if((i.kind==='PushSwitch'||signature==='Visu_TapInput')&&command){
 tapInteraction(box,command)
 }
 else if(['Button','Checkbox','DipSwitch'].includes(i.kind)&&key)box.onclick=()=>{
 submitValue(key,null,'toggle')
 }
 else if(key)box.onclick=()=>status(key+' · '+(valueAt(key)??'kein Wert'))
 else if(i.actions?.length)box.onclick=()=>status('Aktion nicht simuliert · '+i.id)
}
const responsive=page=>['Raster','Zeile','Spalte'].includes(page.layout)
function flowLayout(page,width){
 const gap=12,padding=16,content=Math.max(1,width-2*padding)
 const configured=Math.max(1,Math.min(8,Number(page.columns)||3))
 const minWidth=Math.max(96,Number(page.cardWidth)||230)
 const capacity=Math.max(1,Math.floor((content+gap)/(minWidth+gap)))
 const count=page.layout==='Spalte'?1:page.layout==='Zeile'?capacity:Math.min(capacity,configured)
 const columns=Math.min(count,Math.max(1,page.items.filter(item=>!item.tableOwner).length))
 const cellWidth=(content-(columns-1)*gap)/columns
 const positions=new Map()
 let x=0,y=padding,rowHeight=0
 for(const item of page.items){
  if(item.tableOwner)continue
  const height=Math.max(item.h,44)
  positions.set(item.id,{x:padding+x*(cellWidth+gap),y,w:cellWidth,h:height})
  rowHeight=Math.max(rowHeight,height)
  x++
  if(x===columns){x=0;y+=rowHeight+gap;rowHeight=0}
 }
 return {positions,height:y+rowHeight+padding}
}
function paint(parent,p,sx,sy,args,stack,trail=[p.name]){
 const flow=responsive(p)?flowLayout(p,p.w*sx):null
 if(flow){
  parent.classList.add('flowLayout')
  if(parent!==canvas)parent.style.overflowY='auto'
  sx=sy=1
 }
 const functions=preview&&!flow&&p.cardGrid
 const cards=functions?p.items.filter(item=>item.kind==='Frame'&&!item.fixedFrame):[]
 for(const original of p.items){
 let i=flow?.positions.has(original.id)?{...original,...flow.positions.get(original.id)}:original
 const slot=cards.indexOf(original)
 if(slot>=0){
  const columns=Math.max(1,Math.floor(p.columns||3))
  const top=Math.max(0,Math.min(p.h-1,Number(p.gridTop)||0))
  const bottom=Math.max(0,Math.min(p.h-top-1,Number(p.gridBottom)||0))
  const w=p.w/columns,h=(p.h-top-bottom)/Math.ceil(cards.length/columns)
  i={...original,x:10+slot%columns*w,y:top+10+Math.floor(slot/columns)*h,w:Math.max(1,w-20),h:Math.max(1,h-20)}
 }
 if(i.tableOwner||original!==selected&&hidden(i,args))continue
 if(preview&&legacyPresentation(p)&&p.name.includes('Grundriss')&&i.kind==='Rectangle'&&/^Taster Ausblenden$/i.test(i.text))continue
 const caption=i.captionPath?valueAt(resolve(i.captionPath,args)):undefined
 const name=i.namePath?valueAt(resolve(i.namePath,args)):undefined
 if(caption!=null)i={...i,text:String(caption)}
 const key=resolve(i.bind||(i.kind==="DipSwitch"?i.props?.[743958181]:""),args)
 let value=valueAt(key)
 if(i.fallbackText&&value==null)value=i.fallbackText
 if(legacyPresentation(p)&&key.endsWith('.sName')&&(!live||p.name==='FrameFunktion'))value??=db.labels?.[key.slice(0,-6)]
 const box=el(parent,'div','', 'item '+i.kind+(selected===original?' selected':''))
 box.model=original;geometry(box,i,sx,sy)
 if(i.controlAlign&&['SignalLamp','StatusField','DigitalDisplay'].includes(i.kind)){
  box.style.alignItems=({Links:'flex-start',Rechts:'flex-end'})[i.controlAlign]||'center'
 }
 if(themes.includes(i.theme))box.dataset.theme=i.theme
 if(preview&&legacyPresentation(p)&&i.kind==='DipSwitch'&&p.name.includes('Grundriss')){
  Object.assign(box.style,{left:1690*sx+'px',top:893*sy+'px',width:200*sx+'px',height:54*sy+'px',fontSize:Math.max(9,20*sy)+'px'})
 }
 const indicator=i.activeWhen||i.props?.['1999528970']
 if(indicator&&indicator!=='<toggle/tap variable>'&&condition(indicator,args)){
  const fill=i.activeFill||'#12665e'
  box.style.background=fill
  if(/^#[0-9a-f]{6}$/i.test(fill))box.style.color=contrastingText(fill)
 }
 const sources={background:i.fillPath??i.props?.[401380312],color:i.colorPath??i.props?.[654395497],borderColor:i.strokePath}
 for(const [style,source] of Object.entries(sources)){
  if(!source)continue
  const paint=plcColor(valueAt(resolve(source,args)))
  if(paint)box.style[style]=paint
 }
 if(condition(i.disabledWhen,args)){
 if(i.disabledWhen.toLowerCase()!=='true')box.style.opacity='.45'
 if(preview){box.inert=true;box.style.pointerEvents='none'}
 }
 box.dataset.target=i.targets?.[0]||''
 if(i.namePath||i.captionPath){
  const accessible=String(name??i.alias??caption??i.text??'')
  box.setAttribute('aria-label',accessible)
  box.dataset.name=accessible
 }
 box.title=[name??(i.namePath?i.alias:''),i.hint,key].filter(Boolean).join(' · ')
 const tabs=i.tabs||[]
 const instance=[...trail,i.id]
 const tabKey='tab.'+JSON.stringify(instance)
 const tabIndex=Math.min(values.get(tabKey)||0,Math.max(0,tabs.length-1))
 const activeTab=tabs[tabIndex]
 const child=pages.find(a=>a.name===(activeTab?.target||i.targets?.[0]))
 const panelLink=i.kind==='Frame'&&i.panelDetail&&p.shortcuts&&stack.length===1&&child&&child!==p
 if(panelLink){
  box.classList.add('panelLink')
  box.classList.toggle('light-on',condition(i.frameOn,args))
  box.classList.toggle('light-fault',condition(i.frameFault,args))
  box.classList.toggle('chosenActor',activeDetail===i.id)
  const title=box.dataset.name||i.shortcutTitle||i.text||child.name
  box.dataset.name=title
  box.title=title
  box.setAttribute('aria-label',title)
  if(i.frameView==='Temperatur'){
   const states=Object.fromEntries(thermostatStates.map(([name])=>[name,resolve(i[name],args)]))
   renderTemperature(box,resolve(i.temperaturePath,args),states)
  }else if(i.image){
   const image=el(box,'img')
   image.src=i.image.startsWith('media/')?url('/'+i.image):'/'+i.image
   image.alt=''
  }else box.textContent=title
  if(preview){
   box.setAttribute('role','button');box.tabIndex=0
   box.onclick=()=>{
    if(box.inert)return
    activeDetail=i.id
    openDrawers.set('floor-sheet/'+page.name,true)
    draw()
   }
   box.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();box.click()}}
  }
 }else if(i.image&&i.kind!=='Frame'){
 const img=el(box,'img');img.src=i.image.startsWith('media/')?url('/'+i.image):'/'+i.image;img.alt=i.hint||''
 }else if(i.kind==='TabControl'&&tabs.length){
 const switcher=el(box,'div','','switcher')
 tabs.forEach((tab,n)=>{
  const button=btn(switcher,tab.title||'Register '+(n+1),event=>{
   event.stopPropagation()
   if(preview){values.set(tabKey,n);draw()}
  },n===tabIndex?'active':'')
  button.setAttribute('aria-pressed',String(n===tabIndex))
 })
 const body=el(box,'div','','inside')
 if(child&&!stack.includes(child)&&stack.length<10){
  const local=frameArguments(child,activeTab.args,args,p)
  paint(body,child,i.w*sx/child.w,i.h*sy*.90/child.h,local,[...stack,child],[...instance,tabIndex])
 }else el(body,'p','Unterseite für dieses Register wählen.')
 }else if(['Frame','TabControl','Drawer'].includes(i.kind)&&child&&!stack.includes(child)&&stack.length<10){
 const local=frameArguments(child,activeTab?.args||i.args,args,p)
 if(i.frameOn||i.frameFault){
  box.classList.toggle('light-on',condition(i.frameOn,args))
  box.classList.toggle('light-fault',condition(i.frameFault,args))
 }
 if(i.kind==='Drawer'){
  const bottom=i.handlePosition==='Unten'
  box.classList.toggle('drawerBottom',bottom)
  const frame=el(box,'div','','drawerContent')
  const collapse=collapsible(box,frame,'drawer/'+JSON.stringify(instance)+'/'+Object.values(local).join('|'),i.text||'Details',i.openInitially??true,!bottom)
  paint(frame,child,i.w*sx/child.w,Math.max(1,i.h*sy-32)/child.h,local,[...stack,child],instance)
  if(!preview)collapse.tabIndex=-1
 }else if(preview&&(i.frameView==='Position'||!i.frameView&&i.positionPath)){
 const percent=valueAt(i.positionPath?resolve(i.positionPath,args):local.diActPos)
 box.classList.add('shutter')
 const slats=el(box,'div')
 slats.style.height=Number.isFinite(percent)?Math.max(0,Math.min(100,percent))+'%':'0'
 el(box,'span',Number.isFinite(percent)?percent+' %':'—')
 }else if(preview&&i.frameView==='Temperatur'){
 const states=Object.fromEntries(thermostatStates.map(([name])=>[name,resolve(i[name],args)]))
 renderTemperature(box,resolve(i.temperaturePath,args),states)
 }else if(i.frameView==='Navigation'){
 const title=i.navigationText||i.text||child.name
 box.style.fontSize=Math.max(7,Math.min(i.w*sx/(title.length*.63),i.h*sy/3.5))+'px'
 box.textContent=title;box.classList.add('navbutton')
 if((i.destination||action(i,'Assign33')||child.name)===page.name)box.classList.add('current')
 if(preview){
  const destination=i.destination||action(i,'Assign33')
  const target=destination?pages.find(p=>p.name===destination):child
  box.inert=box.inert||!target
  box.tabIndex=0;box.setAttribute('role','button')
  box.onclick=()=>{if(target&&!box.inert)openPage(target)}
  box.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();box.click()}}
 }
 }else{
  const title=i.showControlLabel!==false&&(i.captionPath||i.showControlLabel||i.captionPosition)&&i.text
  if(title&&i.kind==='Frame'){
   const content=el(box,'div','','frameSurface')
   const side=['Links','Rechts'].includes(i.captionPosition)
   const gap=side?i.w*sx*.42:Math.min(i.h*sy*.48,Math.max(7,i.size*sy*1.25)*1.55)
   Object.assign(content.style,{position:'absolute',inset:'0'})
   content.style[({Links:'left',Rechts:'right',Unten:'bottom'})[i.captionPosition]||'top']=gap+'px'
   paint(content,child,(i.w*sx-(side?gap:0))/child.w,(i.h*sy-(side?0:gap))/child.h,local,[...stack,child],instance)
  }else paint(box,child,i.w*sx/child.w,i.h*sy/child.h,local,[...stack,child],instance)
 }
 }else if(i.kind==='Polygon'&&Array.isArray(i.points)){
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
 svg.setAttribute('viewBox','0 0 100 100')
 svg.setAttribute('preserveAspectRatio','none')
 svg.setAttribute('aria-hidden','true')
 svg.classList.add('polygonSurface')
 const polygon=document.createElementNS(svg.namespaceURI,'polygon')
 polygon.setAttribute('points',i.points.map(point=>point.join(',')).join(' '))
 polygon.setAttribute('fill',i.fillPath&&box.style.backgroundColor||i.fill||'#93c7c0')
 polygon.setAttribute('stroke',i.strokePath&&box.style.borderColor||i.stroke||'#365b69')
 polygon.setAttribute('stroke-width',String(i.border??1))
 polygon.setAttribute('vector-effect','non-scaling-stroke')
 svg.append(polygon)
 box.append(svg)
 if(!preview&&original===selected&&selection.size===1&&stack.length===1){
  for(const [index,[x,y]] of i.points.entries()){
   const grip=el(box,'button','','polygonPoint')
   grip.type='button'
   grip.setAttribute('aria-label','Polygonpunkt '+(index+1))
   const location=value=>'clamp(10px, '+value+'%, calc(100% - 10px))'
   Object.assign(grip.style,{left:location(x),top:location(y)})
   grip.onpointerdown=event=>{
    if(event.button!==0)return
    event.stopPropagation()
    const {width,height}=svg.getBoundingClientRect()
    if(!width||!height)return
    let changed=false
    drag(event,(dx,dy)=>{
     if(!changed){
      if(Math.hypot(dx,dy)<2)return
      snapshot();changed=true
     }
     const next=[Math.min(100,Math.max(0,x+100*dx/width)),Math.min(100,Math.max(0,y+100*dy/height))]
     original.points[index]=next
     grip.style.left=location(next[0])
     grip.style.top=location(next[1])
     polygon.setAttribute('points',original.points.map(point=>point.join(',')).join(' '))
    },()=>{if(changed){draw();inspect()}})
   }
  }
 }
 box.style.background='transparent'
 box.style.border='0'
 }else if(i.kind==='PageMenu'){
 const menu=el(box,'nav','','pageMenu')
 menu.setAttribute('aria-label',i.text||'Seitenmenü')
 if(!i.links?.length)el(menu,'small','Menüeinträge in den Eigenschaften anlegen')
 const categories=new Map()
 for(const link of i.links||[]){
  const category=link.category?.trim()||''
  if(!categories.has(category))categories.set(category,[])
  categories.get(category).push(link)
 }
 for(const [category,links] of categories){
  if(category)el(menu,'strong',category,'quickCategory')
  for(const link of links){
   const target=pages.find(candidate=>candidate.name===link.target)
   const source=p.items.find(item=>item.id===link.actionItem)
   const actions=source?.hmiActions
   const active=!link.actionItem&&target===page
   const control=btn(menu,link.title||source?.text||link.target||'Seite auswählen',()=>{
    if(!preview)return
    if(source&&actions?.length){
     if(source.event!=='Keine'&&!hidden(source,args)&&!condition(source.disabledWhen,args))runHmiActions(actions,args,source)
    }else if(target&&!link.actionItem)openPage(target)
   },active?'active':'')
   control.disabled=!preview||(link.actionItem?!actions?.length||source.event==='Keine'||hidden(source,args)||condition(source.disabledWhen,args):!target)
   if(active)control.setAttribute('aria-current','page')
   if(link.feedback){
    const value=valueAt(resolve(link.feedback,args))
    const label=value===true?'Ein':value===false?'Aus':'Unbekannt'
    el(control,'small',label,value===true?'quickStatus active':'quickStatus')
   }
  }
 }
 }else if(i.kind==='Thermostat')renderThermostat(box,i,key,args)
 else if(i.kind==='Blind')renderBlind(box,i,value,args)
 else if(i.kind==='Trend')renderTrend(box,i,key,value)
 else if(i.kind==='Table')table(box,i,key,args,p)
 else if(i.kind==='ComboBoxInteger'&&(i.textListId||Object.keys(i.options||{}).length)){
 const select=el(box,'select')
 select.disabled=!preview||readOnlyPath(i.bind,args)||!canWrite(key)||condition(i.disabledWhen,args)
 el(select,'option','—').value=''
 for(const [id,title] of Object.entries(projectTextList(i.textListId)?.entries||i.options||{}))el(select,'option',title).value=id
 select.value=value??''
 select.onchange=async()=>{
 if(select.value!=='')await submitValue(key,Number(select.value))
 if(live)select.value=liveValues.get(key)??''
 }
 }else if(['SpinControl','ComboBoxInteger'].includes(i.kind)){
 const field=el(box,'input');field.type='number';field.min=i.min??'';field.max=i.max??'';field.step=i.step??1;field.disabled=!preview||readOnlyPath(i.bind,args)||!canWrite(key);field.value=value??''
 field.onchange=()=>{if(field.checkValidity())submitValue(key,Number(field.value));else field.reportValidity()}
 }else if(i.kind==='Histogram'){
 const samples=Array.from({length:Math.min(1000,i.sampleCount??db.constants?.cgvlparam_temphistomaxarr??288)},(_,n)=>valueAt(key+'['+(n+(i.start??1))+']'))
 const numbers=samples.filter(Number.isFinite)
 if(numbers.length<2)box.textContent='Keine Daten'
 else{
 const chart=el(box,'canvas'),ctx=chart.getContext('2d')
 chart.width=800;chart.height=250
 const lo=Math.min(...numbers),hi=Math.max(...numbers)
 ctx.strokeStyle='#168b80';ctx.lineWidth=3;ctx.beginPath()
 samples.forEach((v,n)=>{if(Number.isFinite(v))ctx.lineTo(n*800/samples.length,230-190*(v-lo)/Math.max(.1,hi-lo))})
 ctx.stroke();ctx.fillStyle='#24394b';ctx.font='20px Segoe UI';ctx.fillText(lo.toFixed(1)+' – '+hi.toFixed(1)+' '+(i.unit??'°C'),10,24)
 }
 }else if(['Slider','Potentiometer360'].includes(i.kind)){
 const slider=el(box,'input');slider.type='range';slider.disabled=!preview||readOnlyPath(i.bind,args)||!canWrite(key)
 slider.min=i.min??i.props?.[1404881523]??0;slider.max=i.max??i.props?.[3837067714]??100;slider.step=i.step??i.props?.[440407611]??1;if(i.props?.['2640826223']==='VERTICAL')slider.className='vertical';slider.value=value??0;slider.oninput=()=>status(key+' = '+slider.value)
 slider.onchange=()=>submitValue(key,Number(slider.value))
 }else if(i.kind==='StatusField'){
 const known=typeof value==='boolean'||Number.isFinite(value)
 const owner=describePath(i.bind||'',p)
 const sharedList=projectTextList(i.textListId)
 const members=sharedList?Object.entries(sharedList.entries).map(([number,label])=>[label,number]):i.statusLabels?i.statusLabels.split(/[,\n]/).map(pair=>{
  const [number,...parts]=pair.split('=')
  return [parts.join('=').trim(),number.trim()]
 }).filter(([label,number])=>label&&/^-?\d+$/.test(number)):owner.shape?.enum
 const enumLabel=members?.find(([,number])=>Number(number)===value)?.[0]
 const state=value===true?'on':value===false?'off':known?'value':'unknown'
 box.classList.add('measurement','statusField')
 box.dataset.feedback=state
 if(i.showControlLabel!==false)el(box,'span',i.text||kinds[i.kind],'widgetCaption')
 const label=value===true?'Ein':value===false?'Aus':enumLabel??(known?(members?.length?'Unbekannt ('+value+')':String(value)):'Kein Wert')
 if(i.showFeedback!==false)el(box,'strong',({on:'✓',off:'○',value:'●',unknown:'?'})[state]+' '+(value===true?i.feedbackOn??label:value===false?i.feedbackOff??label:known?label:i.feedbackUnknown??label))
 }else if(instrumentKinds.includes(i.kind))renderInstrument(box,i,value,args)
 else if(['SignalLamp','DigitalDisplay'].includes(i.kind)){
 const m=measurement(value,i)
 box.classList.add('measurement')
 if(i.showControlLabel!==false)el(box,'span',i.text||kinds[i.kind],'widgetCaption')
 if(i.kind==='SignalLamp'){
  box.dataset.feedback=value===true?'on':value===false?'off':'unknown'
  const area=el(box,'span','','lampArea')
  const lamp=el(area,'span','','signalLamp')
  const dynamic=i.lampPath&&plcColor(valueAt(resolve(i.lampPath,args)))
  const paint=dynamic||(value===true?i.lampOn:value===false?i.lampOff:i.lampUnknown)
  if(paint){
   lamp.style.backgroundColor=paint
   if(value===true)lamp.style.boxShadow='0 0 0 1px #52667b,0 0 9px '+paint+'66'
   else if(value!==false)lamp.style.backgroundImage='repeating-linear-gradient(45deg,transparent 0 4px,#ffffff70 4px 8px)'
  }
  area.style.justifyItems=({Links:'start',Rechts:'end'})[i.controlAlign]||'center'
  area.style.setProperty('--diameter',Math.min(100,Math.max(1,i.lampSize??95))+'%')
 }
 if(i.showFeedback!==false)el(box,'strong',i.kind==='SignalLamp'?(value===true?i.feedbackOn??'Ein':value===false?i.feedbackOff??'Aus':i.feedbackUnknown??'—'):m.label)
 }else{
 if(i.kind==='Meter360'){
  const meter=el(box,'meter')
  meter.min=i.min??0;meter.max=i.max??100;meter.value=value??0
  meter.style.width='90%'
  el(box,'span',measurement(value,i).label)
 }else{
 if(i.kind==='Checkbox'&&i.text)box.style.fontSize=Math.max(6,Math.min(i.size*sy*1.25,(i.w*sx-15)/(i.text.length*.56)))+'px'
 if(i.kind==='Checkbox'){box.classList.add(value?'checked':'unchecked');box.classList.toggle('unknown',value===undefined)}
 const t=i.text||i.targets?.[0]||(i.kind==='PushSwitch'?key.split('.').at(-1):'')
 const format=pattern=>pattern.replace(/%[-.\d]*[a-z]/ig,token=>{
  const digits=token.match(/\.(\d+)f/i)
  return digits&&Number.isFinite(value)?value.toFixed(Math.min(12,+digits[1])):String(value??'—')
 })
 if(toolFeatures(i).formatted&&key&&i.valueFormat){
  if(i.showControlLabel!==false&&i.text)el(box,'span',i.text,'widgetCaption')
  el(box,'span',format(i.valueFormat),'formattedValue')
 }else if(toolFeatures(i).formatted&&i.showControlLabel===false){
  const legacy=original.text||''
  box.textContent=key?(/%[-.\d]*[a-z]/i.test(legacy)?format(legacy):String(value??'—')):''
 }else box.textContent=caption!=null?String(caption):/%[-.\d]*[a-z]/i.test(t)?format(t):
  (i.kind==='Button'||i.kind==='Checkbox'||i.activeWhen)&&t?t:value??(t||i.hint||'')
 }
 }
 if(i.kind==='DipSwitch'&&!preview){box.textContent=value?'Aus':'Ein'}
 const design=i.kind==='Button'&&i.event==='Modusschalter'?
  (controlMode(i,key)===1?'Drehschalter':'Drucktaster'):
  i.design||box.dataset.design||(i.kind==='RotarySwitch'?'Drehschalter':'')
 if(!design&&['PushSwitch','Button','DipSwitch'].includes(i.kind)&&(i.showFeedback||i.feedback||i.controlAlign)){
  const state=i.feedback?valueAt(resolve(i.feedback,args)):value
  box.dataset.feedback=state===true?'on':state===false?'off':'unknown'
  if(i.showControlLabel===false)box.textContent=''
  if(i.showFeedback)el(box,'small',state===true?i.feedbackOn??'Ein':state===false?i.feedbackOff??'Aus':i.feedbackUnknown??'Keine Rückmeldung')
  if(i.controlAlign)box.style.justifyItems=({Links:'start',Rechts:'end'})[i.controlAlign]||'center'
 }
 if(design){
  const feedback=i.feedback?valueAt(resolve(i.feedback,args)):value
  box.dataset.design=design
  box.dataset.feedback=feedback===true?'on':feedback===false?'off':'unknown'
  box.replaceChildren()
  box.dataset.controlAlign=i.controlAlign||'Mitte'
  box.style.setProperty('--control-size',Math.max(1,Math.min(i.h*sy*.66,i.w*sx*.52))+'px')
  if(i.showControlLabel!==false)el(box,'span',i.text||design,'widgetCaption')
  const momentary=i.kind==='PushSwitch'&&!i.feedback
  const label=feedback===undefined||feedback===null?'Keine Rückmeldung':
   momentary?(feedback?'Gedrückt':'Drücken'):(feedback===true?'Ein':'Aus')
  if(i.showFeedback)el(box,'small',feedback===true?(i.feedbackOn??(momentary?'Gedrückt':'Ein')):
   feedback===false?(i.feedbackOff??(momentary?'Drücken':'Aus')):(i.feedbackUnknown??label))
  if(preview){
   box.dataset.command=resolve(i.command,args)||key
   const pending=pendingWrites.has(box.dataset.command)
   box.setAttribute('aria-busy',String(pending))
  }
 }
 const overlayTitle=toolFeatures(i).overlay&&(i.captionPath||i.showControlLabel===true||i.captionPosition)
 if(overlayTitle&&i.showControlLabel!==false){
  const title=String(caption??i.text??'')
  if(title)el(box,'span',title,'boundCaption')
 }
 const placement=i.captionPosition&&i.captionPosition!=='Automatisch'?i.captionPosition:
  box.querySelector(':scope > .boundCaption')?'Oben':''
 if(i.showControlLabel===false){
  box.querySelector(':scope > .widgetCaption,:scope > .boundCaption,:scope > .trendHeading > .widgetCaption')?.remove()
  if(!design&&!i.showFeedback&&['Button','PushSwitch','DipSwitch','Checkbox'].includes(i.kind)&&!i.image)box.textContent=''
 }else if(placement){
  const captionNode=box.querySelector(':scope > .widgetCaption,:scope > .boundCaption,:scope > .trendHeading > .widgetCaption')
  if(captionNode){
   if(i.kind==='Trend')box.prepend(captionNode)
   box.dataset.caption=placement
   box.style.setProperty('--caption-side',i.w*sx*.42+'px')
   if(design){
    const vertical=['Oben','Unten'].includes(placement)
    const freeHeight=i.h*sy-(vertical?i.size*sy*1.95:0)
    box.style.setProperty('--control-size',Math.max(1,Math.min(freeHeight*.72,i.w*sx*.44))+'px')
   }
  }else if(['Button','Checkbox','PushSwitch','Label','Textfield','Rectangle','GroupBox'].includes(i.kind)){
   box.dataset.textPosition=placement
  }
 }
 if(i.foldWithMenu)box.classList.add('menuMember')
 if(i.kind==='Drawer'&&!child)el(box,'span','Unterseite in Datenbindung wählen')
 if(preview&&!panelLink&&!box.classList.contains('navbutton')&&i.kind!=="Table"&&i.kind!=='Drawer')interaction(box,i,key,args,p)
 else if(!preview&&stack.length===1)box.onpointerdown=e=>flow?select(original,e.shiftKey):move(e,original)
 }
}
function fit(){manual=null;desk.scrollTo(0,0);draw()}
function zoom(f,x=desk.clientWidth/2,y=desk.clientHeight/2){
 const px=(desk.scrollLeft+x-canvas.offsetLeft)/scale,py=(desk.scrollTop+y-canvas.offsetTop)/scale
 manual=Math.max(.05,Math.min(6,f));draw()
 desk.scrollLeft=canvas.offsetLeft+px*scale-x;desk.scrollTop=canvas.offsetTop+py*scale-y
}
$('fit').onclick=fit;$('zoom').onclick=()=>zoom(1);$('plus').onclick=()=>zoom(scale*1.25);$('minus').onclick=()=>zoom(scale/1.25)
$('snap').onclick=()=>$('snap').classList.toggle('active')
function pan(on){body.classList.toggle('panning',on);$('pan').classList.toggle('active',on);$('pointer').classList.toggle('active',!on)}
$('pointer').onclick=()=>pan(false);$('pan').onclick=()=>pan(true)
desk.onwheel=e=>{
 if(preview||!e.ctrlKey)return
 e.preventDefault();const r=desk.getBoundingClientRect()
 zoom(scale*Math.exp(-e.deltaY*.002),e.clientX-r.left,e.clientY-r.top)
}
desk.addEventListener('pointerdown',e=>{
 if(preview)return
 if(e.button===1||space||$('pan').classList.contains('active')){
 const l=desk.scrollLeft,t=desk.scrollTop
 drag(e,(x,y)=>desk.scrollTo(l-x,t-y))
 }else if(e.target===desk||e.target===canvas)select(null)
},true)
desk.ondragover=e=>{if(!preview)e.preventDefault()}
desk.ondrop=e=>{
 e.preventDefault()
 if(preview)return
 const r=canvas.getBoundingClientRect()
 const x=snap((e.clientX-r.left)/scale),y=snap((e.clientY-r.top)/scale)
 const template=e.dataTransfer.getData('text/twinvis-widget')
 const widget=library().find(entry=>entry.id+'@'+entry.version===template)
 if(widget){add(widget.kind,x,y,widget);return}
 const binding=e.dataTransfer.getData('text/twinvis-binding')
 if(binding){
  const {path,type}=JSON.parse(binding)
  const declared=describePath(path,page)
  const inferred=declared.shape||typeShape(type)
  const dimensions=declared.dims||[]
  const array=dimensions.length>0
  const structure=!!inferred.fields.length
  const numeric=/^(?:u?(?:s|d|l)?int|byte|word|dword|lword|real|lreal)$/i.test(inferred.key)
  const ids=array?[]:inferred.key==='bool'?['lamp','state','rocker','push']:
   inferred.enum?['state']:numeric?['numeric','speed','half','bar','level','trend']:[]
  const picker=$('dropOptions');picker.replaceChildren()
  const finish=(kind,preset)=>{add(kind,x,y,preset,path);$('dropDialog').close()}
  for(const id of ids){
   const entry=widgets.find(candidate=>candidate.id===id)
   const preset=id==='state'&&inferred.enum?{...entry,config:{...entry.config,statusLabels:statusMapText(inferred.enum)}}:entry
   btn(picker,entry.name,()=>finish(entry.kind,preset))
  }
  if(dimensions.length===1){
   const [start,count]=dimensions[0]
   const columns=inferred.fields.filter(([,type,dims])=>!dims?.length&&!typeShape(type).fields.length&&!typeShape(type).dims.length)
    .map(([field])=>field).join(', ')
   btn(picker,'Tabelle',()=>finish('Table',{name:'Tabelle',version:'1.0.0',config:{start,count,columns}}))
  }
  if(dimensions.length>1)el(picker,'p','Wähle ein Element aus dem mehrdimensionalen Array.','fieldHint')
  if(!array&&!structure)btn(picker,'Textanzeige',()=>finish('Label'))
  if(!array&&structure)el(picker,'p','Wähle ein Unterfeld der Struktur.','fieldHint')
  $('dropPath').textContent=path
  $('dropDialog').showModal()
  return
 }
 const kind=e.dataTransfer.getData('text/twinvis')
 if(Object.hasOwn(kinds,kind))add(kind,x,y)
}

function snap(n){const step=$('snap').classList.contains('active')?8:1;return Math.round(n/step)*step}
function selectionBounds(){
 const items=[...selection]
 const left=Math.min(...items.map(item=>item.x))
 const top=Math.min(...items.map(item=>item.y))
 return {x:left,y:top,w:Math.max(...items.map(item=>item.x+item.w))-left,h:Math.max(...items.map(item=>item.y+item.h))-top}
}
function groupedSelection(){
 return selection.size>1&&selected?.groupId&&[...selection].every(item=>item.groupId===selected.groupId&&!item.locked)
}
function handles(){
 if(preview)return
 canvas.querySelectorAll('.handle').forEach(e=>e.remove())
 for(const b of canvas.querySelectorAll(':scope > .item'))b.classList.toggle('selected',selection.has(b.model))
 if(responsive(page)||!selected||selected.tableOwner||selected.locked||selection.size>1&&!groupedSelection())return
 const extent=selectionBounds()
 for(const [x,y,d] of [[0,0,'nw'],[.5,0,'n'],[1,0,'ne'],[1,.5,'e'],[1,1,'se'],[.5,1,'s'],[0,1,'sw'],[0,.5,'w']]){
 const h=el(canvas,'div','','handle')
 Object.assign(h.style,{cursor:d+'-resize',left:(extent.x+x*extent.w)*scale+'px',top:(extent.y+y*extent.h)*scale+'px'})
 h.onpointerdown=e=>move(e,selected,d)
 }
}
function move(e,i,d=''){
 if(e.button!==0)return
 if(!d&&(!selection.has(i)||e.ctrlKey||e.shiftKey))select(i,e.ctrlKey||e.shiftKey)
 if(!selection.has(i)||i.locked)return
 const moving=new Set(selection)
 if(!d)for(const child of page.items)if(child.parent&&[...moving].some(item=>item.id===child.parent))moving.add(child)
 const extent=d&&groupedSelection()?selectionBounds():null
 const initial=[...moving].filter(a=>!a.locked).map(a=>[a,{...a}])
 let moved=false
 drag(e,(dx,dy,m)=>{
 if(!moved&&Math.hypot(dx,dy)<3)return
 if(!moved){snapshot();moved=dragging=true}
 for(const [item,o] of initial){
 const x=dx/scale,y=dy/scale
 if(!d){item.x=snap(o.x+x);item.y=snap(o.y+y)}
 if(extent){
  const left=d.includes('w')?Math.min(extent.x+extent.w-2,snap(extent.x+x)):extent.x
  const top=d.includes('n')?Math.min(extent.y+extent.h-2,snap(extent.y+y)):extent.y
  const right=d.includes('e')?Math.max(extent.x+2,snap(extent.x+extent.w+x)):extent.x+extent.w
  const bottom=d.includes('s')?Math.max(extent.y+2,snap(extent.y+extent.h+y)):extent.y+extent.h
  const widthRatio=(right-left)/extent.w,heightRatio=(bottom-top)/extent.h
  item.x=left+(o.x-extent.x)*widthRatio;item.y=top+(o.y-extent.y)*heightRatio
  item.w=o.w*widthRatio;item.h=o.h*heightRatio
  continue
 }
 if(d.includes('e'))item.w=Math.max(2,snap(o.w+x))
 if(d.includes('s'))item.h=Math.max(2,snap(o.h+y))
 if(d.includes('w')){item.x=Math.min(o.x+o.w-2,snap(o.x+x));item.w=o.w+o.x-item.x}
 if(d.includes('n')){item.y=Math.min(o.y+o.h-2,snap(o.y+y));item.h=o.h+o.y-item.y}
 if(m.shiftKey&&d==='se')item.h=Math.max(2,Math.round(item.w*o.h/o.w))
 }
 for(const b of canvas.querySelectorAll(':scope > .item'))if(moving.has(b.model))geometry(b,b.model,scale,scale)
 handles();status('X '+i.x+'   Y '+i.y+'　·　'+i.w+' × '+i.h)
 },()=>{dragging=false;if(moved){draw();inspect()}})
}
function geometry(b,i,sx,sy){
 Object.assign(b.style,{left:i.x*sx+'px',top:i.y*sy+'px',width:Math.max(1,i.w*sx)+'px',height:Math.max(1,i.h*sy)+'px',fontSize:Math.max(7,i.size*sy*1.25)+'px'})
 const s=b.style
 if(i.fill)s.background=i.fill
 if(i.color)s.color=i.color
 if(i.stroke)s.borderColor=i.stroke
 if(i.border!=null)s.border=i.border*sx+'px solid '+(i.stroke||'#52677e')
 if(i.radius!=null)s.borderRadius=i.radius*sx+'px'
 if(i.alpha!=null)s.opacity=i.alpha/100
 if(i.font)s.fontFamily=i.font
 if(i.bold)s.fontWeight=700
 if(i.italic)s.fontStyle='italic'
 if(i.align){s.setProperty('--caption-align',i.align);s.textAlign=i.align;s.justifyItems=i.align==='left'?'start':i.align==='right'?'end':'center'}
 if(i.rotation)s.transform='rotate('+i.rotation+'deg)'
}
let floorFilter='',floorChosen='',activeDetail=null
function roomTitle(id){
 return id.replace(/^c(?:LEDRelais|LEDDimm|Jalousie_|Heizkreis|LED)/,'').replace(/([a-z])([A-Z0-9])/g,'$1 $2').replace(/Kueche/g,'Küche').replace(/^WC(\w)/,'WC $1').replace(/(EG|OG)$/,'').trim()
}
function quickControls(panel,details){
 const frame=details.model,model=pages.find(p=>p.name===frame.targets[0])
 if(!model)return
 const args=Object.fromEntries(Object.entries(frame.args).map(([k,v])=>[k,resolve(v,{})]))
 const shutter=model.name.includes('Jalousie'),temp=model.name.includes('Thermo')
 const names={bVisHoch:shutter?'↑ Hoch':'Ein',bVisRunter:shutter?'↓ Runter':'Aus',bVisStartPos:'Position anfahren',bBoost:'Boost',diSollPosVisu:'Zielposition',diSollTempVisu:'Farbtemperatur',diSollDimVisu:'Helligkeit',lrTargetTemp:'Solltemperatur',lrActTemp:'Raumtemperatur',sLastUpdateTemp:'Letztes Update',iStatusDimm:'Dimmwert',iStatusDimmKW:'Kaltweiß',iStatusDimmWW:'Warmweiß',bSetDimmVisu:'Helligkeit setzen',bSetTempVisu:'Farbtemperatur setzen'}
 const section=el(panel,'div','','quick')
 section.dataset.actor=Object.values(args).join('|')
 const toggles=el(section,'div','','taprow')
 const seen=new Set()
 for(const i of model.items){
 if(!i.bind||hidden(i,args))continue
 const key=resolve(i.bind,args),field=key.split('.').at(-1)
 if(field==='sName'||seen.has(key))continue
 const value=valueAt(key),label=names[field]||i.text||field
 if(['Button','PushSwitch'].includes(i.kind)){
 const b=el(toggles,'button',label)
 b.title=key
 const tap=i.kind==='PushSwitch'||action(i,'SignatureName')==='Visu_TapInput'
 b.disabled=!(tap?(canWrite(key,'press')||canWrite(key,'pulse')):canWrite(key))||condition(i.disabledWhen,args)
 if(b.disabled)b.title+=' · gesperrt'
 interaction(b,i,key,args,model)
 seen.add(key)
 }else if(['Slider','Potentiometer360'].includes(i.kind)){
 const row=el(section,'label',label)
 const v=el(row,'strong',String(value??'—')+(temp?' °C':''))
 const f=el(row,'input');f.type='range';f.title=key
 f.min=i.min??(temp?16:0);f.max=i.max??(temp?30:100);f.step=i.step??(temp?0.5:1)
 f.value=value??f.min;f.disabled=readOnlyPath(i.bind,args)||!canWrite(key)||condition(i.disabledWhen,args)
 f.oninput=()=>v.textContent=f.value+(temp?' °C':'')
 f.onchange=async()=>{await submitValue(key,Number(f.value));if(live)draw()}
 seen.add(key)
 }else if(i.kind==='Rectangle'&&names[field]&&!model.items.some(x=>x.bind===i.bind&&x.kind!=='Rectangle')){
 const r=el(section,'div',label,'reading')
 r.title=key;el(r,'strong',String(value??'—')+(field==='lrActTemp'?' °C':''))
 seen.add(key)
 }
 }
 const light=args.stLEDRelaisStatus||args.stLEDDimmStatus
 if(light){
  const on=valueAt(light+'.bStatusEin')
  const row=el(section,'div','Licht','reading')
  el(row,'strong',on===true?'Ein':on===false?'Aus':'—').classList.toggle('lightLabel',on===true)
 }
 if(shutter){
 const key=args.stJalousieStatus+'.iStatusZeitwegProz',percent=valueAt(key)
 const r=el(section,'div','Istposition','reading')
 r.title=key;el(r,'strong',Number.isFinite(percent)?percent+' %':'—')
 }

}


function floorOverview(){
 const imported=legacyPresentation(page)&&/^Vis_(EG|OG)Grundriss$/.test(page.name)
 if(!(page.shortcuts??imported))return
 const floor=page.shortcutTitle||(imported?(page.name.includes('EG')?'Erdgeschoss':'Obergeschoss'):page.name)
 const shownTasters=imported&&canvas.querySelector(':scope > [data-target="Frame_Taster_Status"]')
 const toggle=imported&&canvas.querySelector(':scope > .DipSwitch')
 const details=imported&&canvas.querySelector(':scope > [data-target$="_Bedien"]')
 const buttons=[...canvas.querySelectorAll(':scope > .item')].filter(b=>b.classList.contains('panelLink')||b.model?.shortcutCategory?.trim()||imported&&b.dataset.target?.startsWith('BTN_'))
 const groups=new Map()
 for(const b of buttons){
 const category=b.model.shortcutCategory?.trim()||(b.classList.contains('panelLink')?'Geräte':'')
 if(category){
  if(!groups.has(category))groups.set(category,[])
  groups.get(category).push([b.model.shortcutTitle||b.dataset.name||b.model.alias||b.model.text||b.dataset.target||kinds[b.model.kind],b])
  continue
 }
 const family=b.dataset.target.split('_')[1]
 const kind=({Licht:'Licht',Dimm:'Dimmer',Jalousie:'Jalousien',Thermo:'Heizung'})[family]
 if(!kind)continue
 if(!groups.has(kind))groups.set(kind,[])
 const ref=Object.values(b.model.args)[0]?.match(/\[([^\]]+)\]/)?.[1]||''
 const name=ref.replace(/^c(?:LEDRelais|LEDDimm|Jalousie_|Heizkreis|LED)/,'').replace(/([a-z])([A-Z0-9])/g,'$1 $2').replace(/Kueche/g,'Küche').replace(/^WC(\w)/,'WC $1').replace(/(EG|OG)$/,'').trim()
 groups.get(kind).push([name||b.model.hint||b.model.id,b])
 }
 if(!groups.size)return
 const sheet=preview&&desk.clientWidth<=650
 const outer=sheet?el(desk,'section','','floorSheet portable'):canvas
 const panel=el(outer,'section','','overview')
 if(sheet)collapsible(outer,panel,'floor-sheet/'+page.name,'Schnellzugriff',false,false)
 panel.style.fontSize=Math.max(9,scale*23)+'px'
 if(!preview)panel.style.pointerEvents='none'
 if(!sheet&&preview&&desk.clientHeight>desk.clientWidth&&manual===null){
 const panelTop=canvas.offsetTop+page.h*scale+12
 desk.append(panel)
 panel.classList.add('portable')
 panel.style.cssText='top:'+panelTop+'px;height:'+Math.max(260,desk.clientHeight-panelTop-14)+'px'
 }
 const selectedTile=preview&&buttons.find(b=>b.classList.contains('panelLink')&&b.model.id===activeDetail&&!b.inert)
 if(selectedTile){
  const item=selectedTile.model
  const child=pages.find(candidate=>candidate.name===item.targets[0])
  const header=el(panel,'div','','floorActions')
  el(header,'strong',selectedTile.dataset.name||selectedTile.textContent)
  btn(header,'Übersicht',()=>{activeDetail=null;draw()})
  const area=el(panel,'section','','panelDetail')
  const surface=el(area,'div','','panelSurface')
  const fit=Math.max(.35,(area.clientWidth||panel.clientWidth||320)/child.w)
  Object.assign(surface.style,{width:child.w*fit+'px',height:child.h*fit+'px'})
  paint(surface,child,fit,fit,frameArguments(child,item.args,{},page),[page,child],[page.name,item.id])
  return
 }
 if(preview)activeDetail=null
 if(preview&&details){
  details.style.opacity='0'
  details.inert=true
 }
 if(preview&&toggle){
   const header=el(panel,'div','','floorActions')
   if(shownTasters){
    const taster=shownTasters.model
    const child=pages.find(candidate=>candidate.name===taster.targets[0])
    shownTasters.hidden=true
    if(child){
     el(header,'strong',floor+' · Taster')
     toggle.style.cssText='';header.append(toggle)
     const section=el(panel,'div','','tasterPane')
     const width=Math.max(140,Math.min(panel.clientWidth||page.w*scale*.35,child.w*scale*1.35)-22)
     const fit=width/child.w
     Object.assign(section.style,{width:width+'px',height:(child.h*fit)+'px'})
     paint(section,child,fit,fit,frameArguments(child,taster.args,{},page),[page,child])
     return
    }
   }
   toggle.style.cssText='';header.append(toggle)
 }
 if(details){
 if(!preview){panel.classList.add('detailTitle');el(panel,'strong',floorChosen||floor);return}
 const bar=el(panel,'div','','detailTitle')
 const feedback=Object.entries(details.model.args).find(([name])=>/Status$/i.test(name))
 const path=feedback&&resolve(feedback[1],{})
 const actorName=path&&(String(valueAt(path+'.sName')??'').trim()||db.labels?.[path])
 const heading=el(bar,'strong',actorName||floorChosen||floor)
 heading.title=heading.textContent
 const selectedButton=buttons.find(b=>Object.values(b.model.args).some(expr=>resolve(expr,{})===path))
 if(selectedButton)selectedButton.classList.add('chosenActor')
 btn(bar,'Übersicht',()=>{
 for(const k of values.keys())if(/^GVL_Visu\.bVisu.*Ausblenden$/i.test(k))localSet(k,true)
 floorChosen='';draw()
 })
 quickControls(panel,details)
 return
 }
 const h=el(panel,'div','','floorTitle')
 el(h,'small','SCHNELLZUGRIFF')
 el(h,'strong',floor)
 const filters=el(panel,'div','','filters')
 if(!groups.has(floorFilter))floorFilter=groups.keys().next().value
 for(const kind of groups.keys()){
 if(!groups.has(kind))continue
 btn(filters,kind,()=>{floorFilter=kind;draw()},kind===floorFilter?'active':'')
 }
 const list=el(panel,'section','','rooms')
 for(const [name,b] of groups.get(floorFilter)){
 const r=btn(list,'',()=>{floorChosen=name;b.click()})
 if(b.model.shortcutCategory||b.classList.contains('panelLink')){
  if(b.onpointerdown&&!b.onclick){
   r.onclick=null
   r.onpointerdown=b.onpointerdown
   r.onkeydown=b.onkeydown
  }
  r.disabled=b.inert||(!b.onclick&&!b.onpointerdown)
 }
 const on=b.classList.contains('light-on')||b.dataset.feedback==='on'||!!(b.model.shortcutFeedback&&condition(b.model.shortcutFeedback,{}))
 r.classList.toggle('light-on',on)
 const src=b.querySelector('img')?.src
 if(src){const img=el(r,'img');img.src=src;img.alt=''}
 el(r,'span',name)
 if(on)el(r,'small','Ein','lightLabel')
 el(r,'small','›').setAttribute('aria-hidden','true')
 }
}


const introKey='twinvis.intro.'+project
$('deviceWidth').onchange=fit
function emptyPageGuide(){
 if(preview||page.items.length||localStorage.getItem(introKey)==='hidden')return
 const guide=el(canvas,'section','','emptyGuide')
 el(guide,'h2','Deine erste Schaltfläche')
 el(guide,'p','Füge eine Schaltfläche hinzu, verbinde die SPS und wähle unter Datenbindung die BOOL-Variable zum Umschalten.')
 btn(guide,'Schaltfläche einfügen',()=>add('Button'),'primary')
 btn(guide,'Gerätebaustein einfügen',()=>add('Frame',undefined,undefined,widgets.find(w=>w.id==='device-feedback')))
 btn(guide,'Überspringen',()=>{localStorage.setItem(introKey,'hidden');draw()})
 btn(guide,live?'Variablen ansehen':'SPS verbinden',()=>showPane(live?'tree':'adsPane'))
}
const scrollPositions=new Map()
let renderedPage='',renderedFilter='',deferredDraw=false
const runtimePointers=new Map()
let redrawFrame=0
function flushDeferredDraw(){
 if(!deferredDraw||runtimePointers.size||redrawFrame)return
 redrawFrame=requestAnimationFrame(()=>{
  redrawFrame=0
  if(deferredDraw)draw()
 })
}
function releaseRuntimePointer(id){
 const pointer=runtimePointers.get(id)
 if(!pointer)return
 clearTimeout(pointer.timer)
 runtimePointers.delete(id)
 flushDeferredDraw()
}
if(preview){
 // Keep the native click target mounted until the browser has dispatched the click.
 desk.addEventListener('pointerdown',event=>{
  if(event.button!==0)return
  clearTimeout(runtimePointers.get(event.pointerId)?.timer)
  runtimePointers.set(event.pointerId,{ended:false})
 },true)
 window.addEventListener('pointerup',event=>{
  const pointer=runtimePointers.get(event.pointerId)
  if(!pointer)return
  pointer.ended=true
  const delay=event.pointerType==='touch'?350:0
  pointer.timer=setTimeout(()=>releaseRuntimePointer(event.pointerId),delay)
 },true)
 window.addEventListener('click',event=>{
  if(!event.detail)return
  if(runtimePointers.get(event.pointerId)?.ended)releaseRuntimePointer(event.pointerId)
  else if(event.pointerId==null){
   for(const [id,pointer] of runtimePointers)if(pointer.ended)releaseRuntimePointer(id)
  }
 },true)
 window.addEventListener('pointercancel',event=>releaseRuntimePointer(event.pointerId),true)
 window.addEventListener('pointermove',event=>{
  if(event.buttons===0&&!runtimePointers.get(event.pointerId)?.ended)releaseRuntimePointer(event.pointerId)
 },true)
 window.addEventListener('blur',()=>{
  for(const id of runtimePointers.keys())releaseRuntimePointer(id)
 })
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden)for(const id of runtimePointers.keys())releaseRuntimePointer(id)
 })
}
let navCollapsed=false
let navGesture=null
const runtimeFrame=()=>page.fit||'Einpassen'
const openDrawers=new Map()
function collapsible(parent,content,key,title,initial=true,opensDown=true){
 const button=btn(parent,'',()=>show(!openDrawers.get(key)),'drawerHandle')
 let start
 function show(open){
  openDrawers.set(key,open)
  button.textContent=(open?'▾ ':'▸ ')+title
  button.setAttribute('aria-expanded',String(open))
  content.classList.toggle('drawerClosed',!open)
  content.inert=!open
 }
 button.onpointerdown=e=>{start=e.clientY;button.setPointerCapture(e.pointerId)}
 button.onpointerup=e=>{
  if(start!==undefined&&Math.abs(e.clientY-start)>=20){
   show((e.clientY>start)===opensDown)
   button.addEventListener('click',event=>event.stopImmediatePropagation(),{capture:true,once:true})
  }
  start=undefined
 }
 button.onpointercancel=()=>{start=undefined}
 show(openDrawers.get(key)??initial)
 return button
}
function addRuntimeNavigation(){
 if(!preview)return
 const elements=[...canvas.querySelectorAll('.menuMember')]
 if(!elements.length)return
 const disabled=new Map(elements.map(node=>[node,node.inert]))
 const show=fold=>{
  navCollapsed=fold
  for(const node of elements){
   node.classList.toggle('navFolded',fold)
   node.inert=fold||disabled.get(node)
  }
  handle.textContent=fold?'⌃ Menü':'⌄ Menü'
  handle.setAttribute('aria-expanded',String(!fold))
 }
 const handle=btn(canvas,'',()=>show(!navCollapsed),'navigationHandle')
 handle.onpointerdown=e=>{navGesture=e.clientY;handle.setPointerCapture(e.pointerId)}
 handle.onpointerup=e=>{
  if(navGesture===null||Math.abs(e.clientY-navGesture)<20){navGesture=null;return}
  show(e.clientY>navGesture)
  navGesture=null
  handle.addEventListener('click',event=>event.stopImmediatePropagation(),{capture:true,once:true})
 }
 handle.onpointercancel=()=>{navGesture=null}
 show(navCollapsed)
}
function scrollAreas(){
 const areas=new Map()
 for(const node of desk.querySelectorAll('.Table,.rooms,.quick,.panelDetail')){
  const parents=[]
  for(let parent=node;parent&&parent!==desk;parent=parent.parentElement)if(parent.model)parents.unshift(parent.model.id)
  const key=node.matches('.Table')?parents.join('/'):(node.matches('.rooms')?'rooms/'+renderedFilter:'quick/'+node.dataset.actor)
  areas.set(renderedPage+'/'+key,node)
 }
 return areas
}
desk.addEventListener('focusout',flushDeferredDraw)
function draw(){
 if(dragging||body.classList.contains('workspaceClosed'))return
 if(runtimePointers.size&&page.name===renderedPage){deferredDraw=true;return}
 if(live&&page.name===renderedPage&&desk.querySelector('input:focus,select:focus')){deferredDraw=true;return}
 deferredDraw=false
 for(const [key,node] of scrollAreas())scrollPositions.set(key,[node.scrollLeft,node.scrollTop])
 renderedPage=page.name
 desk.querySelector(':scope > .portable')?.remove()
 dependencies.clear()
 renderedTrends.clear()
 tableDependencies.clear()
 const w=desk.clientWidth,h=desk.clientHeight
 const pad=production?0:16
 const device=!production&&Number($('deviceWidth').value)
 const scaleX=Math.min(w-2*pad,device||Infinity)/page.w,scaleY=(h-2*pad)/page.h
 const cover=preview&&runtimeFrame()==='Ausfüllen'&&!manual
 scale=manual||Math.max(.001,cover?Math.max(scaleX,scaleY):preview&&runtimeFrame()==='Originalgröße'?1:Math.min(scaleX,scaleY))
 const origin=(available,size)=>cover?(available-size*scale)/2:Math.max(pad,(available-size*scale)/2)
 const flow=responsive(page)
 const flowWidth=flow?Math.max(200,Math.min(w-2*pad,Number($('deviceWidth').value)||Infinity)):0
 const width=flow?flowWidth:page.w*scale
 const height=flow?flowLayout(page,width).height:page.h*scale
 canvas.classList.toggle('flowLayout',flow)
 canvas.replaceChildren();Object.assign(canvas.style,{width:width+'px',height:height+'px',left:(flow?(w-width)/2:origin(w,page.w))+'px',top:(flow?pad:preview&&h>w&&page.shortcuts&&manual===null?pad:origin(h,page.h))+'px',background:page.fill||''})
 $('zoom').textContent=Math.round(scale*100)+' %'
 paint(canvas,page,flow?width/page.w:scale,scale,page.previewArgs||{},[page]);floorOverview();addRuntimeNavigation();emptyPageGuide()
 desk.querySelector('.cropWarning')?.remove()
 if(cover&&!production&&!flow){
  const bounds=desk.getBoundingClientRect()
  const clipped=[...canvas.querySelectorAll('.item')].some(node=>{
   const operable=node.onclick||node.onpointerdown||node.matches('.Table,.Drawer')||
    node.querySelector(':scope > input,:scope > select,:scope > button')
   if(!operable||node.closest('[inert],[hidden]'))return false
   const area=node.getBoundingClientRect()
   return area.width&&area.height&&(area.left<bounds.left||area.top<bounds.top||area.right>bounds.right||area.bottom>bounds.bottom)
  })
  if(clipped)el(desk,'div','Bedienelemente liegen teilweise außerhalb der Vorschau. Ändere das Bildformat oder wähle „Einpassen“.','cropWarning')
 }
 renderedFilter=floorFilter
 for(const [key,node] of scrollAreas()){
  const position=scrollPositions.get(key)
  if(position)node.scrollTo(...position)
  node.renderRows?.()
 }
 refreshBindings()
 handles()
}
function remove(){
 if(!selected)return
 const deleted=new Set([...selection].filter(i=>!i.locked).map(i=>i.id))
 snapshot();page.items=page.items.filter(i=>!deleted.has(i.id)&&!deleted.has(i.tableOwner));select(null);draw()
}
function paste(){
 if(!clipboard.length)return
 snapshot();selection.clear()
 const groupIds=new Map(),ids=new Map(clipboard.map(item=>[item.id,crypto.randomUUID()]))
 function remapGroup(id){
  if(!groupIds.has(id))groupIds.set(id,crypto.randomUUID())
  return groupIds.get(id)
 }
 for(const a of clipboard){
 const i=structuredClone(a);i.id=ids.get(a.id);i.x+=16;i.y+=16;i.locked=false
 if(i.groupId)i.groupId=remapGroup(i.groupId)
 if(i.groupHistory)i.groupHistory=i.groupHistory.map(remapGroup)
 for(const link of i.links||[])if(ids.has(link.actionItem))link.actionItem=ids.get(link.actionItem)
 page.items.push(i);selection.add(i);selected=i
 }
 inspect();draw();list()
}
function duplicate(){clipboard=structuredClone([...selection]);paste()}
window.addEventListener('keydown',e=>{
 if(preview||body.classList.contains('workspaceClosed')||document.querySelector('dialog[open]')||e.target.matches('input,select,textarea'))return
 const k=e.key.toLowerCase(),ctrl=e.ctrlKey||e.metaKey
 const shortcuts=ctrl?{s:()=>$('save').click(),z:()=>$('undo').click(),y:()=>$('redo').click(),d:duplicate,c:()=>clipboard=structuredClone([...selection]),v:paste,a:()=>{selection.clear();page.items.forEach(i=>selection.add(i));selected=page.items.at(-1);inspect();handles()}}:
 {delete:remove,escape:()=>{select(null);pan(false)},f:fit,f8:()=>$('focus').click(),h:()=>pan(true),v:()=>pan(false),' ':()=>space=true,'+':()=>$('plus').click(),'-':()=>$('minus').click()}
 if(Object.hasOwn(shortcuts,k)){e.preventDefault();shortcuts[k]();return}
 if(selected&&k.startsWith('arrow')){
 e.preventDefault();snapshot()
 const step=e.shiftKey?10:1
 for(const i of selection)if(!i.locked){i.x+=step*((k==='arrowright')-(k==='arrowleft'));i.y+=step*((k==='arrowdown')-(k==='arrowup'))}
 draw();inspect()
 }
})
window.addEventListener('keyup',e=>{if(e.key===' ')space=false})
window.addEventListener('blur',()=>space=false)
const folded=new Set(['Anordnung','Dynamik','Verhalten','TwinCAT-Aktionen','TwinCAT-Eigenschaften'])
if(project!=='homeautomation')folded.delete('Verhalten')
function editFolder(){
 const dialog=$('folderDialog')
 $('folderName').value=pageFolder(page)
 $('folderChoices').replaceChildren()
 for(const path of foldersFor([...pages.map(pageFolder),...(settings.pageFolders||[])]))el($('folderChoices'),'option',path)
 $('folderTitle').textContent=page.name+' verschieben'
 dialog.showModal();$('folderName').select()
}
$('movePage').onclick=()=>{
 const folder=folderPath($('folderName').value)
 if(folder!==pageFolder(page)){snapshot();page.folder=folder}
 $('filter').value='';revealPage();showPane('pages');inspect()
}
const colorKeys=new Set(['fillPath','colorPath','strokePath','lampPath'])
function toolFeatures(i){
 const kind=i.kind
 const frame=['Frame','TabControl','Drawer'].includes(kind)
 const shape=['Line','Polygon'].includes(kind)
 const readout=[...instrumentKinds,'Meter360','SignalLamp','Trend','StatusField','DigitalDisplay','Histogram'].includes(kind)
 const input=['Slider','SpinControl','Potentiometer360','ComboBoxInteger'].includes(kind)
 return {
  frame,shape,readout,input,
  title:!shape&&kind!=='Drawer',
  variable:(!frame&&!shape&&!['Image','PageMenu'].includes(kind))||!!i.bind,
  actions:(!frame&&!readout&&!input&&!['Table','PageMenu','Thermostat','Blind'].includes(kind))||!!i.event||!!i.hmiActions?.length,
  overlay:frame||input||['Table','PageMenu','Image','Histogram','Meter360'].includes(kind),
  formatted:['Textfield','Label','Rectangle','Rounded Rectangle','Ellipse','GroupBox'].includes(kind)
 }
}
function inspect(){
 if(preview||body.classList.contains('workspaceClosed'))return
 showPath()
 const p=$('inspector'),i=selected||page
 const scroll=p.ref===i?p.scrollTop:0;
 if(p.ref!==i)$('propSearch').value='';p.ref=i;p.replaceChildren()
 const heading=el(p,'div',selection.size>1?selection.size+' Elemente':selected?kinds[i.kind]||i.kind:'Seite','heading')
 el(heading,'small',i.alias||i.id?.slice(0,16)||page.name)
 function group(name){
 const d=el(p,'details');d.open=!folded.has(name);el(d,'summary',name)
 d.ontoggle=()=>{if(d.isConnected&&!$('propSearch').value)d.open?folded.delete(name):folded.add(name)}
 return el(d,'section','','fields')
 }
 function field(parent,title,key,def='',opts=null,obj=i){
 const l=el(parent,'label',title)
 const container=opts==='bind'?el(l,'span','','fieldbind'):l
 const f=el(container,Array.isArray(opts)?'select':'input')
 if(Array.isArray(opts)){for(const v of opts)el(f,'option',v)}
 else f.type=opts==='color'?'color':typeof def==='boolean'?'checkbox':typeof def==='number'?'number':'text'
 if(f.type==='checkbox')f.checked=obj[key]??def
 else f.value=obj[key]??def
 f.title=title;f.setAttribute('aria-label',title)
 if(obj===selected&&selection.size>1&&[...selection].some(item=>(item[key]??def)!==(i[key]??def))){
  if(f.type==='checkbox')f.indeterminate=true
  else {f.value='';f.placeholder='Verschieden'}
 }
 if(opts==='bind'){
 if(key!=='bind'&&obj===i){
  const type=key.endsWith('Path')&&!['namePath','captionPath'].includes(key)?'DWORD / DINT · RGB':{captionPath:'STRING / WSTRING',namePath:'STRING / WSTRING',setpoint:'Numerisch',targetValue:'Numerisch',index:'Ganzzahl'}[key]||'BOOL'
  f.placeholder=type
  f.title=title+' · '+type
 }
 f.onfocus=()=>{bindObj=obj;bindKey=key}
 const b=btn(container,'',()=>{bindObj=obj;bindKey=key;showPane('tree')})
 b.title='Variable auswählen';icon(b,'tree')
 }
 f.onchange=()=>{
 let value=f.type==='checkbox'?f.checked:f.type==='number'?Number(f.value):f.value
 if(f.type==='number'){
 if((instrumentKinds.includes(i.kind)||i.kind==='Trend')&&(key==='min'||key==='max')){
  const {lo,hi}=measurement(undefined,i)
  if(!f.value||!Number.isFinite(value)||(key==='min'?value>=hi:value<=lo)){
   status('Das Skalenmaximum muss größer als das Minimum sein.')
   f.value=obj[key]??def
   return
  }
 }
 if(i.kind==='Thermostat'&&['setpointMin','setpointMax','setpointStep'].includes(key)){
  const invalid=!f.value||!Number.isFinite(value)||(key==='setpointMin'?value>=(i.setpointMax??35):
   key==='setpointMax'?value<=(i.setpointMin??5):value<=0)
  if(invalid){status('Sollwertgrenzen und Schrittweite prüfen.');f.value=obj[key]??def;return}
 }
 if(key==='durationSeconds')value=Math.min(3600,Math.max(10,value))
 if(['w','h','size','count'].includes(key))value=Math.max(1,value)
 if(key==='lampSize')value=Math.min(100,Math.max(1,value))
 if(key==='sampleCount')value=Math.max(1,Math.min(1000,Math.floor(value)))
 if(key==='alpha')value=Math.min(100,Math.max(0,value))
 if(['border','radius'].includes(key))value=Math.max(0,value)
 f.value=value
 }
 snapshot()
 if(obj===selected&&selection.size>1)for(const item of selection){if(!item.locked||key==='locked')item[key]=value}
 else obj[key]=value
 draw();if(pane==='pages')list()
 }
 return f
 }
 function arrangement(){
 const order=group('Anordnung')
 if(selection.size>1&&!groupedSelection()&&[...selection].every(item=>!item.locked&&!item.tableOwner)){
  btn(order,'Auswahl gruppieren',()=>{
   snapshot()
   const id=crypto.randomUUID()
   for(const item of selection){
    if(item.groupId)(item.groupHistory??=[]).push(item.groupId)
    item.groupId=id
   }
   inspect();draw();list()
  })
 }
 if(groupedSelection()){
  btn(order,'Gruppe auflösen',()=>{
   snapshot()
   for(const item of selection){
    const inner=item.groupHistory?.pop()
    if(inner)item.groupId=inner
    else delete item.groupId
    if(!item.groupHistory?.length)delete item.groupHistory
   }
   select(selected);draw();list()
  })
 }

 for(const [title,top] of [['Nach vorn',true],['Nach hinten',false]])btn(order,title,()=>{snapshot();const others=page.items.filter(x=>!selection.has(x));page.items=top?[...others,...selection]:[...selection,...others];draw();list()})
 btn(order,'Duplizieren · Strg+D',duplicate);btn(order,'Löschen · Entf',remove,'danger')
 }
 const a=group('Position und Größe')
 if(selected){
 const xy=el(a,'div','','pair');field(xy,'X','x',0);field(xy,'Y','y',0)
 }
 const wh=el(a,'div','','pair');field(wh,'B','w',100).title='Breite';field(wh,'H','h',40).title='Höhe'
 if(!selected){
 const pageLayout=group('Seitenlayout')
 field(pageLayout,'Anordnung','layout','Fest',['Fest','Raster','Zeile','Spalte']).onchange=e=>{
  snapshot();page.layout=e.target.value;fit();inspect()
 }
 if(responsive(page)){
  field(pageLayout,'Spalten im Raster','columns',3)
  field(pageLayout,'Minimale Kartenbreite','cardWidth',230)
 }else field(pageLayout,'Runtime-Größe','fit','Einpassen',['Einpassen','Ausfüllen','Originalgröße'])
 btn(pageLayout,'Einführung anzeigen',()=>{localStorage.removeItem(introKey);draw()})
 if((page.layout||'Fest')==='Fest'){
  field(pageLayout,'Frames als Kartenraster','cardGrid',false).addEventListener('change',inspect)
  if(page.cardGrid){
   field(pageLayout,'Kartenspalten','columns',3).min=1
   field(pageLayout,'Platz für Kopfzeile','gridTop',0).min=0
   field(pageLayout,'Platz für Fußzeile','gridBottom',0).min=0
  }
 }
 const shortcutDefault=legacyPresentation(page)&&/^Vis_(EG|OG)Grundriss$/.test(page.name)
 field(pageLayout,'Schnellzugriff','shortcuts',shortcutDefault).addEventListener('change',inspect)
 if(page.shortcuts??shortcutDefault)field(pageLayout,'Titel im Schnellzugriff','shortcutTitle').placeholder=page.name
 field(a,'Hintergrund','fill','#f5f8fa','color')
 btn(a,'Ordner ändern',editFolder)
 btn(a,'Schnittstelle bearbeiten',()=>editInterface(page))
 return
 }
 field(a,'Drehung °','rotation',0);field(a,'Gesperrt','locked',false)
 if(selection.size>1){
 const box=group('Ausrichten')
 for(const [label,k] of [['Linksbündig','x'],['Oben','y'],['Gleiche Breite','w'],['Gleiche Höhe','h']])btn(box,label,()=>{snapshot();for(const item of selection)if(!item.locked)item[k]=i[k];inspect();draw()})
 }
 if(selection.size>1){
  field(a,'Deckkraft %','alpha',100)
  field(a,'Linienstärke','border',1)
  arrangement()
  if($('propSearch').value)$('propSearch').oninput()
  p.scrollTop=scroll
  return
 }
 if(i.tableOwner)btn(a,'Zur Tabelle',()=>select(page.items.find(t=>t.id===i.tableOwner)))
 const text=group('Inhalt')
 const features=toolFeatures(i),hasCaption=features.title
 field(text,'Name','alias')
 field(text,'Tooltip','hint')
 const labels=hasCaption?group('Beschriftung'):null
 if(labels){
  field(labels,'Beschriftung anzeigen','showControlLabel',!features.overlay||!!(i.captionPath||i.captionPosition))
  field(labels,'Beschriftung','text').addEventListener('change',()=>{
   if(features.overlay&&i.showControlLabel==null){i.showControlLabel=true;draw();inspect()}
  })
  if(features.formatted){
   const format=field(labels,'Wertformat','valueFormat')
   format.placeholder='Optional · %.1f °C'
   format.title='Mit %s den Wert oder mit %.1f eine Dezimalstelle unter dem Titel anzeigen'
  }
  field(labels,'Beschriftung aus Variable','captionPath','','bind')
  field(labels,'Beschriftungsposition','captionPosition','Automatisch',['Automatisch','Oben','Unten','Links','Rechts'])
  const align=field(labels,'Ausrichtung','align','center',['left','center','right'])
  for(const option of align.options){const key=option.value;option.value=key;option.textContent={left:'Links',center:'Mitte',right:'Rechts'}[key]}
 }
 if(i.kind==='Image'||i.kind==='Frame'&&i.panelDetail){
  const images=project==='homeautomation'?Array.from({length:18},(_,n)=>'asset'+n+'.png'):[]
  const available=[...new Set(['',...images,...pages.flatMap(p=>p.items.map(item=>item.image).filter(Boolean))])]
  field(text,'Bild','image','',available)
  const label=el(text,'label','Bild importieren')
  const upload=el(label,'input')
  upload.type='file';upload.accept='image/png,image/jpeg,image/webp'
  upload.onchange=async()=>{
   const picture=upload.files[0],origin=page
   if(!picture)return
   if(picture.size>8000000){status('Bild darf höchstens 8 MB groß sein');return}
   try{
    const reader=new FileReader()
    const base64=await new Promise((ok,fail)=>{
     reader.onload=()=>ok(reader.result.split(',')[1]);reader.onerror=fail
     reader.readAsDataURL(picture)
    })
    const saved=await request('/media',{type:picture.type,base64})
    if(page!==origin||!origin.items.includes(i))return
    snapshot();i.image=saved.path;draw();inspect()
   }catch(error){status(error.message)}
  }
 }
 const data=group(features.frame?'Unterseite und Schnittstelle':i.kind==='Table'?'Tabellendaten':'Datenbindung')
 p.insertBefore(data.parentElement,a.parentElement)
 const binding=features.variable?field(data,'Variable','bind','','bind'):null
 if(features.formatted)field(data,'Ersatztext','fallbackText').placeholder='Wenn der Wert fehlt'
 field(data,'Name aus Variable','namePath','','bind')

 const numeric=['Potentiometer360','Slider','SpinControl','ComboBoxInteger','Meter360','Gauge','BarGauge','Level','Trend','Thermostat','Blind','DigitalDisplay']
 const expected=['Button','Checkbox','PushSwitch','RotarySwitch','SignalLamp','DipSwitch'].includes(i.kind)?'BOOL':
  numeric.includes(i.kind)?'Numerischer SPS-Typ':i.kind==='StatusField'?'BOOL oder ENUM':i.kind==='Table'?'ARRAY':i.kind==='Histogram'?'ARRAY numerischer Werte':'BOOL, Zahl oder Text'
 if(binding){
  const type=['Wert setzen','Eingabe'].includes(i.event)?'BOOL, Zahl oder Text':['Tasten','Umschalten'].includes(i.event)?'BOOL':expected
  binding.placeholder=type
  binding.title='Variable · '+type
 }
 if(['StatusField','ComboBoxInteger'].includes(i.kind)){
  const lists=settings.textLists||[]
  const pick=field(data,'Projekttextliste','textListId','',['',...lists.map(list=>list.id)])
  for(const option of pick.options){
   const id=option.value
   if(!id)continue
   option.value=id
   option.textContent=projectTextList(id).name
  }
 }
 if(i.kind==='StatusField'){
  field(data,'Statusnamen (optional)','statusLabels').placeholder='0=Aus, 1=Bereit, 2=Störung'
 }
 if(i.kind==='Thermostat'){
  field(data,'Sollwertvariable','setpoint','','bind').placeholder='Optional · numerisch'
  for(const [name,,label] of thermostatStates)field(data,label,name,'','bind').placeholder='Optional · BOOL'
  field(data,'Einheit','unit','°C')
  field(data,'Nachkommastellen','precision',1)
  field(data,'Sollwert Minimum','setpointMin',5).step='any'
  field(data,'Sollwert Maximum','setpointMax',35).step='any'
  field(data,'Schrittweite Plus/Minus','setpointStep',.5).step='any'
 }
 if(i.kind==='Blind'){
  for(const [name,label] of blindCommands)field(data,'Befehl '+label,name,'','bind').placeholder='Optional · BOOL'
  field(data,'Fährt auf','movingUp','','bind').placeholder='Optional · BOOL'
  field(data,'Fährt ab','movingDown','','bind').placeholder='Optional · BOOL'
  field(data,'Störung','fault','','bind').placeholder='Optional · BOOL'
 }
 if(i.kind==='ComboBoxInteger'){
 const pick=field(data,'Textliste','listname','',['',...Object.keys(db.lists||{})])
 pick.addEventListener('change',()=>{i.options=db.lists?.[i.listname]||{};draw();inspect()})
 for(const [k,v] of Object.entries(i.options||{}))field(data,'Wert '+k,k,'',null,i.options)
 }
 if(i.kind==='Histogram'){
  field(data,'Erster Index','start',1)
  field(data,'Werte (max. 1000)','sampleCount',db.constants?.cgvlparam_temphistomaxarr??288).max=1000
  field(data,'Einheit','unit','°C')
 }
 if(['Button','PushSwitch','RotarySwitch','DipSwitch'].includes(i.kind)){
  const designs=Object.keys(controlDesigns).filter(name=>(controlDesigns[name]==='PushSwitch')===(i.kind==='PushSwitch'))
  field(data,'Design','design',i.kind==='RotarySwitch'?'Drehschalter':'',['',...designs])
  field(data,'Rückmeldung','feedback','','bind').placeholder='Optional · BOOL'
 }
 if(i.kind==='SignalLamp'){
  const lamp=group('Leuchtfläche')
  field(lamp,'Lampengröße %','lampSize',95).max=100
  field(lamp,'Farbe Ein','lampOn','#168659','color')
  field(lamp,'Farbe Aus','lampOff','#a5afb8','color')
  field(lamp,'Farbe ohne Rückmeldung','lampUnknown','#a5afb8','color')
  field(lamp,'Leuchtfarbe aus Variable','lampPath','','bind')
 }
 if(['Button','PushSwitch','RotarySwitch','DipSwitch','SignalLamp','StatusField','DigitalDisplay'].includes(i.kind)){
  const feedbackGroup=group('Rückmeldung und Zustand')
  field(feedbackGroup,i.kind==='DigitalDisplay'?'Messwert anzeigen':'Zustandstext anzeigen','showFeedback',['SignalLamp','StatusField','DigitalDisplay'].includes(i.kind)).addEventListener('change',inspect)
  if(i.kind!=='DigitalDisplay'&&(i.showFeedback??['SignalLamp','StatusField'].includes(i.kind))){
  field(feedbackGroup,'Text bei TRUE','feedbackOn','Ein')
  field(feedbackGroup,'Text bei FALSE','feedbackOff','Aus')
  field(feedbackGroup,'Text ohne Rückmeldung','feedbackUnknown',i.kind==='SignalLamp'?'—':'Keine Rückmeldung')
  }
  field(feedbackGroup,['SignalLamp','StatusField','DigitalDisplay'].includes(i.kind)?'Anzeige ausrichten':'Schalter ausrichten','controlAlign','Mitte',['Links','Mitte','Rechts'])
 }
 if(i.command||['Umschalten','Tasten'].includes(i.event)){
  const command=field(data,'Schaltvariable','command','','bind')
  command.placeholder='Optional · eigene BOOL-Variable'
  command.title='Wenn leer, wird die Anzeigevariable verwendet.'
 }
 if(i.kind==='Table'){
 field(data,'Erster Index','start',1);field(data,'Zeilen','count',8);field(data,'Zeilenindex','index','','bind')
 field(data,'Indexziel','indexMode','Lokal',['Lokal','ADS'])
 if(!i.index)btn(data,'Eigene Auswahl pro Fenster anlegen',()=>{
  let n=1
  while(localDefinitions().some(entry=>entry.name.toLowerCase()==='auswahl_'+n))n++
  const entry={id:'local_'+crypto.randomUUID().replaceAll('-',''),name:'Auswahl_'+n,type:'DINT',initial:i.start??1}
  rememberEdit([{page:structuredClone(page),locals:structuredClone(localDefinitions())},'tableSelection',i.id])
  settings.localVariables=[...localDefinitions(),entry]
  i.index=localReference(entry);i.indexMode='Lokal'
  localSet(i.index,entry.initial)
  list();inspect();draw()
 })
 if(i.index){
  const local=localDefinition(i.index)
  const path=i.bind&&i.bind+'['+i.index+']'
  el(data,'small',local?'Fensterbezogen · '+local.name:i.indexMode==='ADS'?'Gemeinsame SPS-Auswahl':'Lokale Auswahl')
  if(path){
   const code=el(data,'code',path)
   const connect=el(data,'details','','bindingTrace')
   el(connect,'summary','Detail-Frame verknüpfen')
   const candidates=pages.filter(child=>child!==page).flatMap(child=>
    pageInterface(child).filter(port=>checkFrameBinding(port,path,page).state==='valid').map(port=>({child,port})))
   if(!candidates.length)el(connect,'small','Lege eine Unterseite mit einem Parameter vom Typ der Tabellenzeile an. Prüfe den Arraypfad und den Index.')
   else{
    const picker=el(connect,'select')
    picker.setAttribute('aria-label','Detailseite und Parameter')
    for(const {child,port} of candidates)el(picker,'option',child.name+' · '+port.name)
    btn(connect,'Verknüpften Frame einfügen',()=>{
     const {child,port}=candidates[picker.selectedIndex]
     const reaches=(p,seen=new Set())=>{
      if(p===page)return true
      if(!p||seen.has(p))return false
      seen.add(p)
      return p.items.some(item=>[...(item.targets||[]),...(item.tabs||[]).map(t=>t.target)].some(name=>reaches(pages.find(v=>v.name===name),seen)))
     }
     if(reaches(child))return status('Diese Verknüpfung würde einen Frame-Kreis erzeugen.')
     const w=Math.min(child.w,page.w),h=Math.min(child.h,page.h)
     const right=i.x+i.w+12
     const frame={kind:'Frame',id:crypto.randomUUID(),targets:[child.name],args:{[port.name]:path},w,h,
      x:right+w<=page.w?right:Math.min(i.x,page.w-w),y:Math.min(right+w<=page.w?i.y:i.y+i.h+12,page.h-h)}
     snapshot();page.items.push(frame);select(frame);draw();list()
     status('Verknüpft · '+child.name+' · '+port.name)
    })
   }
   code.style.overflowWrap='anywhere'
   btn(data,'Pfad für Detail-Frame kopieren',async()=>{
    try{await navigator.clipboard.writeText(path);status('Detailpfad kopiert')}
    catch{const range=document.createRange();range.selectNodeContents(code);getSelection().removeAllRanges();getSelection().addRange(range);status('Mit Strg+C kopieren')}
   })
  }
 }
 field(data,'Textfarbe je Zeile (Feld)','rowTextColor')
 field(data,'Hintergrund je Zeile (Feld)','rowBackground')
 field(data,'Farbspalte (optional)','colorColumn')
 field(data,'Spalten','columns','').addEventListener('change',()=>inspect())
 const columns=group('Tabellenspalten')
 p.insertBefore(columns.parentElement,data.parentElement.nextSibling)
 const names=(i.columns||'').split(',').map(name=>name.trim()).filter(Boolean)
 const changeColumns=next=>{
  snapshot()
  i.columns=next.join(', ')
  inspect();draw()
 }
 for(const [index,name] of names.entries()){
  const entry=el(columns,'fieldset')
  el(entry,'legend',name)
  const presentation=i.columnPresentation?.[name]||{}
  const title=field(entry,'Spaltentitel','title','',null,{...presentation})
  title.onchange=()=>{
   snapshot()
   i.columnPresentation={...i.columnPresentation,[name]:{...i.columnPresentation?.[name],title:title.value.trim()}}
   draw()
  }
  const format=el(entry,'details')
  el(format,'summary','Breite und Status')
  const weight=field(format,'Breitenanteil','weight',0,null,{...presentation})
  weight.min=0;weight.max=12;weight.title='0 für automatische Breite, 1 bis 12 für relative Anteile'
  const role=field(format,'BOOL-Anzeige','stateRole','Automatisch',['Automatisch','Ein/Aus','Störung','Status'],{...presentation})
  weight.onchange=role.onchange=()=>{
   snapshot()
   const next={...i.columnPresentation?.[name],weight:Math.max(0,Math.min(12,Math.round(Number(weight.value)||0))),stateRole:role.value}
   weight.value=next.weight
   i.columnPresentation={...i.columnPresentation,[name]:next}
   draw()
  }
  const control=field(entry,'Zellwerkzeug','control','Anzeige',['Anzeige','Leuchte','Umschalter','Quittieren','Zahleneingabe'],{...presentation})
  control.onchange=()=>{
   snapshot()
   i.columnPresentation={...i.columnPresentation,[name]:{...i.columnPresentation?.[name],title:title.value.trim(),control:control.value}}
   draw();inspect()
  }
  if(!['Quittieren','Umschalter','Leuchte'].includes(presentation.control)){
  if(presentation.control!=='Zahleneingabe'){
  const textList=field(entry,'Zelltextliste','textListId','',['',...(settings.textLists||[]).map(list=>list.id)],{...presentation})
  for(const option of textList.options){
   const id=option.value
   if(!id)continue
   option.value=id
   option.textContent=projectTextList(id).name
  }
  textList.onchange=()=>{
   snapshot()
   i.columnPresentation={...i.columnPresentation,[name]:{...i.columnPresentation?.[name],textListId:textList.value}}
   draw()
  }
  }
  const limits=presentation.control==='Zahleneingabe'?[['Zellminimum','min',0],['Zellmaximum','max',100]]:[['Dezimalstellen','decimals',2]]
  for(const [label,key,initial] of limits){
   const input=field(entry,label,key,initial,null,{...presentation})
   input.step=key==='decimals'?'1':'any'
   input.onchange=()=>{
    if(!input.value||!Number.isFinite(input.valueAsNumber))return
    const next={...i.columnPresentation?.[name],[key]:input.valueAsNumber}
    if((next.min??0)>(next.max??100)){status('Zellminimum und Zellmaximum prüfen');return}
    snapshot();i.columnPresentation={...i.columnPresentation,[name]:next};draw()
   }
  }
  }
  if(index>0)btn(entry,'Spalte nach oben',()=>{
   const next=[...names]
   next[index-1]=name;next[index]=names[index-1]
   changeColumns(next)
  })
  btn(entry,'Spalte entfernen',()=>changeColumns(names.filter((_,position)=>position!==index)))
 }
 const available=(describePath(i.bind,page).shape?.fields||[]).map(([name])=>name).filter(name=>!names.includes(name))
 const choice=el(el(columns,'label','Neues Spaltenfeld'),available.length?'select':'input')
 if(available.length)for(const name of available)el(choice,'option',name)
 else choice.placeholder='SPS-Feldname'
 btn(columns,'Spalte hinzufügen',()=>{
  const name=choice.value.trim()
  if(!/^[A-Za-z_]\w*$/.test(name)||names.some(existing=>existing.toLowerCase()===name.toLowerCase())){
   status('Eindeutigen SPS-Feldnamen auswählen');return
  }
  changeColumns([...names,name])
 })
 for(const cell of page.items.filter(t=>t.tableOwner===i.id))btn(data,'Zelle · '+cell.bind.split('.').at(-1),()=>select(cell))
 }
 function inspectFrameBindings(container,child,args){
  if(!child)return
  const declared=pageInterface(child)
  for(const param of declared){
   const bindingKey=Object.keys(args).find(key=>key.toLowerCase()===param.name.toLowerCase())||param.name
   const input=field(container,param.name,bindingKey,'','bind',args)
   input.title=param.direction+' '+iecType(param.type,param.dims)
   input.placeholder=iecType(param.type,param.dims)
   const check=el(container,'small','','binding-check')
   const trace=el(container,'details','','bindingTrace')
   el(trace,'summary','Bindungsweg · '+param.name)
   const route=el(trace,'code')
   const update=()=>{
    let resolved=input.value
    for(const scope of [...frameScopes].reverse()){
     resolved=resolved.replace(/(?<![$.\w])\w+/g,key=>{
      const match=Object.keys(scope).find(name=>name.toLowerCase()===key.toLowerCase())
      return match===undefined?key:scope[match]||'⟨offen⟩'
     })
    }
    const display=resolved.replace(/\$\w+/g,key=>localDefinition(key)?.name||key)
    route.textContent=[...frameTrail,page.name,child.name].join(' → ')+'\n'+param.name+' ← '+(input.value||'offen')+'\n'+param.direction+' · '+iecType(param.type,param.dims)+'\nPfad · '+display
    const verdict=checkFrameBinding(param,input.value,page)
    check.textContent=verdict.text
    check.dataset.state=verdict.state
   }
   input.addEventListener('input',update);input.addEventListener('change',update);update()
  }
  for(const name of Object.keys(args))if(!declared.some(p=>p.name.toLowerCase()===name.toLowerCase()))
   field(container,name,name,'','bind',args).title='Vorhandene Verknüpfung'
  btn(container,'Unterseite öffnen',()=>openPage(child,[...frameTrail,page.name],[...frameScopes,args]))
  btn(container,'Schnittstelle der Unterseite',()=>{openPage(child,[...frameTrail,page.name],[...frameScopes,args]);editInterface(child)})
 }
 if(i.kind==='TabControl'&&Array.isArray(i.tabs)){
  const targets=['',...pages.filter(candidate=>candidate!==page).map(candidate=>candidate.name)]
  for(const [index,tab] of i.tabs.entries()){
   const tabGroup=el(data,'details','','tabProperties')
   tabGroup.open=true
   el(tabGroup,'summary',tab.title||'Register '+(index+1))
   field(tabGroup,'Registertitel','title','',null,tab).addEventListener('change',()=>inspect())
   field(tabGroup,'Unterseite','target','',targets,tab).addEventListener('change',()=>inspect())
   inspectFrameBindings(tabGroup,pages.find(candidate=>candidate.name===tab.target),tab.args||{})
   btn(tabGroup,'Register duplizieren',()=>{
    snapshot()
    i.tabs.splice(index+1,0,{...structuredClone(tab),title:tab.title+' · Kopie'})
    inspect();draw()
   })
   btn(tabGroup,'Register entfernen',()=>{snapshot();i.tabs.splice(index,1);inspect();draw()})
  }
  if(!i.tabs.length)btn(data,'Zeitprofile anlegen',()=>{
   const preset=widgets.find(tool=>tool.id==='device-time')
   if(findComponentPage(preset)===page)return status('Zeitprofile auf der übergeordneten Seite anlegen.')
   rememberPages()
   const target=insertComponentPage(preset).name
   i.tabs=['Werktag','Wochenende','Sondertag'].map(title=>({title,target,args:{}}))
   inspect();list();draw()
  })
  btn(data,'Register hinzufügen',()=>{
   snapshot();i.tabs.push({title:'Register '+(i.tabs.length+1),target:'',args:{}});inspect();draw()
  })
 }else if(['Frame','TabControl','Drawer'].includes(i.kind)){
  if(i.kind==='Drawer'){
   field(data,'Grifftext','text')
   field(data,'Beim Start geöffnet','openInitially',true)
   field(data,'Griffposition','handlePosition','Oben',['Oben','Unten'])
  }
  const targetField=field(data,'Unterseite',0,'',['',...pages.map(a=>a.name)],i.targets)
  targetField.addEventListener('change',()=>inspect())
  inspectFrameBindings(data,pages.find(p=>p.name===i.targets[0]),i.args||{})
  if(i.kind==='Frame'){
   if(page.shortcuts||i.panelDetail){
    const access=group('Schnellzugriff')
    field(access,'Details im Schnellzugriff','panelDetail',false).addEventListener('change',inspect)
    if(i.panelDetail){
     field(access,'Kategorie','shortcutCategory').placeholder='Geräte'
     field(access,'Menütitel','shortcutTitle').placeholder=i.targets[0]||'Unterseite'
     el(access,'small','Die Kachel öffnet die verbundene Unterseite mit ihren Parametern in der Seitenleiste.')
    }
   }
   const frameState=group('Rahmenzustand')
   if(page.cardGrid)field(frameState,'Außerhalb des Rasters','fixedFrame',false)
   field(frameState,'Eingeschaltet wenn','frameOn','','bind')
   field(frameState,'Störung wenn','frameFault','','bind')
   const display=field(frameState,'Darstellung in Runtime','frameView',i.positionPath?'Position':'Unterseite',['Unterseite','Position','Temperatur','Navigation'])
   display.addEventListener('change',inspect)
   if(display.value==='Navigation'){
    field(frameState,'Navigationstext','navigationText').placeholder=i.targets[0]||'Seitenname'
    field(frameState,'Navigationsziel','destination',action(i,'Assign33')||'',['',...pages.map(p=>p.name)])
   }
   if(display.value==='Temperatur'){
    field(frameState,'Temperaturwert','temperaturePath','','bind').placeholder='Zahl · °C'
    for(const [name,,label] of thermostatStates)field(frameState,label,name,'','bind').placeholder='Optional · BOOL'
   }
   if(display.value==='Position'){
   const pos=field(frameState,'Positionsanzeige','positionPath','','bind')
   pos.placeholder='Optional · 0 bis 100 %'
   pos.title='Ersetzt in der Runtime den Frame durch eine Positionsanzeige. Nur für reine Anzeigeframes.'
   }
  }
  const current=pages.find(candidate=>candidate.name===i.targets[0])
  if(current?.toolPackage){
   const versions=library().filter(tool=>tool.component&&tool.id===current.toolPackage.id)
   const selector=el(el(data,'label','Paketversion'),'select')
   selector.setAttribute('aria-label','Paketversion')
   for(const tool of versions)el(selector,'option',tool.version)
   if(!versions.some(tool=>tool.version===current.toolPackage.version))el(selector,'option',current.toolPackage.version)
   selector.value=current.toolPackage.version
   selector.onchange=()=>{
    const version=versions.find(tool=>tool.version===selector.value)
    selector.value=current.toolPackage.version
    if(version)changeComponentVersion(i,current,version)
   }
  }

 }
 if(i.kind==='PageMenu'){
  const menu=group('Seitenmenü')
  const targets=['',...pages.map(candidate=>candidate.name)]
  for(const [index,link] of (i.links||[]).entries()){
   const entry=el(menu,'div','','pageMenuEntry')
   field(entry,'Menütext','title','',null,link)
   field(entry,'Kategorie','category','',null,link)
   field(entry,'Rückmeldung (BOOL)','feedback','','bind',link)
   const sources=page.items.filter(item=>item!==i&&item.hmiActions?.length)
   const source=field(entry,'Gemeinsame Aktionsfolge','actionItem','',['',...sources.map(item=>item.id)],link)
   for(const option of source.options){
    const id=option.value
    if(!id)continue
    option.value=id
    const item=sources.find(candidate=>candidate.id===id)
    option.textContent=item.alias||item.text||kinds[item.kind]||id
   }
   field(entry,'Menüziel','target','',targets,link)
   btn(entry,'Eintrag '+(index+1)+' entfernen',()=>{snapshot();i.links.splice(index,1);inspect();draw()})
  }
  btn(menu,'Menüeintrag hinzufügen',()=>{
   snapshot();(i.links??=[]).push({title:'',target:''});inspect();draw()
  })
 }
 if([...instrumentKinds,'DigitalDisplay','Meter360','Trend'].includes(i.kind)){
  const measure=group('Messwert')
  field(measure,'Einheit','unit');field(measure,'Nachkommastellen','precision',1)
  field(measure,'Skala Minimum','min',0).step='any';field(measure,'Skala Maximum','max',100).step='any'
  if(i.kind==='Trend'){
   const length=field(measure,'Zeitfenster in Sekunden','durationSeconds',60)
   length.min=10;length.max=3600
  }
  if(i.kind==='Gauge'){
   field(measure,'Kreisbogen (Grad)','arc',270)
  }
  if(instrumentKinds.includes(i.kind)){
   field(measure,'Sollwertvariable','targetValue','','bind')
   const fixed=field(measure,'Fester Sollwert','targetSetpoint',0)
   fixed.value=i.targetSetpoint??''
   fixed.placeholder='Optional'
   fixed.step='any'
   fixed.onchange=()=>{
    snapshot()
    if(Number.isFinite(fixed.valueAsNumber))i.targetSetpoint=fixed.valueAsNumber
    else delete i.targetSetpoint
    draw()
   }
   field(measure,'Grundfarbe','zoneColor',(i.theme||document.body.dataset.theme)==='Retro'?'#3d7158':'#23836b','color')
   editInstrumentZones(measure,i)
  }
 }
 if(i.kind==='Polygon'&&Array.isArray(i.points)){
  const shape=group('Polygonpunkte')
  const points=el(shape,'textarea')
  points.setAttribute('aria-label','Polygonpunkte in Prozent')
  points.value=i.points.map(point=>point.join(', ')).join('\n')
  el(shape,'small','Je Zeile X, Y in Prozent von 0 bis 100. Mindestens drei Punkte.','fieldHint')
  btn(shape,'Punkt ergänzen',()=>{
   if(i.points.length>=100)return
   const [first,second]=i.points
   snapshot()
   i.points.splice(1,0,first.map((value,index)=>(value+second[index])/2))
   draw();inspect()
  })
  btn(shape,'Letzten Punkt entfernen',()=>{
   if(i.points.length<=3)return
   snapshot();i.points.pop();draw();inspect()
  })
  btn(shape,'Punkte übernehmen',()=>{
   const parsed=points.value.trim().split(/\r?\n/).map(line=>line.split(',').map(part=>part.trim()))
   if(parsed.length<3||parsed.length>100||parsed.some(point=>point.length!==2||point.some(value=>!/^\d+(?:\.\d+)?$/.test(value)||Number(value)>100))){
    status('Drei bis hundert gültige Polygonpunkte eingeben');return
   }
   snapshot()
   i.points=parsed.map(point=>point.map(Number))
   draw()
  })
 }
 const style=group('Darstellung')
 field(style,'Designfamilie','theme','',['',...themes])
 if(i.kind!=='Line')field(style,'Fläche','fill','#ffffff','color');if(hasCaption)field(style,'Textfarbe','color','#24394b','color')
 field(style,'Rahmen','stroke','#c2d0db','color');field(style,'Linienstärke','border',1)
 if(!features.shape)field(style,'Eckradius','radius',5);field(style,'Deckkraft %','alpha',100)
 if(hasCaption){
 field(style,'Schrift','font','Segoe UI',['Segoe UI','Arial','Consolas','Verdana','Georgia'])
 field(style,'Schriftgröße','size',14);field(style,'Fett','bold',false);field(style,'Kursiv','italic',false)
 }
 const colors=group('Farben aus der SPS')
 if(i.kind!=='Line')field(colors,'Fläche aus Variable','fillPath',i.props?.[401380312]||'','bind')
 if(hasCaption)field(colors,'Textfarbe aus Variable','colorPath',i.props?.[654395497]||'','bind')
 field(colors,'Rahmen aus Variable','strokePath','','bind')
 const dyn=group('Dynamik')
 field(dyn,'Mit Menü einklappen','foldWithMenu',false)
 field(dyn,'Unsichtbar wenn','hidden','','bind');field(dyn,'Gesperrt wenn','disabledWhen','','bind');field(dyn,'Aktiv wenn','activeWhen',i.props?.[1999528970]==='<toggle/tap variable>'?'':i.props?.[1999528970]||'','bind');field(dyn,'Aktivfarbe','activeFill','#12665e','color')
 if(features.actions){
 if(!features.frame&&(page.shortcuts||i.shortcutCategory)){
  const shortcuts=group('Schnellzugriff')
  field(shortcuts,'Kategorie','shortcutCategory').placeholder='Leer zum Ausblenden'
  field(shortcuts,'Menütitel','shortcutTitle').placeholder=i.alias||i.text||kinds[i.kind]
  field(shortcuts,'Menü aktiv wenn','shortcutFeedback','','bind')
 }
 const act=group('Verhalten')
 if(project!=='homeautomation')p.insertBefore(act.parentElement,data.parentElement.nextSibling)
 field(act,'Aktion','event','Automatisch',['Automatisch','Seite öffnen','Umschalten','Tasten','Wert setzen','Eingabe',...(i.kind==='Button'&&!i.hmiActions?.length?['Modusschalter']:[]),'Keine']).addEventListener('change',inspect)
 if(i.event==='Modusschalter'){
  const mode=field(act,'Modusfeld','modeField')
  mode.placeholder='z. B. Betriebsart'
  el(act,'small','Feldname im selben Struct wie der BOOL-Befehl. 0 tastet, 1 schaltet um. Andere oder fehlende Werte sperren die Bedienung.')
 }
 if(i.hmiActions?.length){
  field(act,'Vor den Schritten','beforeActions','Keine',['Keine','Umschalten']).addEventListener('change',inspect)
  el(act,'small',i.beforeActions==='Umschalten'?'Die gebundene BOOL-Variable wird zuerst umgeschaltet. Weitere Schritte folgen erst nach bestätigtem Rücklesen.':'Die Schritte ersetzen die Einzelaktion.')
 }
 for(const [index,action] of (i.hmiActions||[]).entries()){
  const entry=el(act,'fieldset')
  el(entry,'legend','Schritt '+(index+1))
  const guard=field(entry,'Nur wenn','when','','bind',action)
  guard.placeholder='Optional · BOOL'
  guard.addEventListener('change',inspect)
  if(action.when)field(entry,'Erwarteter Zustand','whenState','TRUE',['TRUE','FALSE'],action)
  field(entry,'Aktion im Schritt','kind','Wert setzen',['Wert setzen','Invertieren','Seite öffnen'],action).addEventListener('change',()=>inspect())
  if(action.kind==='Seite öffnen'){
   field(entry,'Seite','destination','',['',...pages.map(candidate=>candidate.name)],action)
  }else{
   const target=field(entry,'Lokale Zielvariable','target','',['',...localDefinitions().map(localReference)],action)
   for(const option of target.options){
    const reference=option.value
    if(!reference)continue
    option.value=reference
    option.textContent=localDefinition(reference)?.name||reference
   }
   if(action.kind!=='Invertieren'){
    field(entry,'Quelle','sourceMode','Konstante',['Konstante','Variable'],action).addEventListener('change',()=>inspect())
    field(entry,'Wert oder Variable','source','',action.sourceMode==='Variable'?'bind':null,action)
   }
  }
  if(index>0)btn(entry,'Nach oben',()=>{
   snapshot()
   const previous=i.hmiActions[index-1]
   i.hmiActions[index-1]=action
   i.hmiActions[index]=previous
   inspect()
  })
  btn(entry,'Schritt entfernen',()=>{snapshot();i.hmiActions.splice(index,1);inspect();draw()})
 }
 if(i.event!=='Modusschalter')btn(act,'Lokale Aktion hinzufügen',()=>{
  snapshot()
  const actions=i.hmiActions??=[]
  actions.push({kind:'Wert setzen',target:'',sourceMode:'Konstante',source:''})
  inspect();draw()
 })
 if(i.event==='Seite öffnen'||(!i.event&&action(i,'Assign33')))field(act,'Zielseite','destination',action(i,'Assign33')||'',['',...pages.map(p=>p.name)])
 if(i.event==='Wert setzen')field(act,'Wert','setValue')
 }
 if(i.event==='Eingabe'||['Slider','SpinControl','Potentiometer360'].includes(i.kind)||action(i,'InputType')){
 const act=group('Eingabebereich')
 field(act,'Minimum','min',Number(action(i,'InputBoxMin')||i.props?.[1404881523]||0));field(act,'Maximum','max',Number(action(i,'InputBoxMax')||i.props?.[3837067714]||100))
 if(['SpinControl','Slider','Potentiometer360'].includes(i.kind))field(act,'Schrittweite','step',Number(i.props?.[440407611]||1))
 }
 arrangement()
 if(i.extraReferences?.length)el(group('Weitere XML-Verweise'),'pre',i.extraReferences.join(', '))
 if(i.actions?.length)el(group('TwinCAT-Aktionen'),'pre',JSON.stringify(i.actions,null,2))
 if(i.props)el(group('TwinCAT-Eigenschaften'),'pre',JSON.stringify(i.props,null,2))
 if($('propSearch').value)$('propSearch').oninput()
 p.scrollTop=scroll
}

$('propSearch').oninput=()=>{
 const q=$('propSearch').value.trim().toLowerCase()
 for(const d of $('inspector').querySelectorAll(':scope > details')){
 const name=d.querySelector('summary').textContent
 const groupHit=name.toLowerCase().includes(q)
 let any=false
 for(const f of d.querySelector('.fields').children){
 const hit=groupHit||f.textContent.toLowerCase().includes(q)||[...f.querySelectorAll('input,select')].some(v=>v.value.toLowerCase().includes(q))
 f.hidden=!hit
 any||=hit
 }
 d.hidden=!any;d.open=q?any:!folded.has(name)
 }
}
$('fold').onclick=()=>{
 const ds=[...$('inspector').querySelectorAll(':scope > details')]
 const show=!ds.some(d=>d.open)
 for(const d of ds)d.open=show
}
$('fullscreen').onclick=async()=>{
 try{
  if(document.fullscreenElement)await document.exitFullscreen()
  else await document.documentElement.requestFullscreen()
 }catch{status('Vollbild ist in diesem Browserfenster nicht verfügbar')}
}
document.addEventListener('fullscreenchange',()=>{
 $('fullscreen').textContent=document.fullscreenElement?'Vollbild beenden':'Vollbild'
})
function renderReleasePicker(start=page.name){
 const picker=$('startPage')
 picker.replaceChildren()
 for(const page of pages)el(picker,'option',page.name)
 picker.value=pages.some(p=>p.name===start)?start:page.name
}
$('projectButton').onclick=()=>showPane('projects')
$('exportProject').onclick=async()=>{
 try{
  const handle=window.showSaveFilePicker?await window.showSaveFilePicker({
   suggestedName:$('projectButton').textContent.replace(/[<>:"/\\|?*]/g,'-')+'.tvproject',
   types:[{description:'TwinVis-Projekt',accept:{'application/json':['.tvproject']}}]}):null
  if(dirty&&(!await saveProject()||dirty))return
  const projectBundle=await request('/projects/export')
  if(handle){
   const output=await handle.createWritable()
   await output.write(JSON.stringify(projectBundle));await output.close()
   $('projectMessage').textContent=handle.name+' gespeichert.'
   return
  }
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([JSON.stringify(projectBundle)],{type:'application/json'}))
  link.download=projectBundle.name.replace(/[<>:"/\\|?*]/g,'-')+'.tvproject'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),1000)
  $('projectMessage').textContent='Projekt über den Browser heruntergeladen.'
 }catch(error){$('projectMessage').textContent=error.name==='AbortError'?'Speichern abgebrochen.':error.message}
}
$('importProject').onchange=async event=>{
 const input=event.currentTarget,file=input.files[0]
 if(!file)return
 try{
  if(file.size>=32000000)throw Error('Projektdatei überschreitet 32 MB.')
  if(dirty&&(!await saveProject()||dirty))return
  const result=await request('/projects/import',JSON.parse(await file.text()),false)
  location.href='/?project='+encodeURIComponent(result.id)
 }catch(error){$('projectMessage').textContent=error.name==='AbortError'?'Speichern abgebrochen.':error.message}
 finally{input.value=''}
}
async function loadProjects(){
 const list=$('projectList')
 try{
  const entries=await request('/projects',undefined,false)
  list.replaceChildren()
  for(const entry of entries){
   if(entry.id===project)$('projectButton').textContent=entry.name
   const link=el(list,'a',entry.name,entry.id===project?'active':'')
   link.href=entry.id==='homeautomation'?'/':'/?project='+entry.id
   if(entry.id===project)link.setAttribute('aria-current','page')
  }
 }catch(error){$('projectMessage').textContent=error.name==='AbortError'?'Speichern abgebrochen.':error.message}
}
$('newProjectForm').onsubmit=async e=>{
 e.preventDefault()
 try{
  const result=await request('/projects',{name:$('projectName').value},false)
  location.href='/?project='+result.id
 }catch(error){$('projectMessage').textContent=error.name==='AbortError'?'Speichern abgebrochen.':error.message}
}
function releaseButtons(enabled){
 $('openPublished').disabled=$('launchRuntime').disabled=!enabled
}
let networkStatus=null,networkBusy=false
function renderNetwork(){
 const active=networkStatus?.active
 const http=$('lanTransport').value==='http'
 if(http)$('lanLogin').value='none'
 $('lanLogin').disabled=http||networkBusy
 const login=$('lanLogin').value
 const mode=$('lanADS').checked&&$('lanOperate').checked?'Anzeigen und Bedienen':'Anzeigen'
 $('lanRights').textContent=({none:mode+' für alle erreichbaren Geräte im gewählten Netz.',
  tablet:mode+' mit dem Kennwort für diesen Start.',accounts:mode+' nach zugewiesener Rolle.'})[login]
 $('lanAccounts').hidden=login!=='accounts'
 $('lanHint').textContent=live?.session?'Verwendet die aktuelle SPS-Verbindung.':
  networkStatus?.profile?'Verwendet die zuletzt gespeicherte SPS-Verbindung.':'Für SPS-Werte zuerst unter ADS-Verbindung mit der SPS verbinden.'
 $('lanADS').disabled=!(networkStatus?.profile||live?.session)||networkBusy
 $('lanOperate').disabled=$('lanADS').disabled||!$('lanADS').checked
 $('lanStart').disabled=networkBusy||!networkStatus?.published||!!active
 $('lanSave').disabled=networkBusy||!networkStatus
 $('lanStop').disabled=networkBusy||!active
 $('lanActive').hidden=!active
 $('lanURL').value=active?.url||''
 $('lanPassword').value=active?.password||''
 $('lanCredential').hidden=!active?.user
 if(active){
  $('lanOpen').href=active.url
  $('lanMode').textContent='Version '+active.revision+' · '+active.settings.transport.toUpperCase()+
   (active.settings.login==='none'?' · Ohne Anmeldung':' · Mit Anmeldung')+
   (active.settings.operate?' · ADS lesen und bedienen':active.settings.ads?' · ADS lesen':' · Ohne SPS')
 }
}
async function updateNetwork(action){
 if(networkBusy)return
 networkBusy=true
 renderNetwork()
 try{
  const settings={ip:$('lanIP').value.trim(),network:$('lanNetwork').value.trim(),port:$('lanPort').valueAsNumber,
   transport:$('lanTransport').value,login:$('lanLogin').value,ads:$('lanADS').checked,operate:$('lanOperate').checked}
  networkStatus=await request('/runtime/network',action?{action,settings,session:live?.session}:undefined)
  networkEdited=false
  const config=networkStatus.settings
  for(const [id,key] of [['lanIP','ip'],['lanNetwork','network'],['lanPort','port'],['lanTransport','transport'],['lanLogin','login']]){
   $(id).value=config[key]
  }
  $('lanADS').checked=config.ads
  $('lanOperate').checked=!!config.operate
  renderAccounts()
  $('lanMessage').textContent=({start:'LAN-Runtime läuft.',stop:'LAN-Runtime gestoppt.',
   save:networkStatus.active?'Gespeichert. Änderungen gelten beim nächsten Start.':'Einstellungen gespeichert.'})[action]||''
 }catch(error){$('lanMessage').textContent=error.message}
 finally{networkBusy=false;renderNetwork()}
}
function renderAccounts(selected=$('lanAccountList').value){
 const options=$('lanAccountList')
 options.replaceChildren()
 el(options,'option','Neues Konto').value=''
 for(const account of networkStatus?.accounts||[])el(options,'option',account.name).value=account.name
 options.value=selected
 if(options.selectedIndex<0)options.value=''
 loadAccount()
}
function loadAccount(){
 const account=networkStatus?.accounts?.find(item=>item.name===$('lanAccountList').value)
 $('lanAccountName').value=account?.name||''
 $('lanAccountName').readOnly=!!account
 $('lanAccountPassword').value=''
 $('lanAccountRole').value=account?.role||'view'
 $('lanAccountEnabled').checked=account?.enabled??true
}
$('lanAccountList').onchange=loadAccount
$('lanAccountSave').onclick=async()=>{
 if(networkBusy)return
 networkBusy=true
 $('lanAccountSave').disabled=true
 const name=$('lanAccountName').value.trim()
 try{
  networkStatus=await request('/runtime/network',{action:'account',name,password:$('lanAccountPassword').value,
   role:$('lanAccountRole').value,enabled:$('lanAccountEnabled').checked})
  renderAccounts(name)
  $('lanAccountMessage').textContent='Konto gespeichert.'
 }catch(error){$('lanAccountMessage').textContent=error.message}
 finally{networkBusy=false;$('lanAccountSave').disabled=false;renderNetwork()}
}
$('lanTransport').onchange=$('lanLogin').onchange=$('lanADS').onchange=$('lanOperate').onchange=renderNetwork
for(const [id,action] of [['lanStart','start'],['lanStop','stop'],['lanSave','save']])$(id).onclick=()=>void updateNetwork(action)
$('lanCopy').onclick=async()=>{
 try{await navigator.clipboard.writeText($('lanURL').value);$('lanMessage').textContent='Adresse kopiert.'}
 catch{$('lanURL').select();$('lanMessage').textContent='Adresse mit Strg+C kopieren.'}
}
async function loadRelease(){
 const response=await request('/published.json').catch(()=>null)
 renderReleasePicker(response?.start)
 releaseButtons(!!response)
 $('runtimeMessage').textContent=response?'Veröffentlichte Version '+response.revision:'Noch keine Version veröffentlicht.'
}
$('publish').onclick=async()=>{
 if(dirty&&(!await saveProject()||dirty)){$('runtimeMessage').textContent='Entwurf bitte speichern und erneut veröffentlichen.';return}
 try{
  const release=await request('/publish',{revision,start:$('startPage').value})
  $('runtimeMessage').textContent='Version '+release.revision+' veröffentlicht.'
  releaseButtons(true)
  if(networkStatus){networkStatus.published=true;renderNetwork()}
 }catch(error){$('runtimeMessage').textContent=error.message}
}
$('openPublished').onclick=()=>void startRuntime(false)
$('launchRuntime').onclick=()=>void startRuntime(true)
async function startRuntime(fullscreen){
 const tab=fullscreen?null:window.open('about:blank','_blank')
 if(!fullscreen&&!tab){$('runtimeMessage').textContent='Der Browser hat das neue Fenster blockiert.';return}
 try{
  await request('/runtime/launch',{session:live?.session,browser:fullscreen})
  if(tab){tab.opener=null;tab.location.replace(url('/runtime'))}
  $('runtimeMessage').textContent=fullscreen?'Runtime im Vollbild gestartet.':'Runtime im Browser geöffnet.'
 }catch(error){tab?.close();$('runtimeMessage').textContent=error.message}
}
function addParameterRow(parameter={name:'',type:'BOOL',dims:[],direction:'IN_OUT'}){
 const row=el($('interfaceRows'),'div','','parameter-row')
 const name=el(el(row,'label','Name'),'input')
 row.dataset.original=parameter.name
 name.value=parameter.name;name.placeholder='z. B. Aktor'
 const kind=el(el(row,'label','Datentyp'),'input')
 kind.value=iecType(parameter.type,parameter.dims);kind.setAttribute('list','parameterTypes')
 const typeButton=btn(row,'Typ wählen',()=>openParameterTypes(kind))
 typeButton.className='typePick';typeButton.type='button';typeButton.setAttribute('aria-label','Datentyp auswählen')
 const direction=el(el(row,'label','Zugriff'),'select')
 for(const [code,label] of [['INPUT','Eingang · lesen'],['IN_OUT','Lesen und schreiben'],['OUTPUT','Ausgang · schreiben']])
  el(direction,'option',label).value=code
 direction.value=parameter.direction
 const remove=btn(row,'×',()=>row.remove())
 remove.type='button';remove.setAttribute('aria-label','Parameter entfernen')
 return name
}
function parameterTypes(){
 const groups=[
  ['Eigene und importierte DUTs',Object.keys(db.dut||{})],
  ['Online-Typen',Object.keys(live?.catalog?.types||{}).concat(Object.keys(live?.catalog?.typeShapes||{}))],
  ['TMC-Typen',Object.keys(db.types||{}).concat(Object.keys(db.typeShapes||{}))],
  ['Grundtypen',['BOOL','BYTE','WORD','DWORD','INT','UINT','DINT','UDINT','REAL','LREAL','TIME','STRING','WSTRING']]
 ]
 const used=new Set()
 return groups.map(([label,types])=>[label,types.filter(type=>{
  const key=type.toLowerCase()
  if(used.has(key))return false
  used.add(key);return true
 }).sort((a,b)=>a.localeCompare(b))])
}
function renderParameterTypes(){
 const dialog=$('parameterTypeDialog'),listBox=$('parameterTypeList')
 const query=$('parameterTypeSearch').value.trim().toLowerCase()
 listBox.replaceChildren()
 for(const [label,types] of parameterTypes()){
  const matches=types.filter(type=>type.toLowerCase().includes(query))
  if(!matches.length)continue
  el(listBox,'div',label,'group')
  for(const name of matches){
   const b=btn(listBox,name,()=>{dialog.selectedType=name;renderParameterTypes()},
    name===dialog.selectedType?'active':'')
   b.title=name
  }
 }
 if(!listBox.children.length)el(listBox,'p','Keine passenden Typen')
 const details=$('parameterTypeDetails')
 details.replaceChildren()
 const name=dialog.selectedType
 $('applyParameterType').disabled=!name
 if(!name){el(details,'p','Wähle einen Typ, um seine Felder zu sehen.');return}
 el(details,'strong',name)
 const shape=typeShape(name)
 if(shape.dims.length)el(details,'p','Arraygrenzen: '+shape.dims.map(([lo,n])=>lo+' bis '+(lo+n-1)).join(', '))
 for(const [field,type,dims] of shape.fields)el(details,'code',field+' : '+iecType(type,dims))
 if(!shape.fields.length&&!shape.dims.length)el(details,'p','Keine Strukturfelder')
}
function openParameterTypes(input){
 const dialog=$('parameterTypeDialog')
 dialog.targetInput=input
 dialog.selectedType=parameterTypes().some(([,types])=>types.includes(input.value))?input.value:''
 $('parameterTypeSearch').value=''
 $('parameterTypeMessage').textContent=''
 renderParameterTypes()
 dialog.showModal();$('parameterTypeSearch').focus()
}
$('parameterTypeSearch').oninput=renderParameterTypes
$('applyParameterType').onclick=()=>{
 const dialog=$('parameterTypeDialog')
 if(dialog.selectedType&&dialog.targetInput?.isConnected)dialog.targetInput.value=dialog.selectedType
 dialog.close()
}
for(const id of ['interfaceDutFiles','interfaceDutFolder'])$(id).onchange=e=>void loadDut([...e.target.files],$('parameterTypeMessage'))
function formDeclaration(){
 const blocks=new Map()
 for(const row of $('interfaceRows').children){
  const [name,kind,direction]=row.querySelectorAll('input,select')
  if(!name.value.trim()||!kind.value.trim())throw Error('Für jeden Parameter Name und Typ angeben.')
  if(!/^[a-z_]\w*$/i.test(name.value.trim())||/[;\r\n]/.test(kind.value))throw Error('Name oder Typ ist ungültig.')
  if(!blocks.has(direction.value))blocks.set(direction.value,[])
  blocks.get(direction.value).push('    '+name.value.trim()+' : '+kind.value.trim()+';')
 }
 return [...blocks].map(([direction,rows])=>'VAR_'+direction+'\n'+rows.join('\n')+'\nEND_VAR').join('\n\n')
}
function editInterface(target){
 const editor=$('interfaceDialog')
 editor.targetPage=target
 $('interfaceTitle').textContent='Seitenschnittstelle · '+target.name
 $('interfaceSource').value=pageInterfaceSource(target)
 $('interfaceAdvanced').open=false
 $('interfaceRows').replaceChildren()
 $('parameterTypes').replaceChildren()
 for(const t of new Set(['BOOL','INT','DINT','REAL','LREAL','TIME','STRING',...Object.keys(db.types||{}),...Object.keys(db.dut||{}),...Object.keys(live?.catalog?.types||{})]))
  el($('parameterTypes'),'option',t)
 for(const parameter of pageInterface(target))addParameterRow(parameter)
 $('interfaceMessage').textContent=''
 editor.showModal()
}
$('addParameter').onclick=()=>addParameterRow().focus()
$('interfaceAdvanced').ontoggle=()=>{
 const advanced=$('interfaceAdvanced')
 $('interfaceRows').hidden=advanced.open;$('addParameter').hidden=advanced.open
 if(advanced.open&&$('interfaceRows').children.length)try{$('interfaceSource').value=formDeclaration()}catch{}
 else if(!advanced.open&&$('interfaceDialog').open&&$('interfaceSource').value.trim()){
  const source=$('interfaceSource').value
  request('/interface/parse',{source}).then(result=>{
   if(advanced.open||!$('interfaceDialog').open||source!==$('interfaceSource').value)return
   $('interfaceRows').replaceChildren()
   for(const parameter of result.parameters)addParameterRow(parameter)
  }).catch(error=>{$('interfaceMessage').textContent=error.message})
 }
}
function interfaceEdits(target,parameters){
 // Only the form gives a stable row identity. Never guess renames from ST declaration order.
 if($('interfaceAdvanced').open)return []
 const existing=new Set(pageInterface(target).map(port=>port.name.toLowerCase()))
 const names=new Set(parameters.map(port=>port.name.toLowerCase()))
 const changes=new Map()
 for(const row of $('interfaceRows').children){
  const before=row.dataset.original||'',after=row.querySelector('input').value.trim()
  if(before!==after&&existing.has(before.toLowerCase())&&names.has(after.toLowerCase()))changes.set(before.toLowerCase(),after)
 }
 if(!changes.size)return []
 const edits=[]
 const nameOf=key=>changes.get(key.toLowerCase())??key
 const expression=text=>text.replace(/(?<![.$\w])[a-z_]\w*/gi,nameOf)
 const change=(obj,key,value)=>{if(obj[key]!==value)edits.push(()=>{obj[key]=value})}
 const update=(obj,key)=>{if(typeof obj?.[key]==='string')change(obj,key,expression(obj[key]))}
 function argumentsOf(owner,ref,called){
  if(!ref.args||owner!==target&&called!==target.name)return
  const next={}
  for(const [name,value] of Object.entries(ref.args)){
   const key=called===target.name?nameOf(name):name
   if(Object.keys(next).some(other=>other.toLowerCase()===key.toLowerCase()))throw Error('Doppelte Parameterbindung in '+owner.name+' · '+key)
   Object.defineProperty(next,key,{enumerable:true,value:owner===target&&typeof value==='string'?expression(value):value,writable:true,configurable:true})
  }
  change(ref,'args',next)
 }
 for(const owner of pages)for(const item of owner.items){
  argumentsOf(owner,item,item.targets?.[0])
  for(const tab of item.tabs||[])argumentsOf(owner,tab,tab.target)
  if(owner!==target)continue
  for(const key of ['bind','index','namePath','captionPath','fillPath','colorPath','strokePath','lampPath','positionPath','temperaturePath','feedback','fault','boost','moving','movingUp','movingDown','setpoint','targetValue','command','commandUp','commandDown','commandStop','hidden','disabledWhen','activeWhen','frameOn','frameFault','shortcutFeedback'])update(item,key)
  for(const key of ['1999528970','401380312','654395497'])update(item.props,key)
  for(const link of item.links||[])update(link,'feedback')
  for(const step of item.hmiActions||[]){
   update(step,'when')
   if(step.sourceMode==='Variable')update(step,'source')
  }
  for(const step of item.localActions||[])update(step,1)
  for(const entry of item.actions||[])if(entry[0]==='InputBoxVariable')update(entry,1)
 }
 if(target.previewArgs)argumentsOf(null,{get args(){return target.previewArgs},set args(value){target.previewArgs=value}},target.name)
 return edits
}
$('saveInterface').onclick=async()=>{
 const target=$('interfaceDialog').targetPage
 try{
  const source=$('interfaceAdvanced').open?$('interfaceSource').value:formDeclaration()
  const result=await request('/interface/parse',{source})
  if(page!==target)return
  const edits=interfaceEdits(target,result.parameters)
  if(edits.length)rememberPages()
  else snapshot()
  for(const edit of edits)edit()
  target.interface=result.parameters;target.interfaceSource=source
  pathChecks.clear()
  $('interfaceDialog').close();inspect();list();draw()
 }catch(error){$('interfaceMessage').textContent=error.message}
}
function iecType(type,dims=[]){
 return dims.length?'ARRAY['+dims.map(([lo,n])=>lo+'..'+(lo+n-1)).join(', ')+'] OF '+type:type
}
function formatDut(name,definition){
 if(definition.fields){
  return 'TYPE '+name+' :\nSTRUCT'+(definition.base?' EXTENDS '+definition.base:'')+'\n'+
   definition.fields.map(([member,type,dims])=>'    '+member+' : '+iecType(type,dims)+';').join('\n')+
   '\nEND_STRUCT\nEND_TYPE'
 }
 if(definition.enum)return 'TYPE '+name+' : ('+definition.enum.map(([key,value])=>key+' := '+value).join(', ')+') '+definition.alias[0]+';\nEND_TYPE'
 return 'TYPE '+name+' : '+iecType(...definition.alias)+';\nEND_TYPE'
}
function projectTextList(id){
 return (settings.textLists||[]).find(list=>list.id===id)
}
function renderTextLists(){
 const root=$('projectTextLists')
 root.replaceChildren()
 el(root,'strong','Projekttextlisten')
 const lists=settings.textLists||[]
 const query=$('dutFilter').value.trim().toLowerCase()
 const replace=entries=>{
  rememberEdit([structuredClone(lists),'textLists'])
  settings.textLists=entries
  renderTextLists();draw();inspect()
 }
 function edit(current,seed=current){
  $('listName').value=seed?.name||''
  $('listFolder').value=seed?.folder||''
  $('listRows').replaceChildren()
  $('listError').textContent=''
  function row(key='',text=''){
   const line=el($('listRows'),'div')
   const number=el(el(line,'label','Wert'),'input')
   number.type='number';number.value=key
   el(el(line,'label','Text'),'input').value=text
   btn(line,'×',()=>line.remove()).title='Eintrag entfernen'
  }
  for(const entry of Object.entries(seed?.entries||{}))row(...entry)
  if(!$('listRows').childElementCount)row()
  $('addText').onclick=()=>row()
  $('applyTexts').onclick=()=>{
   try{
    const name=$('listName').value.trim(),entries={}
    if(!name||lists.some(l=>l!==current&&l.name.toLowerCase()===name.toLowerCase()))throw Error('Einen eindeutigen Namen angeben.')
    for(const line of $('listRows').children){
     const [key,text]=line.querySelectorAll('input')
     if(!Number.isSafeInteger(key.valueAsNumber)||!text.value.trim()||Object.hasOwn(entries,key.valueAsNumber))throw Error('Pro Zeile eine eindeutige Ganzzahl und einen Text eingeben.')
     entries[key.valueAsNumber]=text.value.trim()
    }
    if(!Object.keys(entries).length)throw Error('Mindestens einen Eintrag anlegen.')
    const folder=folderPath($('listFolder').value)
    for(const path of foldersFor([folder]))expandedFolders.add('texts/'+path)
    $('dutFilter').value=''
    replace([...lists.filter(l=>l!==current),{name,entries,folder,id:current?.id||crypto.randomUUID()}])
    $('textEditor').close()
   }catch(error){$('listError').textContent=error.message}
  }
  $('textEditor').showModal()
 }
 btn(root,'Textliste anlegen',()=>edit(),'primary')
 const upload=el(el(root,'label','Textliste importieren'),'input')
 upload.type='file';upload.accept='.TcTLO,.json';upload.id='textImport'
 upload.onchange=async()=>{
  try{
   const file=upload.files[0]
   if(!file)return
   const raw=await file.text()
   const seed={name:file.name.replace(/\.[^.]+$/,''),entries:{}}
   if(/\.json$/i.test(file.name)){
    const value=JSON.parse(raw)
    seed.name=value.name||seed.name;seed.entries=value.entries||value
   }else{
    const xml=new DOMParser().parseFromString(raw,'application/xml')
    seed.name=xml.querySelector('[Name]')?.getAttribute('Name')||seed.name
    for(const id of xml.querySelectorAll('[n="TextID"]')){
     const clean=node=>node?.textContent.trim().replace(/^['"]|['"]$/g,'')||''
     const key=clean(id)
     if(!key)continue
     if(!/^-?\d+$/.test(key)||Object.hasOwn(seed.entries,key))throw Error('Eindeutige numerische IDs erforderlich.')
     seed.entries[key]=clean(id.parentElement.querySelector('[n="TextDefault"]'))
    }
   }
   if(!Object.keys(seed.entries).length)throw Error('Keine Einträge gefunden.')
   edit(null,seed)
  }catch(error){$('typeMessage').textContent=error.message}
  finally{upload.value=''}
 }
 const tree=el(root,'div')
 resourceTree(tree,lists.filter(l=>(l.name+' '+(l.folder||'')).toLowerCase().includes(query)).map(l=>({...l,folder:l.folder||'',icon:'types',source:l})),query,'texts',entry=>edit(entry.source))
 for(const list of lists.filter(l=>(l.name+' '+(l.folder||'')).toLowerCase().includes(query))){
  btn(root,list.name+' löschen',()=>{
   if(pages.some(p=>JSON.stringify(p).includes(list.id)))return status('Textliste wird verwendet.')
   if(confirm(list.name+' löschen?'))replace(lists.filter(l=>l!==list))
  })
 }
}
function resourceTab(texts){
 $('dutResources').hidden=texts;$('projectTextLists').hidden=!texts
 $('dutTab').classList.toggle('active',!texts);$('listTab').classList.toggle('active',texts)
 $('dutFilter').value='';$('typeMessage').textContent='';renderDuts()
}
$('dutTab').onclick=()=>resourceTab(false)
$('listTab').onclick=()=>resourceTab(true)
$('deleteDut').onclick=async()=>{
 const name=$('deleteDut').dataset.name
 if(!name||!confirm(name+' löschen?'))return
 try{
  const result=await request('/types/delete',{name,pages})
  db.dut=result.dut;db.dutFolders=result.folders;rebuildTypes();pathChecks.clear()
  $('dutDialog').close();renderDuts();inspect()
 }catch(error){$('dutMessage').textContent=error.message}
}
function renderDuts(){
 renderTextLists()

 const tree=$('dutTree'),query=$('dutFilter').value.toLowerCase()
 tree.replaceChildren()
 const entries=Object.keys(db.dut||{}).sort().map(name=>({name,folder:folderPath(db.dutFolders?.[name]),icon:'types'}))
 resourceTree(tree,entries.filter(item=>(item.folder+'/'+item.name).toLowerCase().includes(query)),query,'dut',entry=>editDut(entry.name))
 if(!entries.length)el(tree,'p','Erstelle einen Typ aus einer Vorlage oder importiere TwinCAT-DUTs.','fieldHint')
}
$('dutFilter').oninput=renderDuts
const templates={
 Struktur:'TYPE ST_Aktor :\nSTRUCT\n    bEin : BOOL;\n    iSollwert : INT;\nEND_STRUCT\nEND_TYPE',
 Aufzählung:'TYPE E_Zustand : (Aus := 0, Ein := 1, Fehler := 2);\nEND_TYPE',
 Array:'TYPE A_Werte : ARRAY[1..16] OF REAL;\nEND_TYPE',
 Alias:'TYPE T_Temperatur : REAL;\nEND_TYPE'
}
function setSource(text){
 $('dutSource').value=text
 $('dutSource').oninput()
}
for(const [title,source] of Object.entries(templates)){
 btn($('templates'),title,()=>{
  if(Object.values(templates).includes($('dutSource').value)||confirm('Aktuellen Entwurf durch Vorlage ersetzen?'))setSource(source)
 })
}
function editDut(name=''){
 $('deleteDut').hidden=!name;$('deleteDut').dataset.name=name
 $('dutTitle').textContent=name?'Datentypen › '+name:'Datentyp erstellen'
 $('dutPath').value=folderPath(db.dutFolders?.[name])
 $('dutFolders').replaceChildren()
 for(const path of foldersFor(Object.values(db.dutFolders||{})))el($('dutFolders'),'option',path)
 $('dutMembers').replaceChildren()
 for(const type of ['BOOL','INT','UINT','DINT','REAL','LREAL','STRING','TIME',...Object.keys(db.dut||{})])el($('dutMembers'),'option',type)
 $('memberName').value=''
 $('templates').hidden=!!name
 setSource(name?formatDut(name,db.dut[name]):templates.Struktur)
 $('dutDialog').showModal()
 if(name)void checkDut()
}
$('newDut').onclick=()=>editDut()
$('dutSource').oninput=()=>{
 $('dutMessage').textContent=''
 $('dutPreview').replaceChildren()
 $('insertMember').disabled=!/\bEND_STRUCT\b/i.test($('dutSource').value)
}
$('insertMember').onclick=()=>{
 const name=$('memberName').value.trim(),type=$('memberType').value.trim()
 if(!/^[a-z_]\w*$/i.test(name)||!type){$('dutMessage').textContent='Feldname und Typ prüfen.';return}
 setSource($('dutSource').value.replace(/\bEND_STRUCT\b/i,()=> '    '+name+' : '+type+';\nEND_STRUCT'))
 $('memberName').value='';$('memberName').focus();void checkDut()
}
async function checkDut(){
 const text=$('dutSource').value
 try{
  const result=await request('/types/check',{files:[{name:'Editor',text}]})
  if(text!==$('dutSource').value)return
  const root=$('dutPreview');root.replaceChildren()
  for(const [name,definition] of Object.entries(result.types)){
   el(root,'strong',name)
   for(const [field,type,dims] of definition.fields||definition.enum||[])el(root,'div',field+' · '+iecType(type,dims))
   if(definition.alias&&!definition.enum)el(root,'div',iecType(...definition.alias))
  }
  $('dutMessage').textContent='Deklaration lesbar'
 }catch(error){if(text===$('dutSource').value)$('dutMessage').textContent=error.message}
}
$('checkDut').onclick=checkDut
async function loadDut(files,message){
 const send=files.filter(file=>/\.(tcdut|dut|st)$/i.test(file.name))
 if(!send.length){message.textContent='Keine DUT-Dateien gefunden';return}
 try{
  const result=await request('/types/dut',{files:await Promise.all(send.map(async file=>({name:file.name,folder:folderPath(file.webkitRelativePath?.split('/').slice(0,-1).join('/')),text:await file.text()})))})
  $('dutFilter').value='';pathChecks.clear()
  for(const path of foldersFor(result.names.map(name=>result.folders[name]||'')))expandedFolders.add('dut/'+path)
  db.dut=result.dut;db.dutFolders=result.folders;rebuildTypes();renderDuts();message.textContent=result.names.length+' DUT-Typen gespeichert';list();inspect()
  if($('parameterTypeDialog').open){
   $('parameterTypeDialog').selectedType=result.names[0]
   $('parameterTypeSearch').value=''
   renderParameterTypes()
  }
 }catch(error){message.textContent=error.message}
}
for(const id of ['dutFiles','dutFolder'])$(id).onchange=async e=>{await loadDut([...e.target.files],$('typeMessage'));e.target.value=''}
$('saveDut').onclick=async()=>{
 try{
  const result=await request('/types/dut',{folder:folderPath($('dutPath').value),files:[{name:'Editor',text:$('dutSource').value}]})
  for(const path of foldersFor([folderPath($('dutPath').value)]))expandedFolders.add('dut/'+path)
  $('deleteDut').hidden=result.names.length!==1;$('deleteDut').dataset.name=result.names[0];pathChecks.clear()
  $('dutTitle').textContent='Datentypen › '+result.names.join(', ')
  $('templates').hidden=true
  db.dut=result.dut;db.dutFolders=result.folders;rebuildTypes();$('dutMessage').textContent=result.names.join(', ')+' gespeichert';list();inspect()
 }catch(error){$('dutMessage').textContent=error.message}
}
$('importTypes').onchange=async()=>{
 const file=$('importTypes').files[0]
 if(!file)return
 try{
  const result=await request('/types/import',{xml:await file.text()})
  const catalog=await request('/types.json')
  offline=catalog.roots
  offlineTypes.clear()
  offline.forEach(root=>offlineTypes.set(root[0].toLowerCase(),root))
  Object.assign(db,catalog,live?{roots:live.roots}:{})
  rebuildTypes();list();inspect();draw()
  $('typeMessage').textContent=result.roots+' Symbole importiert.'
 }catch(error){$('typeMessage').textContent=error.message}
}
let operationSettings
async function loadOperation(){
 if(!offline)return
 const setting=$('operate')
 try{
  const result=operationSettings||=await request('/operation')
  if(project==='homeautomation'&&!$('net').value&&result.target){
   const [net,port]=result.target.split(':')
   $('net').value=net;$('port').value=port
  }
  const target=$('net').value.trim()+':'+Number($('port').value)
  const available=result.enabled&&(!result.imported||result.target===target)
  $('operationOption').hidden=!available
  $('operationHint').textContent=!result.enabled?'Dieser Studio-Server läuft im Lesemodus.':
   !available?'Die Bedienfreigabe des Imports gilt nur für das hinterlegte ADS-Ziel.':
   result.imported?'Gibt die Schaltfunktionen der importierten VISU frei.':'Gibt die in diesem Projekt gespeicherten Schalt- und Eingabebindungen frei.'
  if(live||!available)setting.checked=!!live?.operationMode&&available
 }catch{}
 indicator()
}
$('operate').addEventListener('change',indicator)
$('net').addEventListener('change',loadOperation)
$('port').addEventListener('change',loadOperation)
async function loadRoutes(){
 if(!offline)return
 const picker=$('routeList')
 picker.replaceChildren()
 el(picker,'option','ADS-Route wählen').value=''
 try{
  for(const route of await request('/routes',undefined,false)){
   const option=el(picker,'option',route.name+' · '+route.host)
   option.value=route.net
  }
  picker.value=$('net').value
 }catch(error){$('routeMessage').textContent=error.message}
}
$('refreshRoutes').onclick=loadRoutes
$('routeList').onchange=()=>{
 if(!live&&$('routeList').value){$('operate').checked=false;$('net').value=$('routeList').value;loadOperation()}
}
$('addRoute').onclick=async()=>{
 const info=$('routeMessage')
 $('addRoute').disabled=true
 try{
  const route=await request('/routes',{name:$('routeName').value,host:$('routeHost').value,net:$('routeNet').value},false)
  if(!live)$('net').value=route.net
  if(route.manual){
   info.textContent='TwinCAT-Routenmanager geöffnet. Route dort anlegen und danach „Routen aktualisieren“ wählen.'
  }else{
   info.textContent=route.existing?'Diese Route ist bereits eingerichtet.':route.pending?
    'TwinCAT hat den Befehl ausgeführt. Falls die Route noch fehlt, „Routen aktualisieren“ wählen.':
    'Lokale Route angelegt. Bei Bedarf die Rückroute im Ziel konfigurieren.'
   await loadRoutes()
  }
 }catch(error){info.textContent=error.message}
 finally{$('addRoute').disabled=false}
}
$('routeManager').onclick=async()=>{
 try{await request('/routes/manager',{},false);$('routeMessage').textContent='TwinCAT-Routenverwaltung geöffnet.'}
 catch(error){$('routeMessage').textContent=error.message}
}
if(!preview)request('/projects',undefined,false).then(entries=>{
 const found=entries.find(e=>e.id===project)
 if(found){$('projectButton').textContent=found.name;document.title=found.name+' · TwinVis Studio'}
}).catch(()=>{})
const quitStudio=btn(document.querySelector('header'),'Studio beenden',async()=>{
 if(!confirm((dirty?'Ungespeicherte Änderungen gehen verloren. ':'')+'Studio und seine LAN-Runtimes beenden?'))return
 try{await request('/studio/quit',{},false);document.body.replaceChildren();el(document.body,'p','TwinVis Studio wurde beendet.')}
 catch(error){status(error.message)}
})
quitStudio.id='quitStudio'
quitStudio.hidden=preview
for(const theme of themes)el($('projectTheme'),'option',theme)
$('projectTheme').onchange=()=>{
 rememberEdit([settings.theme,'theme'])
 settings.theme=$('projectTheme').value;applyTheme();draw();inspect();status('Design geändert · zum Übernehmen speichern')
}
if(!preview){

 if(profile?.net&&!live){
  $('net').value=profile.net;$('port').value=profile.port;$('operate').checked=profile.operate
  indicator()
 }
 for(const id of ['lanIP','lanPort','lanNetwork','lanADS','lanOperate','lanLogin','lanTransport','net','port','operate','routeList']){
  $(id).addEventListener('change',()=>{if(id.startsWith('lan'))networkEdited=true;dirty=true;status('Lokale Einstellungen geändert')})
 }
}
applyTheme()
arrange();new ResizeObserver(draw).observe(desk);openPage(page)
if(production&&offline&&!live)request('/runtime/connect',{}).then(connection=>{
 if(!connection.session)return
 live=connection;liveToken++;lastData=Date.now();liveFailure='';indicator();draw();schedulePoll(0)
}).catch(error=>{
 const notice=el(desk,'div',error.message,'runtime-error')
 notice.setAttribute('role','alert')
})
