import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
import {chromium} from 'playwright';
const root='chadecasanovabarbaraeluiz';
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8',
 '.png':'image/png','.jpg':'image/jpeg'};
const server=createServer((req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname;
 const name=path.endsWith('/')?'index.html':path.split('/').pop();
 if(!/^[\w.-]+$/.test(name)){res.writeHead(404);res.end();return}
 try{
  const type=types[name.slice(name.lastIndexOf('.'))]||'application/octet-stream';
  const buffer=readFileSync(root+'/'+name);
  res.writeHead(200,{'content-type':type,'cache-control':'no-store'});res.end(buffer);
 }catch{res.writeHead(404);res.end('Not Found')}
});
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
const origin='http://127.0.0.1:'+server.address().port;
let browser,context,page;
try{
 browser=await chromium.launch({headless:true,channel:'chrome'});
 context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,
  isMobile:true,reducedMotion:'reduce',locale:'pt-BR'});
 page=await context.newPage();
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',route=>{
  const url=route.request().url();
  if(url.startsWith(origin+'/'))return route.continue();
  if(url.includes('presentes.libriconvites.com.br/embed/'))
   return route.fulfill({status:200,contentType:'text/html',
    body:'<!doctype html><html><head><meta name="viewport" content="width=device-width"></head>'+
     '<body style="margin:0"><h1>Lista de presentes</h1><main style="height:1900px">100 presentes disponíveis</main>'+
     '<button id="last">Concluir</button></body></html>'});
  return route.abort();
 });
 await page.goto(origin+'/',{waitUntil:'domcontentloaded'});
 await page.locator('#envelope-cover').click();
 await page.locator('#envelope-cover').waitFor({state:'hidden'});
 for(const [width,height] of [[320,568],[360,640],[390,844],[430,932],[820,390]]){
  await page.setViewportSize({width,height});
  await page.waitForTimeout(110);
  const info=await page.evaluate(()=>{
   const outer=document.querySelector('#invitation-page');
   const main=outer.querySelector('main');
   const nodes=[...main.children].filter(e=>!e.classList.contains('botanical'));
   const visibleBounds=nodes.map(e=>({tag:e.tagName,cls:e.className,
    top:e.getBoundingClientRect().top,bottom:e.getBoundingClientRect().bottom}));
   return {
    docScroll:document.documentElement.scrollHeight,
    bodyScroll:document.body.scrollHeight,
    view:innerHeight,visualHeight:outer.getBoundingClientRect().height,
    overflow:main.scrollHeight-main.clientHeight,
    fit:main.style.getPropertyValue('--card-fit'),
    children:visibleBounds,
    pageScroll:scrollY
   };
  });
  assert.ok(Math.abs(info.visualHeight-height)<=2,'altura do convite fixa: '+JSON.stringify({width,height,info}));
  assert.ok(info.docScroll<=height+2,'página rolável em '+width+'x'+height+': '+JSON.stringify(info));
  assert.ok(info.children.every(n=>n.top>=-3&&n.bottom<=height+3),
   'conteúdo cortado em '+width+'x'+height+': '+JSON.stringify(info));
  await page.evaluate(()=>window.scrollTo(0,1000));
  const scroll=await page.evaluate(()=>window.scrollY);
  assert.equal(scroll,0,'não pode puxar a página em '+width+'x'+height);
 }
 await page.setViewportSize({width:390,height:844});
 await page.locator('#open-gifts').click();
 await page.locator('#gift-dialog').waitFor({state:'visible'});
 const dialog=await page.locator('#gift-dialog').evaluate(el=>({
  width:el.getBoundingClientRect().width,height:el.getBoundingClientRect().height,
  heightAvailable:innerHeight,iframeHeight:el.querySelector('iframe').getBoundingClientRect().height,
  clipboard:el.querySelector('iframe').getAttribute('allow')
 }));
 assert.ok(dialog.height>=dialog.heightAvailable-22,
   'modal deve ocupar quase toda a altura: '+JSON.stringify(dialog));
 assert.ok(dialog.width>=375,'modal largo no celular: '+JSON.stringify(dialog));
 assert.ok(dialog.iframeHeight>=dialog.heightAvailable-32,'iframe deve preencher modal');
 assert.equal(dialog.clipboard,'clipboard-write','permitir Clipboard API no iframe');
 const frame=page.frameLocator('#shared-frame');
 await frame.locator('#last').waitFor({state:'attached'});
 await frame.locator('#last').evaluate(el=>el.scrollIntoView({block:'end'}));
 const iframeScroll=await frame.locator('body').evaluate(el=>document.scrollingElement.scrollTop);
 assert.ok(iframeScroll>=700,'rolagem interna da lista deve continuar: '+iframeScroll);
 assert.equal(await page.evaluate(()=>scrollY),0,'popup não move a página fixa');
 await page.locator('#close-gifts').click();
 assert.equal(await page.locator('#gift-dialog').evaluate(el=>el.open),false);
 assert.deepEqual(errors,[],'erros JavaScript do convite');
 console.log('✓ Convite fixo em 320x568, 360x640, 390x844, 430x932 e 820x390.');
 console.log('✓ Sem rolagem externa; botoes funcionais; iframe da lista rola independente.');
}finally{
 await context?.close();await browser?.close();
 await new Promise(ok=>server.close(ok));
}
