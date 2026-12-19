const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true})
 const failures=[]
 try{
 for(const [width,height] of [[820,1180],[1180,820]]){
 const p=await b.newPage({viewport:{width,height},hasTouch:true,ignoreHTTPSErrors:true,httpCredentials:{username:'tablet',password:'test'}})
 p.on('pageerror',err=>failures.push(err.message))
 p.on('requestfailed',r=>console.log('failed',r.url(),r.failure()))
 p.setDefaultTimeout(7500)
 await p.goto(process.argv[2]+'/run')
 await p.locator('.rooms button').first().waitFor()
 await p.waitForLoadState('networkidle')
 await p.locator('img').evaluateAll(imgs=>Promise.all(imgs.map(img=>img.decode())))
 assert.equal(await p.locator('#run').isVisible(),false)
 await p.screenshot({path:'data/Tablet'+width+'.png'})
 await p.locator('.filters button').filter({hasText:'Jalousien'}).tap()
 await p.locator('.rooms button').first().tap()
 await p.waitForSelector('[data-target="Frame_Jalousie_Bedien"]')
 await p.locator('.quick input').first().waitFor()
 await p.screenshot({path:'data/Controls'+width+'.png'})
 await p.locator('.detailTitle button').tap()
 await p.locator('header select').selectOption({label:'AufrufSmarteFunktionen'})
 await p.getByText('Wochenende',{exact:true}).first().tap()
 await p.locator('header select').selectOption({label:'Frame_JalousieZeitschaltGruppen'})
 await p.locator('#canvas > .TabControl > .switcher button').nth(1).tap()
 assert.equal(await p.locator('#canvas > .TabControl > .switcher button').nth(1).getAttribute('class'),'active')
 await p.close()
 }
 assert.deepEqual(failures,[])
 console.log('PASS HTTPS tablet access, touch navigation, room selection, time groups, portrait and landscape')
 }finally{await b.close()}
})()
