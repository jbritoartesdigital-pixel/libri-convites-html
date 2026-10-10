import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createServer} from 'node:http';
import {chromium} from 'playwright';

const html=readFileSync('painel-desempenho/index.html');
const enhancements=readFileSync('painel-desempenho/analytics-enhancements.js');
const insights=readFileSync('painel-desempenho/insights-v3.js');
const passkeys=readFileSync('painel-desempenho/admin-passkeys.js');
const MB=1024*1024;
const invites=[
 {slug:'menor',title:'Convite menor',path:'/menor/',visits:30,requests:70,bytes:10*MB,mbPerVisit:0.3,consumption:{key:'light',label:'Leve'}},
 {slug:'maior',title:'=HYPERLINK("https://teste.invalid","x")',path:'/maior/',visits:10,requests:90,bytes:100*MB,mbPerVisit:42,consumption:{key:'very-heavy',label:'Muito pesado'},media:[{path:'/maior/imagens/preview.jpg',bytes:72*MB,requests:20},{path:'/maior/abertura.mp4',bytes:24*MB,requests:6}]},
 {title:'Sem destino confiável',path:'https://externo.invalid/',visits:4,requests:9,bytes:7*MB,mbPerVisit:22,consumption:{key:'heavy',label:'Pesado'}}
];
const payload=period=>({
 period,updatedAt:new Date().toISOString(),
 totals:{visits:period==='1d'?10:period==='7d'?70:220,bytes:period==='1d'?50*MB:period==='7d'?350*MB:900*MB,requests:120,activeInvites:3},
 highlights:{topInvite:invites[0],topBandwidth:invites[1],peakDay:{date:'2026-10-08',visits:20},spikes:[{slug:'maior',path:'/maior/',title:'Convite maior',visits:45,baseline:9,multiple:5,date:'2026-10-09'}]},
 timeline:Array.from({length:39},(_,i)=>({date:new Date(Date.UTC(2026,8,1+i)).toISOString().slice(0,10),visits:(i%8)+1})),
 invites
});
let logged=false;const apiHits=[];let storedSettings={alertMb:20,criticalMb:35,eventDates:{}};
const server=createServer((req,res)=>{
 const path=new URL(req.url,'http://localhost:8852');
 const reply=(code,data)=>{res.writeHead(code,{'content-type':'application/json'});res.end(JSON.stringify(data));};
 if(path.pathname==='/api/desempenho/sessao')return reply(logged?200:401,logged?{authenticated:true}:{error:'Não autenticada'});
 if(path.pathname==='/api/desempenho/login'&&req.method==='POST'){logged=true;return reply(200,{authenticated:true});}
 if(path.pathname==='/api/desempenho/config'){
   if(!logged)return reply(401,{error:'Sessão não autenticada'});
   if(req.method==='GET')return reply(200,{settings:storedSettings});
   if(req.method==='PUT'){
     let data='';req.on('data',part=>data+=part);req.on('end',()=>{
       storedSettings=JSON.parse(data);return reply(200,{settings:storedSettings,updated:true});
     });return;
   }
 }
 if(path.pathname==='/api/desempenho/resumo'){
  const period=path.searchParams.get('periodo');apiHits.push(period);
  return ['1d','7d','30d'].includes(period)?reply(200,payload(period)):reply(400,{error:'Período inválido'});
 }
 if(path.pathname==='/painel-desempenho/convites-validos.json'){
  return reply(200,{version:1,slugs:['maior','menor'],eventDates:{menor:'2026-10-01'}});
 }
 if(path.pathname==='/painel-desempenho/analytics-enhancements.js'){
  res.writeHead(200,{'content-type':'text/javascript'});return res.end(enhancements);
 }
 if(path.pathname==='/painel-desempenho/insights-v3.js'){
  res.writeHead(200,{'content-type':'text/javascript'});return res.end(insights);
 }
 if(path.pathname==='/painel-desempenho/admin-passkeys.js'){
  res.writeHead(200,{'content-type':'text/javascript'});return res.end(passkeys);
 }
 res.writeHead(200,{'content-type':'text/html; charset=utf-8'});res.end(html);
});
let browser;
try {
 await new Promise(done=>server.listen(8852,'127.0.0.1',done));
 browser=await chromium.launch({headless:true,channel:'chrome'});
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,acceptDownloads:true});
 const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:8852/painel-desempenho/',{waitUntil:'domcontentloaded'});
 await page.locator('#loginView:not(.hidden)').waitFor();
 assert.equal(await page.locator('#alertsList').isVisible(),false);
 await page.locator('#password').fill('senha-ficticia');
 await page.locator('#loginButton').click();
 await page.locator('#dashboardView:not(.hidden)').waitFor();
 await page.waitForFunction(()=>document.querySelector('#comparisonList')?.textContent.includes('Visitas hoje'));
 assert.equal(await page.locator('#diagnosticButton').isVisible(),true);
 assert.equal(await page.locator('#digitalRegisterButton').isVisible(),true);
 assert.equal(await page.locator('#alertsList').getByText(/Maior tráfego/).count(),1);
 await page.locator('#advancedInsights').evaluate(el=>el.open=true);
 await page.locator('#mediaInvite').selectOption('maior');
 await page.getByText('preview.jpg',{exact:true}).waitFor();
 await page.getByText('5× a média dos 3 dias anteriores').waitFor();
 assert.equal(await page.locator('#pastEventsList .insight-entry').count(),1);
 const oldCount=await page.locator('#pastEventsList .insight-entry').first().textContent();
 assert.ok(oldCount.includes('Convite menor'));
 await page.locator('#alertMb').fill('12');
 await page.locator('#criticalMb').fill('30');
 await page.locator('#saveLimits').click();
 await page.getByText('Configurações salvas na sua conta.').waitFor();
 assert.equal(storedSettings.alertMb,12);
 assert.equal(storedSettings.criticalMb,30);
 await page.locator('#eventInvite').selectOption('maior');
 await page.locator('#eventDate').fill('2026-09-19');
 await page.locator('#saveEventDate').click();
 await page.getByText('Configurações salvas na sua conta.').waitFor();
 assert.equal(storedSettings.eventDates.maior,'2026-09-19');
 const link=page.locator('#tableBody a.invite-link[href="/maior/"]');
 assert.equal(await page.locator('#tableBody tr').count(),2,'somente convites reais');
 assert.equal(await link.count(),1);
 assert.equal(await page.locator('#tableBody a[href*="externo"]').count(),0);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 const tooWide=await page.evaluate(()=>{
   const width=innerWidth;
   return [...document.querySelectorAll('.page,.main-grid,.insights-grid,.chart-card,.summary-card,.table-card')]
     .filter(el=>el.getBoundingClientRect().right>width+1).map(el=>el.className);
 });
 assert.deepEqual(tooWide,[]);

 // Longas séries (30 dias) não podem ampliar o layout além da viewport.
 await page.locator('#sortSelect').selectOption('bytes');
 assert.ok((await page.locator('#tableBody tr').first().textContent()).includes('HYPERLINK'));
 const newPagePromise=context.waitForEvent('page');
 await link.click();
 const opened=await newPagePromise;
 await opened.waitForURL('**/maior/',{timeout:10000});
 assert.equal(new URL(opened.url()).pathname,'/maior/');
 await opened.close();

 await page.locator('button[data-period="30d"]').click();
 await page.waitForFunction(()=>document.querySelector('button[data-period="30d"]').classList.contains('active'));
 await page.waitForFunction(()=>document.querySelector('#statVisits')?.textContent==='220');
 assert.ok(apiHits.includes('30d'));
 // Inspecionar quatro tamanhos reais, sem depender de overflow-x:clip no body.
 for (const width of [320,360,390,412]) {
   await page.setViewportSize({width,height:844});
   const metrics=await page.evaluate(()=>{
     const bounds=selector=>[...document.querySelectorAll(selector)]
       .filter(el=>el.getClientRects().length)
       .map(el=>({name:el.className||el.tagName,left:el.getBoundingClientRect().left,
         right:el.getBoundingClientRect().right, scroll:el.scrollWidth,client:el.clientWidth}));
     const viewport=document.querySelector('.chart-viewport');
     return {viewport:innerWidth,doc:document.documentElement.scrollWidth,body:document.body.scrollWidth,
       window:viewport.getBoundingClientRect().toJSON(),
       chartInner:document.getElementById('chart').getBoundingClientRect().toJSON(),
       chartScroll:viewport.scrollWidth,chartClient:viewport.clientWidth,
       panels:bounds('.page,.main-grid,.insights-grid,.chart-card,.summary-card,.table-card,.panel-header,.panel-description,.insight-sub,.insight-quiet,.hero-copy')};
   });
   assert.equal(metrics.doc<=width+1,true,JSON.stringify(metrics));
   assert.equal(metrics.body<=width+1,true,JSON.stringify(metrics));
   assert.equal(metrics.panels.every(x=>x.left>=-1&&x.right<=width+1),true,JSON.stringify(metrics));
   assert.equal(metrics.window.right<=width+1,true,JSON.stringify(metrics));
   assert.ok(metrics.chartScroll>metrics.chartClient+80,'O gráfico longo deve rolar DENTRO do próprio cartão');
   await page.locator('.chart-viewport').evaluate(el=>el.scrollLeft=120);
   assert.ok(await page.locator('.chart-viewport').evaluate(el=>el.scrollLeft)>0);
 }
 // Testar descrições muito longas e sem espaços no celular estreito.
 await page.setViewportSize({width:320,height:844});
 await page.locator('.panel-description').first().evaluate(el=>{
   el.textContent='Descrição'+ 'palavramuitolonga'.repeat(24);
 });
 const descriptionBounds=await page.locator('.panel-description').first().boundingBox();
 assert.ok(descriptionBounds.x>=0&&descriptionBounds.x+descriptionBounds.width<=321,'Descrição escapou do cartão');
 await page.setViewportSize({width:390,height:844});
 const layout=await page.evaluate(()=>({
   viewport:innerWidth,doc:document.documentElement.scrollWidth,
   chart:document.querySelector('.chart-card').getBoundingClientRect().right,
   summary:document.querySelector('.summary-card').getBoundingClientRect().right,
   list:document.querySelector('.table-card').getBoundingClientRect().right,
 }));
 assert.equal(layout.doc<=layout.viewport,true,JSON.stringify(layout));
 assert.equal(layout.chart<=layout.viewport+1,true,JSON.stringify(layout));
 assert.equal(layout.summary<=layout.viewport+1,true,JSON.stringify(layout));
 assert.equal(layout.list<=layout.viewport+1,true,JSON.stringify(layout));

 await page.locator('#searchInput').fill('HYPERLINK');
 assert.equal(await page.locator('#tableBody tr').count(),1);
 const downloadPromise=page.waitForEvent('download');
 await page.locator('#exportCsvButton').click();
 const download=await downloadPromise;
 assert.equal(download.suggestedFilename(),'libri-desempenho-30d.csv');
 const csv=readFileSync(await download.path(),'utf8');
 assert.ok(csv.includes('"\'=HYPERLINK('));
 assert.ok(csv.includes('30d'));
 assert.equal(csv.trim().split('\r\n').length,2,'CSV deve conter apenas a linha filtrada');
 assert.deepEqual(errors,[]);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 console.log('✓ Login, digital, 🐞, alertas, comparação, links, 30 dias, CSV e mobile sem overflow');
} finally {await browser?.close();await new Promise(done=>server.close(done));}
