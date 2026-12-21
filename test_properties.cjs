const {chromium,expect}=require('playwright/test')
;(async()=>{
 const [url,mode]=process.argv.slice(2)
 const browser=await chromium.launch({channel:'msedge',headless:true})
 try{
  const page=await browser.newPage({viewport:{width:1600,height:960}})
  page.setDefaultTimeout(4500)
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  if(mode==='reference'){
   await page.route('**/*',r=>r.request().method()==='GET'?r.continue():r.abort())
   for(const [width,height] of [[1920,1080],[1024,768]]){
    await page.setViewportSize({width,height})
    for(const name of ['Vis_EGGrundriss','Vis_OGGrundriss','AufrufFunktionen','Meldungen','EtherCAT','Aufruf_SmartZeitschaltung']){
     await page.goto(url+'/run?view='+width+name+'#'+name)
     await page.waitForSelector('#canvas>.item')
     if(['EtherCAT','Meldungen'].includes(name))await expect(page.locator('#canvas>.Table')).toBeVisible()
     if(name.includes('Grundriss'))await expect(page.locator('#canvas>.Frame').first()).toBeVisible()
     if(name==='AufrufFunktionen')await expect(page.locator('#canvas .RotarySwitch,#canvas .PushSwitch').first()).toBeAttached()
    }
   }
   expect(errors).toEqual([])
   console.log('PASS read-only reference rendering at desktop and tablet sizes')
   return
  }
  await page.goto(url)
  await page.click('#projectButton')
  await page.fill('#projectName','Werkzeugtest')
  await Promise.all([page.waitForURL(/project=/),page.click('#createProject')])
  const field=name=>page.locator('#inspector').getByLabel(name,{exact:true})
  const set=async(name,value)=>{
   await field(name).fill(String(value))
   await field(name).dispatchEvent('change')
  }
  const add=async kind=>{
   await page.selectOption('#tool',kind)
   await page.click('#add')
  }
  await page.locator('#tool option').first().waitFor({state:'attached'})
  const kinds=await page.locator('#tool option').evaluateAll(options=>options.map(o=>o.value))
  expect(kinds.length).toBeGreaterThan(30)
  for(const kind of kinds){
   await add(kind)
   await expect(field('B')).toBeVisible()
   if(['Line','Polygon'].includes(kind))await expect(field('Beschriftung')).toHaveCount(0)
   if(['Frame','TabControl','Drawer'].includes(kind))await expect(field('Variable')).toHaveCount(0)
   await page.fill('#propSearch','Rahmen')
   await page.fill('#propSearch','')
   await page.click('#undo')
  }
  await page.click('#tools')
  const presets=page.locator('#list .preset')
  const count=await presets.count()
  expect(count).toBeGreaterThan(15)
  for(let n=0;n<count;n++){
   await presets.nth(n).evaluate(b=>{b.closest('details').open=true})
   await presets.nth(n).click()
   await expect(page.locator('#canvas>.selected')).toHaveCount(1)
   await expect(field('B')).toBeVisible()
   await page.click('#undo')
  }
  console.log('PASS',count,'tool presets')
  await add('Rectangle')
  await set('X',20)
  await set('Variable','Demo.Room')
  await set('Beschriftung','Raum')
  await set('Wertformat','%.1f °C')
  const box=page.locator('#canvas>.Rectangle')
  await field('Beschriftung anzeigen').uncheck()
  await expect(box).toHaveText('— °C')
  await field('Beschriftung anzeigen').check()
  for(const size of [[200,80],[400,180]]){
   await set('B',size[0])
   await set('H',size[1])
   for(const pos of ['Links','Rechts','Oben','Unten']){
    await field('Beschriftungsposition').selectOption(pos)
    for(const align of ['left','center','right']){
     await field('Ausrichtung').selectOption(align)
     await expect(box.locator('.widgetCaption')).toHaveCSS('text-align',align)
     const [a,b]=await Promise.all(['.widgetCaption','.formattedValue'].map(s=>box.locator(s).boundingBox()))
     expect(a.x+a.width<=b.x+1||b.x+b.width<=a.x+1||a.y+a.height<=b.y+1||b.y+b.height<=a.y+1).toBe(true)
    }
   }
  }
  await add('Button')
  await set('Variable','Demo.Power')
  await field('Aktion').selectOption('Wert setzen')
  await set('Wert','42')
  await field('Aktion').selectOption('Seite öffnen')
  await expect(field('Wert')).toHaveCount(0)
  await expect(field('Zielseite')).toBeVisible()
  await field('Aktion').selectOption('Wert setzen')
  await expect(field('Wert')).toHaveValue('42')
  await box.click({modifiers:['Control']})
  await expect(field('Variable')).toHaveCount(0)
  await expect(field('B')).toHaveAttribute('placeholder','Verschieden')
  await set('B',300)
  await page.click('#undo')
  await page.click('#redo')
  await page.click('#save')
  await expect(page.locator('#status')).toContainText('Version')
  await page.reload()
  for(const [kind,path] of [['Rectangle','Demo.Room'],['Button','Demo.Power']]){
   await page.locator('#canvas>.'+kind).click()
   await expect(field('Variable')).toHaveValue(path)
   await expect(field('B')).toHaveValue('300')
  }
  if(!await page.locator('#new').isVisible())await page.click('#pages')
  page.once('dialog',dialog=>dialog.accept('Werkstatt West'))
  await page.click('#new')
  await field('Schnellzugriff').check()
  await set('Titel im Schnellzugriff','Halle')
  await add('Button')
  await set('X',50)
  await set('Kategorie','Räume')
  await set('Menütitel','Zum Eingang')
  await field('Aktion').selectOption('Seite öffnen')
  await field('Zielseite').selectOption('Startseite')
  const [run]=await Promise.all([page.waitForEvent('popup'),page.click('#run')])
  await expect(run.locator('.floorTitle')).toContainText('Halle')
  await run.locator('.rooms button').filter({hasText:'Zum Eingang'}).click()
  await expect(run).toHaveURL(/#Startseite$/)
  await run.close()
  expect(errors).toEqual([])
  console.log('PASS',kinds.length,'tool inspectors, caption geometry, action changes and multi-edit roundtrip')
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
