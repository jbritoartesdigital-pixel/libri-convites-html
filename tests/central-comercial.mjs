import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
const baseDir=new URL('../central-comercial/',import.meta.url);
const types={'.html':'text/html','.js':'application/javascript','.css':'text/css'};
const server=createServer(async(req,res)=>{try{const name=new URL(req.url,'http://localhost').pathname.replace(/^\//,'')||'index.html';if(!['index.html','app.js','config.js','styles.css'].includes(name)){res.writeHead(404).end();return;}res.setHeader('content-type',types[name.slice(name.lastIndexOf('.'))]+'; charset=utf-8');res.end(await readFile(new URL(name,baseDir)));}catch{res.writeHead(500).end();}});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true});
let failed=false,price=4321,requests=0;
const product=(code,name,variants)=>({code,name,variants});
try{
 for(const [width,height] of [[390,844],[320,568]]){
  const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce'});
  const errors=[];const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
  await context.route('**/*',async route=>{
   const url=new URL(route.request().url());
   if(url.origin===base)return route.continue();
   if(url.pathname==='/api/v2/commercial-catalog'){
    requests++;
    if(failed)return route.fulfill({status:503,headers:{'access-control-allow-origin':'*'},body:'{}'});
    return route.fulfill({json:{ok:true,products:[
      product('cinematic_video','Vídeo',[{sceneCount:1,priceCents:4000},{sceneCount:3,priceCents:7000}]),
      product('cinematic_interactive','Interativo',[{sceneCount:1,priceCents:5500}]),
      product('interactive_essential','Essencial',[{priceCents:price}]),
      product('book','Livro',[{priceCents:15000}])
    ]},headers:{'access-control-allow-origin':'*'}});
   }
   return route.abort();
  });
  await page.goto(base);
  await page.locator('#directPrices').click();
  await page.getByText('Valores consultados na loja.',{exact:false}).waitFor();
  assert.match(await page.locator('#otherFormats').innerText(),/43,21/);
  assert.match(await page.locator('#cinematicPrices').innerText(),/Indisponível/);
  const link=page.locator('#otherFormats a[href*="modelo=interactive_essential"]').first();
  assert.equal(await link.getAttribute('href'),'https://pedidos.libriconvites.com.br/loja?modelo=interactive_essential');
  assert.equal(await page.locator('#otherFormats a[href*="modelo=book"][href*="ver=exemplos"]').count(),1);
  assert.equal(await page.locator('#orderArea').isVisible(),false);
  await page.locator('#priceBack').click();
  failed=true;await page.locator('#directPrices').click();
  await page.getByText('Não foi possível consultar os valores agora.',{exact:false}).waitFor();
  assert.equal(await page.locator('#cinematicPrices tr').count(),0);
  assert.equal(await page.locator('#otherFormats article').count(),0);
  assert.equal(await page.locator('#priceOrder').isVisible(),true);
  await page.locator('#priceBack').click();failed=false;
  assert.deepEqual(errors,[]);await context.close();
 }
 assert.equal(requests,4);
 console.log('Central: catálogo dinâmico, falha segura, links diretos, exemplos e navegação mobile aprovados com dados sintéticos.');
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
