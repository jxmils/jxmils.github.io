// Exercise production assets on localhost. Frame intervals describe this
// browser session, not presentation timestamps from the display controller.
import { chromium } from 'playwright';
import { preview } from 'vite';
import assert from 'node:assert/strict';

const server = await preview({preview:{host:'127.0.0.1',port:0,open:false}});
const base = 'http://127.0.0.1:' + server.httpServer.address().port;
const browser = await chromium.launch({
  channel:process.env.CHROME_CHANNEL || 'chrome',
  args:process.platform==='darwin' ? ['--enable-gpu','--use-angle=metal'] : ['--enable-gpu']
});
try {
  for (const mode of ['desktop','touch','reduced']) {
    const touch = mode==='touch';
    const page = await browser.newPage({
      viewport:touch ? {width:390,height:844} : {width:1360,height:840},
      hasTouch:touch,isMobile:touch,deviceScaleFactor:touch?2:1,
      reducedMotion:mode==='reduced'?'reduce':'no-preference'
    });
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
    await page.route('**/*', route => {
      const url=new URL(route.request().url());
      return url.protocol.startsWith('http') && url.origin!==base ? route.abort() : route.continue();
    });
    await page.goto(base);
    await page.waitForSelector('body.room-ready',{timeout:90000});
    await page.waitForSelector('#room-loading',{state:'hidden'});
    const canvas=page.locator('#room-canvas');
    const desktop=page.locator('#desktop');
    if(mode!=='reduced'){
      const results=await page.evaluate(async touch=>{
        const c=document.querySelector('canvas'), stamps=[];
        const input=(type,x)=>c.dispatchEvent(new PointerEvent(type,{
          pointerType:touch?'touch':'mouse',pointerId:1,clientX:x,clientY:innerHeight*.48,bubbles:true
        }));
        if(touch)input('pointerdown',innerWidth*.5);
        await new Promise(resolve=>{
          let start;
          function next(t){
            start??=t;
            stamps.push(t);
            input('pointermove',innerWidth*(.5+.46*Math.sin(Math.PI*(t-start)/2000)));
            if(t-start<8000)requestAnimationFrame(next);
            else resolve();
          }
          requestAnimationFrame(next);
        });
        if(touch)input('pointerup',innerWidth*.5);
        const dt=stamps.slice(1).map((v,i)=>v-stamps[i]).sort((a,b)=>a-b);
        return {frames:dt.length,fps:dt.length*1000/(stamps.at(-1)-stamps[0]),
          p95ms:dt[Math.floor(.95*dt.length)],over50ms:dt.filter(v=>v>50).length};
      },touch);
      console.log(mode,results);
    }
    await canvas.focus();
    await page.keyboard.press('r');
    await page.waitForFunction(()=>!document.querySelector('#enter-desktop').disabled);
    if(mode==='desktop'){
      await page.mouse.move(605,510);
      await page.waitForSelector('body.monitor-hover');
      await page.mouse.click(605,510);
    } else if(touch) await page.locator('#enter-desktop').tap();
    else await page.keyboard.press('Enter');
    await page.waitForSelector('#desktop.visible');
    assert.ok(await desktop.evaluate(e=>!e.inert));
    for(const id of ['research','experience','education','projects','contact','about']){
      await page.locator('[data-window="portfolio-'+id+'"]').click();
      assert.ok(await page.locator('#portfolio-'+id).isVisible());
    }
    await page.locator('[data-view-toggle]').click();
    await page.locator('[data-terminal-form] input').fill('help');
    await page.keyboard.press('Enter');
    assert.match(await page.locator('[data-terminal-output]').innerText(), /whoami/i);
    await page.keyboard.press('Escape');
    await page.waitForFunction(()=>!document.querySelector('#enter-desktop').disabled);
    assert.equal(await desktop.getAttribute('aria-hidden'),'true');
    // Cancel as the monitor and UI cross-fade.
    if(mode!=='reduced'){
      await page.locator('#enter-desktop').click();
      await page.waitForSelector('#desktop.revealing',{state:'attached'});
      await page.keyboard.press('Escape');
      await page.waitForFunction(()=>!document.querySelector('#enter-desktop').disabled);
      assert.ok(!await desktop.isVisible());
    }
    await page.goto(base+'/profile.html');
    assert.ok(await page.locator('.standalone-portfolio').isVisible());
    assert.deepEqual(errors,[]);
    await page.close();
    console.log(mode,'passed');
  }
} finally {
  await browser.close();
  server.httpServer.close();
}
