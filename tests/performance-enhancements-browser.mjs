import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createServer} from 'node:http';
import {chromium} from 'playwright';

const html=readFileSync('painel-desempenho/index.html');
const enhancements=readFileSync('painel-desempenho/analytics-enhancements.js');
const passkeys=readFileSync('painel-desempenho/admin-passkeys.js');
const multisistemas=readFileSync('painel-desempenho/multisistemas.js');
const multiCss=readFileSync('painel-desempenho/multisistemas.css');
const MB=1024*1024;
const invites=[
 {title:'Convite menor',path:'/menor/',visits:30,requests:70,bytes:10*MB,mbPerVisit:0.3,consumption:{key:'light',label:'Leve'}},
 {title:'=HYPERLINK("https://teste.invalid","x")',path:'/maior/',visits:10,requests:90,bytes:100*MB,mbPerVisit:42,consumption:{key:'very-heavy',label:'Muito pesado'},media:[{path:'/maior/abertura.mp4',bytes:90*MB,requests:45},{path:'/maior/capa.webp',bytes:3*MB,requests:8}]},
 {title:'Sem destino confiável',path:'https://externo.invalid/',visits:4,requests:9,bytes:7*MB,mbPerVisit:22,consumption:{key:'heavy',label:'Pesado'}}
];
const payload=period=>({
 period,updatedAt:new Date().toISOString(),
 totals:{visits:period==='1d'?10:period==='7d'?70:220,bytes:period==='1d'?50*MB:period==='7d'?350*MB:900*MB,requests:120,activeInvites:3},
 highlights:{topInvite:invites[0],topBandwidth:invites[1],peakDay:{date:'2026-10-08',visits:20},
   bandwidthSpikes:[{title:'Convite maior',path:'/maior/',multiple:2.4,bytes:90*MB}],
   hourlySpikes:[{title:'Convite maior',path:'/maior/',visits:45,multiple:15,previousHours:6,
     hourStart:'2026-10-10T11:00:00.000Z',hourEnd:'2026-10-10T12:00:00.000Z'}]},
 dailyInviteVisits:[{path:'/maior/',days:[{date:'2026-10-02',visits:8}]}],
 timeline:Array.from({length:39},(_,i)=>({date:new Date(Date.UTC(2026,8,1+i)).toISOString().slice(0,10),visits:(i%8)+1})),
 invites
});
let logged=false;const apiHits=[];
let settings={alertMb:20,criticalMb:35,eventDates:{}};
const server=createServer(async(req,res)=>{
 const path=new URL(req.url,'http://localhost:8852');
 const reply=(code,data)=>{res.writeHead(code,{'content-type':'application/json'});res.end(JSON.stringify(data));};
 if(path.pathname==='/api/desempenho/sessao')return reply(logged?200:401,logged?{authenticated:true}:{error:'Não autenticada'});
 if(path.pathname==='/api/desempenho/login'&&req.method==='POST'){logged=true;return reply(200,{authenticated:true});}
 if(path.pathname==='/api/desempenho/config'){
  if(!logged)return reply(401,{error:'Sessão não autenticada'});
  if(req.method==='GET')return reply(200,{settings});
  if(req.method==='PUT'){
   let raw='';for await(const chunk of req)raw+=chunk;
   settings=JSON.parse(raw);
   return reply(200,{settings,updated:true});
  }
 }
 if(path.pathname==='/api/desempenho/resumo'){
  const period=path.searchParams.get('periodo');apiHits.push(period);
  return ['1d','7d','30d'].includes(period)?reply(200,payload(period)):reply(400,{error:'Período inválido'});
 }
 if(path.pathname==='/painel-desempenho/convites-validos.json'){
  return reply(200,{version:1,slugs:['maior','menor']});
 }
 if(path.pathname==='/api/desempenho/rsvp')return reply(200,{totals:{events:1,yes:3,no:0,pending:2},events:[{title:'Festa de teste',yes:3,no:0,pending:2,adults:3,children:0,recent:1}]});
 if(path.pathname==='/api/desempenho/presentes')return reply(200,{totals:{lists:1,items:2,reserved:1,confirmedCents:0},lists:[]});
 if(path.pathname==='/api/desempenho/loja')return reply(200,{traffic:{views:25,visits:19},journeys:{total:10,linked:2,paid:1,conversionPct:10,stages:[],outcomes:{inactive:0},products:[],attribution:{recorded:5,sources:[{label:'Instagram',journeys:5,paid:1}],media:[],devices:[],countries:[],regions:[],cities:[],interests:[]}}});
 if(path.pathname==='/api/desempenho/pedidos')return reply(200,{totals:{orders:2,storeOrders:2,paidOrders:1,awaitingPayment:1},statuses:[{source:'store',status:'awaiting_payment',total:1,paid:0}],funnel:{instrumented:false}});
 // Serve real PWA assets instead of the HTML fallback used for invite routes.
 const pwaFiles={
  '/painel-desempenho/libri-pwa-admin.js':['text/javascript','libri-pwa-admin.js'],
  '/painel-desempenho/libri-pwa-sw.js':['text/javascript','libri-pwa-sw.js'],
  '/painel-desempenho/libri-admin.webmanifest':['application/manifest+json','libri-admin.webmanifest'],
  '/painel-desempenho/libri-pwa-192.png':['image/png','libri-pwa-192.png'],
  '/painel-desempenho/libri-pwa-512.png':['image/png','libri-pwa-512.png']
 };
 if(Object.hasOwn(pwaFiles,path.pathname)){
  const [type,file]=pwaFiles[path.pathname];
  res.writeHead(200,{'content-type':type,'cache-control':'no-store'});
  return res.end(readFileSync('painel-desempenho/'+file));
 }
 if(path.pathname==='/painel-desempenho/multisistemas.css'){
  res.writeHead(200,{'content-type':'text/css'});return res.end(multiCss);
 }
 if(path.pathname==='/painel-desempenho/multisistemas.js'){
  res.writeHead(200,{'content-type':'text/javascript'});return res.end(multisistemas);
 }
 if(path.pathname==='/painel-desempenho/analytics-enhancements.js'){
  res.writeHead(200,{'content-type':'text/javascript'});return res.end(enhancements);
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
 const manifestResponse=await context.request.get('http://127.0.0.1:8852/painel-desempenho/libri-admin.webmanifest');
 assert.equal(manifestResponse.status(),200);
 assert.match(manifestResponse.headers()['content-type'],/manifest\+json/);
 const manifest=await manifestResponse.json();
 assert.equal(manifest.start_url,'/painel-desempenho/');
 assert.equal(manifest.display,'standalone');
 for(const icon of manifest.icons){
  const response=await context.request.get('http://127.0.0.1:8852'+icon.src);
  assert.equal(response.status(),200);
  assert.match(response.headers()['content-type'],/image\/png/);
 }
 await page.waitForFunction(async()=>Boolean(await navigator.serviceWorker.getRegistration('/painel-desempenho/')));

 assert.equal(await page.locator('#alertsList').isVisible(),false);
 await page.locator('#password').fill('senha-ficticia');
 await page.locator('#loginButton').click();
 await page.locator('#dashboardView:not(.hidden)').waitFor();
 await page.waitForFunction(()=>document.querySelector('#comparisonList')?.textContent.includes('Visitas hoje'));
 await page.waitForFunction(()=>document.querySelector('#alertLimit')?.value==='20');
 assert.equal(await page.locator('#desMultiTabs [role="tab"]').count(),7);
 await page.locator('#desMultiTabs [data-tab="overview"]').click();
 await page.locator('#des-overview-kpis').getByText('Visitas aos convites').waitFor();
 await page.locator('#des-event-source').selectOption('rsvp');
 await page.locator('#des-event-list').getByText('Festa de teste').waitFor();
 await page.locator('#des-event-search').fill('INEXISTENTE');
 await page.locator('#des-event-list').getByText(/Nenhum registro/).waitFor();
 await page.locator('#des-event-search').fill('');
 await page.locator('#des-event-source').selectOption('');
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 await page.locator('#desMultiTabs [data-tab="rsvp"]').click();
 await page.locator('#des-rows-rsvp').getByText('Festa de teste').waitFor();
 await page.locator('#desMultiTabs [data-tab="presentes"]').click();
 await page.locator('#des-kpis-presentes').getByText('Listas').waitFor();
 await page.locator('#desMultiTabs [data-tab="loja"]').click();
 await page.locator('#des-rows-loja').getByText('Instagram').waitFor();
 await page.locator('#des-kpis-loja').getByText('Visualizações estimadas').waitFor();
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 await page.locator('#desMultiTabs [data-tab="pedidos"]').click();
 await page.locator('#des-funnel').getByText(/Coleta de etapas ainda não disponível/).waitFor();
 await page.locator('#desMultiTabs [data-tab="convites"]').click();
 assert.equal(await page.locator('details#mediaDetails').getAttribute('open'),null);
 assert.equal(await page.locator('#alertsList').getByText(/Pico de dados/).count(),1);
 assert.equal(await page.locator('#alertsList').getByText(/Pico de 1h/).count(),1);
 await page.locator('#mediaDetails > summary').click();
 await page.locator('#mediaInvite').selectOption('/maior/');
 assert.ok((await page.locator('#mediaList').innerText()).includes('abertura.mp4'));
 assert.ok((await page.locator('#mediaList').innerText()).includes('90 MB'));
 await page.locator('#limitsDetails > summary').click();
 await page.locator('#lightLimit').fill('4');
 await page.locator('#alertLimit').fill('50');
 await page.locator('#criticalLimit').fill('70');
 await page.locator('#limitsSave').click();
 await page.getByText('Salvo.',{exact:true}).first().waitFor();
 assert.equal(settings.lightMaxMb,4);
 assert.equal(settings.alertMb,50);
 assert.equal(settings.criticalMb,70);
 assert.ok((await page.locator('#tableBody tr').filter({hasText:'HYPERLINK'}).innerText()).includes('Moderado'));
 await page.locator('#expiredDetails > summary').click();
 await page.locator('#eventInvite').selectOption('/maior/');
 await page.locator('#eventDate').fill('2026-10-01');
 await page.locator('#eventSave').click();
 await page.locator('#expiredList').getByText(/Festa: 01\/10/).waitFor();
 assert.equal(settings.eventDates.maior,'2026-10-01');
 assert.ok((await page.locator('#expiredList').innerText()).includes('8 visitas após a festa'));
  assert.equal(await page.locator('#diagnosticButton').isVisible(),true);
 assert.equal(await page.locator('#digitalRegisterButton').isVisible(),true);
 assert.equal(await page.locator('#alertsList').getByText(/Maior tráfego/).count(),1);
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
 await page.locator('#des-panel-convites .panel-description').first().evaluate(el=>{
   el.textContent='Descrição'+ 'palavramuitolonga'.repeat(24);
 });
 const descriptionBounds=await page.locator('#des-panel-convites .panel-description').first().boundingBox();
 assert.ok(descriptionBounds.x>=0&&descriptionBounds.x+descriptionBounds.width<=321,'Descrição escapou do cartão');
 await page.setViewportSize({width:390,height:844});
 const layout=await page.evaluate(()=>({
   viewport:innerWidth,doc:document.documentElement.scrollWidth,
   chart:document.querySelector('.chart-card').getBoundingClientRect().right,
   summary:document.querySelector('.summary-card').getBoundingClientRect().right,
   list:document.querySelector('#des-panel-convites .table-card').getBoundingClientRect().right,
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
