const {chromium,expect}=require('playwright/test')
const assert=require('node:assert/strict')

;(async()=>{
 const [url,id]=process.argv.slice(2)
 const browser=await chromium.launch({channel:'msedge',headless:true})
 try{
  for(const touch of [false,true]){
   const page=await browser.newPage({viewport:{width:980,height:680},hasTouch:touch,isMobile:touch})
   const cdp=touch?await page.context().newCDPSession(page):null
   let revision=0,servedRevision=-1,detailReads=0,writes=0,enabled=false,releaseDetail
   const detailGate=new Promise(resolve=>{releaseDetail=resolve})
   await page.route('**/ads/read?*',async request=>{
    const {paths}=request.request().postDataJSON()
    if(paths.includes('Fixture.Detail')){detailReads++;await detailGate}
    const sample=revision
    const values={}
    for(const path of paths){
     if(path==='Fixture.Enabled')values[path]=enabled
     if(path==='Fixture.Tick')values[path]=sample
     if(path==='Fixture.Detail')values[path]=20
     if(path.startsWith('Fixture.Rows['))values[path]=path.includes('[1]')?'Zuluft':'Abluft'
    }
    await request.fulfill({json:{values}})
    if(paths.includes('Fixture.Tick'))servedRevision=sample
   })
   await page.route('**/ads/toggle?*',async request=>{
    assert.equal(request.request().postDataJSON().path,'Fixture.Enabled')
    writes++;enabled=!enabled
    await request.fulfill({json:{verified:true,value:enabled}})
   })
   await page.goto(url+'/runtime?project='+id)
   await expect(page.getByText('Zuluft')).toBeVisible()
   async function clickWhilePolling(control,cancel=false){
    const {x,y}=await control.evaluate(node=>{
     const rect=node.getBoundingClientRect()
     const px=rect.left+rect.width/2,py=rect.top+rect.height/2
     window.addEventListener('pointerdown',event=>{window.pressedControl=event.target}, {capture:true,once:true})
     return {x:px,y:py}
    })
    if(touch)await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]})
    else{await page.mouse.move(x,y);await page.mouse.down()}
    revision++
    await expect.poll(()=>servedRevision).toBe(revision)
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
    assert.equal(await page.evaluate(()=>window.pressedControl?.isConnected),true,'ADS refresh detached the pressed control')
    if(touch)await cdp.send('Input.dispatchTouchEvent',{type:cancel?'touchCancel':'touchEnd',touchPoints:[]})
    else await page.mouse.up()
   }
   await clickWhilePolling(page.locator('.Table button').nth(1))
   await expect(page.locator('.Table button').nth(1)).toHaveClass('active')
   if(touch){
    await clickWhilePolling(page.getByText('Schalten',{exact:true}),true)
    await expect(page.locator('.DigitalDisplay strong')).toHaveText(revision+'.0')
    assert.equal(writes,0,'cancelled touch must not send a command')
   }
   await clickWhilePolling(page.getByText('Schalten',{exact:true}))
   await expect.poll(()=>writes).toBe(1)
   assert.equal(enabled,true)
   await clickWhilePolling(page.getByRole('button',{name:'Details öffnen'}))
   await expect(page).toHaveURL(/#Details$/)
   await expect.poll(()=>detailReads).toBeGreaterThan(0)
   await expect(page.locator('#desk')).toHaveClass(/loadingValues/)
   const back=page.getByRole('button',{name:'Zurück zur Startseite'})
   if(touch)await back.tap()
   else await back.click()
   await expect(page).toHaveURL(/#Startseite$/)
   releaseDetail()
   await expect(page.getByText('Zuluft')).toBeVisible()
   await expect(page.locator('#desk')).not.toHaveClass(/loadingValues/)
   assert.equal(writes,1)
   await page.close()
   console.log('PASS '+(touch?'touch':'mouse')+' selection, exactly one toggle, navigation during ADS updates and while loading')
  }
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
