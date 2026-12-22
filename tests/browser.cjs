const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const {PNG}=require('pngjs');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',headless:true,args:['--no-sandbox','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const errors=[], url=pathToFileURL(path.join(__dirname,'../app/src/main/assets/index.html')).href;
 try{
  const page=await browser.newPage({viewport:{width:1024,height:600}});
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(url);
  await page.locator('#start').click();
  await page.waitForFunction(()=>window.Stonewake?.state().chunks>=9,{},{timeout:60000});
  const initial=await page.evaluate(()=>Stonewake.state());
  assert.equal(initial.playing,true);
  const png=PNG.sync.read(await page.screenshot({path:'stonewake-desktop.png'}));
  const colors=new Set();
  for(let y=100;y<450;y+=10)for(let x=120;x<900;x+=10){let n=(y*png.width+x)*4;colors.add(png.data.subarray(n,n+3).toString('hex'))}
  assert.ok(colors.size>20,'Rendered world must contain varied colors');
  await page.keyboard.down('w');await page.waitForTimeout(700);await page.keyboard.up('w');
  const moved=await page.evaluate(()=>Stonewake.state());
  assert.ok(Math.hypot(moved.position.x-initial.position.x,moved.position.z-initial.position.z)>.05,'Player should move');
  await page.keyboard.press('e');await page.locator('#inventory').waitFor({state:'visible'});
  assert.equal(await page.locator('#craftGrid button').count(),9);
  await page.locator('#closeBag').click();
  await page.locator('#pause').click();await page.locator('#save').click();await page.locator('#quit').click();
  await page.locator('#load').click();await page.waitForFunction(()=>Stonewake.state().playing);
  await page.close();
  const phone=await browser.newPage({viewport:{width:800,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:1});
  phone.on('pageerror',e=>errors.push(e.message));await phone.goto(url);await phone.locator('#start').tap();
  await phone.waitForFunction(()=>Stonewake.state().chunks>=5,{},{timeout:60000});await phone.locator('#bag').tap();
  assert.ok(await phone.locator('#inventory').isVisible());await phone.locator('#closeBag').tap();
  await phone.screenshot({path:'stonewake-mobile.png'});
  assert.deepEqual(errors,[],'No runtime JavaScript errors');
  console.log('PASS: real Chromium WebGL rendering, movement, inventory, crafting controls, saving and mobile UI');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
