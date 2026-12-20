const {chromium,expect}=require('playwright/test')
const assert=require('node:assert/strict')

;(async()=>{
 const [url]=process.argv.slice(2)
 const browser=await chromium.launch({channel:'msedge',headless:true})
 const errors=[]
 try{
  const context=await browser.newContext({viewport:{width:1440,height:940}})
  context.on('page',page=>page.on('pageerror',error=>errors.push(error.message)))
  const page=await context.newPage()
  page.setDefaultTimeout(7500)
  await page.goto(url)
  await page.getByRole('button',{name:'Schaltfläche einfügen'}).waitFor()
  await page.click('#projectButton')
  await page.fill('#projectName','Gebäudetest')
  await Promise.all([page.waitForURL(/project=/),page.click('#createProject')])
  await expect(page.locator('#projectButton')).toHaveText('Gebäudetest')
  const id=new URL(page.url()).searchParams.get('project')
  const symbol=(index,field)=>'GVL_Demo.Actuators['+index+'].'+field
  const assign=async(name,value)=>{
   const input=page.locator('#inspector').getByLabel(name,{exact:true})
   await input.fill(String(value))
   await input.dispatchEvent('change')
  }
  await page.click('#tools')
  async function add(name,x){
   await page.fill('#filter',name)
   await page.locator('#list .preset').getByText(name,{exact:true}).click()
   await assign('X',x)
   await assign('Y',65)
  }
  await add('Thermostat',40)
  await assign('Variable',symbol(1,'Feedback'))
  await assign('Sollwertvariable',symbol(1,'Setpoint'))
  await assign('Sollwert Minimum',18)
  await assign('Sollwert Maximum',26)
  await assign('Schrittweite Plus/Minus',1)
  await add('Jalousie',340)
  await assign('Variable',symbol(2,'Setpoint'))
  await assign('Fährt auf',symbol(1,'Running'))
  await assign('Störung',symbol(3,'Alarm'))
  for(const [index,name] of ['Auf','Ab','Stopp'].entries())await assign('Befehl '+name,symbol(index+1,'Enabled'))
  await add('Trend',650)
  await assign('Variable',symbol(1,'Setpoint'))
  await assign('Einheit','°C')
  await assign('Zeitfenster in Sekunden',10)
  await page.click('#adsPane')
  await page.fill('#net','127.0.0.1.1.1')
  await page.check('#operate')
  await page.click('#connect')
  await expect(page.locator('#connection')).toHaveClass(/online/)
  await page.click('#runtimePane')
  await page.click('#publish')
  await expect(page.locator('#runtimeMessage')).toHaveText(/^Version \d+ veröffentlicht\.$/)
  let missing=false
  await context.route('**/ads/read?*',async request=>{
   const response=await request.fetch()
   if(!missing||!response.ok())return request.fulfill({response})
   const body=await response.json()
   delete body.values[symbol(1,'Setpoint')]
   return request.fulfill({response,json:body})
  })
  const [runtime]=await Promise.all([page.waitForEvent('popup'),page.click('#openPublished')])
  const thermostat=runtime.locator('.Thermostat')
  const input=thermostat.getByRole('spinbutton',{name:'Sollwert'})
  await expect(input).toHaveValue('20')
  const trend=runtime.locator('.Trend')
  await expect(trend).toHaveAttribute('data-samples',/^[1-9]\d*$/)
  const old=await trend.locator('canvas').evaluate(canvas=>canvas.toDataURL())
  await thermostat.getByRole('button',{name:'Sollwert erhöhen'}).click()
  await expect(input).toHaveValue('21')
  await input.fill('27')
  assert.equal(await input.evaluate(field=>field.checkValidity()),false)
  await input.fill('23')
  await thermostat.getByRole('button',{name:'Setzen'}).click()
  await expect(thermostat.getByText('Sollwert bestätigt')).toBeVisible()
  await input.blur()
  const failed=await runtime.evaluate(async({id,path})=>{
   const headers={'Content-Type':'application/json'}
   const connection=await fetch('/runtime/connect?project='+id,{method:'POST',headers,body:'{}'})
   const {session}=await connection.json()
   return (await fetch('/ads/write?project='+id,{method:'POST',headers,
    body:JSON.stringify({session,path,value:27})})).status
  },{id,path:symbol(1,'Setpoint')})
  assert.equal(failed,400)
  await expect(trend.getByText('23.0 °C')).toBeVisible()
  assert.notEqual(await trend.locator('canvas').evaluate(canvas=>canvas.toDataURL()),old)
  const blind=runtime.locator('.Blind')
  await expect(blind.getByText('20 %')).toBeVisible()
  await expect(blind.getByText('Störung')).toBeVisible()
  for(const name of ['Auf','Ab','Stopp']){
   const button=blind.getByRole('button',{name,exact:true})
   const completed=runtime.waitForResponse(response=>response.url().includes('/ads/pulse?'))
   await button.click()
   const reply=await completed
   assert.equal(reply.status(),200)
   assert.equal((await reply.json()).verified,true)
  }
  missing=true
  await expect(trend).toHaveAttribute('data-gaps',/^[1-9]\d*$/)
  await expect(trend.getByText('— °C')).toBeVisible()
  missing=false
  await expect(trend.getByText('23.0 °C')).toBeVisible()
  const publishedKinds=await runtime.evaluate(async project=>{
   const response=await fetch('/published.json?project='+project)
   return (await response.json()).pages[0].items.map(item=>item.kind)
  },id)
  assert.deepEqual(publishedKinds,['Thermostat','Blind','Trend'])
  assert.deepEqual(errors,[])
  console.log('PASS new HMI, bounded thermostat setpoint, blind pulses, trend samples and gaps')
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
