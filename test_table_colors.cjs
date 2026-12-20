const {chromium,expect}=require('playwright/test')
const assert=require('node:assert/strict')

;(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true})
 try{
  const [url,id]=process.argv.slice(2)
  const page=await browser.newPage({viewport:{width:1440,height:940}})
  page.on('pageerror',error=>console.error(error))
  let firstColor=0xff00ffff
  let reads=[]
  let connected=true
  let heating=false
  await page.route('**/ads/read?*',async route=>{
   const {paths}=route.request().postDataJSON()
   reads.push(paths)
   if(!connected)return route.fulfill({status:503,json:{error:'Offline'}})
   const values={}
   for(const path of paths){
    if(path==='Demo.Temp')values[path]=21.46
    if(path==='Demo.Direct')values[path]=0
    if(path==='Demo.Mode')values[path]=heating?2:0
    if(['Demo.Fault','Demo.Boost','Demo.Moving'].includes(path))values[path]=heating
    const match=path.match(/^Demo\.(\w+)\[(\d+)\]\.(\w+)$/)
    if(!match)continue
    const [,root,index,field]=match
    if(field==='nColor'){
     if(index==='1'&&firstColor!==undefined)values[path]=firstColor
     if(index==='2')values[path]=-65536
     if(index==='3')values[path]=0
    }else if(field==='dwFarbe')values[path]=0x00ffff00
    else if(field==='dwTextColor')values[path]=0xff00ff00
    else if(field==='dwBackgroundColor')values[path]=0xff000000
    else values[path]=field==='sZeitstempel'?'12:00':root+' '+index
   }
   await route.fulfill({json:{values}})
  })
  await page.goto(url+'/runtime?project='+id)
  const [messages,history,log]=[0,1,2].map(n=>page.locator('#canvas>.Table').nth(n))
  const cell=(table,row,col)=>table.locator('button').nth(row-1).locator('span').nth(col)
  await expect(cell(messages,1,2)).toHaveCSS('background-color','rgb(0, 255, 255)')
  await expect(cell(messages,1,1)).toHaveCSS('background-color','rgba(0, 0, 0, 0)')
  await expect(cell(messages,2,2)).toHaveCSS('background-color','rgb(255, 0, 0)')
  await expect(cell(messages,3,2)).toHaveCSS('background-color','rgb(0, 0, 0)')
  await expect(cell(messages,3,2)).toHaveCSS('color','rgb(255, 255, 255)')
  await expect(cell(messages,4,2)).toHaveCSS('background-color','rgba(0, 0, 0, 0)')
  await expect(cell(history,1,2)).toHaveCSS('background-color','rgb(255, 255, 0)')
  await expect(cell(log,1,1)).toHaveCSS('color','rgb(0, 255, 0)')
  await expect(cell(log,1,1)).toHaveCSS('background-color','rgb(0, 0, 0)')
  const [thermostat,direct]=[0,1].map(n=>page.locator('.Thermostat').nth(n))
  await expect(thermostat.locator('strong')).toHaveText('21.5 °C')
  await expect(direct).toHaveText('0.0 °C')
  await expect(thermostat.locator('abbr')).toHaveCount(0)
  const field=page.locator('.StatusField strong')
  await expect(field).toHaveText('● Aus')
  heating=true
  await expect(thermostat.locator('abbr')).toHaveCount(3)
  await expect(field).toHaveText('● Bereit')
  await expect(direct.locator('abbr')).toHaveCount(0)
  await cell(messages,2,2).click()
  await expect(messages.locator('button').nth(1)).toHaveClass('active')
  await expect(cell(messages,2,2)).toHaveCSS('background-color','rgb(255, 0, 0)')
  firstColor=undefined
  await expect(cell(messages,1,2)).toHaveCSS('background-color','rgba(0, 0, 0, 0)')
  const scroll=await log.evaluate(node=>node.children[90].offsetTop)
  await log.evaluate((node,top)=>{node.scrollTop=top},scroll)
  await expect(cell(log,90,1)).toHaveText('arrLog 90')
  assert.ok(reads.at(-1).includes('Demo.arrLog[90].dwTextColor'))
  assert.ok(!reads.at(-1).includes('Demo.arrLog[1].dwTextColor'))
  assert.equal(await log.evaluate(node=>node.scrollTop),scroll)
  connected=false
  await expect(page.getByText('SPS-Verbindung unterbrochen')).toBeVisible()
  await expect(cell(log,90,1)).toHaveText('—')
  await expect(thermostat.locator('strong')).toHaveText('— °C')
  await expect(field).toHaveText('? Kein Wert')
  connected=true
  await expect(cell(log,90,1)).toHaveText('arrLog 90')
  assert.equal(await log.evaluate(node=>node.scrollTop),scroll)
  await page.setViewportSize({width:1280,height:800})
  const fitted=await page.locator('#canvas').boundingBox()
  assert.deepEqual(fitted,{x:0,y:0,width:1280,height:800})
  await page.setViewportSize({width:390,height:844})
  await page.goto(url+'/run?published=1&project='+id+'#Beschnitt')
  await expect(page.locator('.cropWarning')).toBeVisible()
  await page.goto(url+'/runtime?project='+id+'#Beschnitt')
  await expect(page.locator('.cropWarning')).toHaveCount(0)
  console.log('PASS alarm and log colors, reconnect, scroll, selection, thermostat and crop warning')
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
