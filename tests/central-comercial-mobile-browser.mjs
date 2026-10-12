import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createServer} from 'node:http';
import {chromium} from 'playwright';

const PORT=8766;
const root='central-comercial';
const files={
 '/central-comercial/':'index.html',
 '/central-comercial/index.html':'index.html',
 '/central-comercial/styles.css':'styles.css',
 '/central-comercial/app.js':'app.js',
 '/central-comercial/config.js':'config.js'
};
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8'};
const server=createServer((req,res)=>{
 const path=new URL(req.url,'http://127.0.0.1:'+PORT).pathname;
 const file=files[path];
 if(!file){res.writeHead(404);res.end('not found');return;}
 const bytes=readFileSync(root+'/'+file);
 const ext=file.slice(file.lastIndexOf('.'));
 res.writeHead(200,{'content-type':types[ext]});
 res.end(bytes);
});
let browser;
try {
 await new Promise(resolve=>server.listen(PORT,'127.0.0.1',resolve));
 browser=await chromium.launch({headless:true,channel:'chrome'});
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 await context.route('https://midia.libriconvites.com.br/**',route=>route.abort());
 const page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:'+PORT+'/central-comercial/',{waitUntil:'domcontentloaded'});
 await page.locator('.world-card').first().waitFor();

 const meta=await page.locator('meta[property="og:image"]').getAttribute('content');
 assert.match(meta,/preview-central-libri\.jpg$/);
 assert.equal(await page.locator('button[data-video]').count(),3);
 assert.ok((await page.locator('.intro').innerText()).includes('assista ao vídeo'));

 for(const [width,height] of [[320,568],[360,640],[390,844],[430,932]]) {
  await page.setViewportSize({width,height});
  // O rodapé substitui a faixa vazia e encerra a página sem rolagem vertical.
  const social=await page.evaluate(()=>{
    const rect=e=>{const r=e.getBoundingClientRect();return {top:r.top,bottom:r.bottom,left:r.left,right:r.right,height:r.height}};
    const f=document.querySelector('.social-footer');
    const w=document.querySelector('.social-whatsapp');
    const ig=document.querySelector('.social-instagram');
    return {docHeight:document.documentElement.scrollHeight,viewport:innerHeight,
      y:scrollY,footer:rect(f),art:rect(document.querySelector('.art')),
      wa:rect(w),ig:rect(ig),waHref:w.href,igHref:ig.href};
  });
  assert.ok(social.docHeight<=height+2,'sem rolagem vertical em '+width+'x'+height+': '+social.docHeight);
  assert.ok(social.footer.bottom<=height+1,'rodape nao pode cortar no celular');
  assert.ok(social.footer.top>=social.art.bottom-1,'rodape deve iniciar logo apos a arte');
  assert.ok(social.wa.height>=44 && social.ig.height>=44,'botoes sociais confortaveis para toque');
  assert.ok(social.wa.right<=width+1 && social.ig.right<=width+1,'botoes sem overflow horizontal');
  assert.equal(new URL(social.waHref).hostname,'wa.me');
  assert.equal(new URL(social.waHref).pathname,'/5561995705621');
  assert.equal(new URL(social.igHref).pathname,'/libriconvites/');
  assert.equal(new URL(social.igHref).hostname,'www.instagram.com');
  await page.evaluate(()=>window.scrollTo(0,9999));
  assert.equal(await page.evaluate(()=>scrollY),0,'arrastar nao deve rolar a pagina');
  await page.locator('button[data-video="modelos"]').click();
  await page.locator('#modal').waitFor({state:'visible'});
  const checks=await page.evaluate(()=>{
   const measure=id=>{
    const b=document.getElementById(id).getBoundingClientRect();
    return {left:b.left,right:b.right,top:b.top,bottom:b.bottom,width:b.width,height:b.height};
   };
   const modal=measure('modal'),order=measure('order'),next=measure('next'),player=measure('video');
   return {innerWidth,innerHeight,scrollWidth:document.documentElement.scrollWidth,modal,order,next,player,
     dialogOpen:document.getElementById('modal').open,
     actionsVisible:getComputedStyle(document.getElementById('actions')).display!=='none'};
  });
  assert.equal(checks.dialogOpen,true);
  assert.equal(checks.actionsVisible,true);
  assert.ok(checks.scrollWidth<=width+2,'sem scroll horizontal '+width);
  for(const key of ['order','next']){
   const b=checks[key];
   assert.ok(b.top>=-1 && b.bottom<=height+1, key+' nao pode cortar em '+width+'x'+height+': '+JSON.stringify(b));
   assert.ok(b.width>90 && b.height>=40,key+' deve ser clicavel');
  }
  assert.ok(checks.player.height>220 && checks.player.width>110,'video precisa continuar legivel');
  assert.ok(checks.modal.top>=-1 && checks.modal.bottom<=height+1,'modal deve caber na viewport');
  assert.ok(await page.locator('#next').isVisible());
  assert.ok(await page.locator('#order').isVisible());
  assert.ok(await page.locator('#prices').isVisible(), 'terceiro botao somente no video 1');
  const third=await page.locator('#prices').boundingBox();
  assert.ok(third && third.y>=-1 && third.y+third.height<=height+1,'botao de precos visivel na tela '+width);
  assert.ok((await page.locator('.race .label').innerText()).includes('VALORES'));
  assert.ok((await page.locator('.mouse .label').innerText()).includes('COMO PEDIR'));
  assert.ok((await page.locator('.ice .label').innerText()).includes('EXTRAS'));

  await page.locator('#prices').click();
  assert.equal(await page.locator('#priceArea').isVisible(),true);
  assert.equal(await page.locator('.price-table tbody tr').count(),8);
  assert.match(await page.locator('.price-table tbody').innerText(),/5\s+R\$ 110\s+R\$ 155/);
  assert.match(await page.locator('.price-table tbody').innerText(),/8\s+R\$ 185\s+R\$ 250/);
  assert.equal(await page.locator('.format-row').count(),5);
  assert.ok((await page.locator('#priceArea').innerText()).includes('botões aprovados'));
  const pricesBounds=await page.locator('#priceArea').boundingBox();
  assert.ok(pricesBounds && pricesBounds.y>=0 && pricesBounds.y+pricesBounds.height<=height+1,'tabela deve caber no modal');
  await page.locator('button[data-price-product="livro"]').click();
  assert.equal(await page.locator('#orderArea').isVisible(),true);
  assert.equal(await page.locator('#product').inputValue(),'livro');
  await page.locator('#back').click();
  assert.equal(await page.locator('#priceArea').isVisible(),true,'retornar tabela ao escolher formato');
  await page.locator('#priceBack').click();
  assert.equal(await page.locator('#videoArea').isVisible(),true);

  // Próximo vídeo permanece no mesmo modal, sem tabela de preços.

  await page.locator('#next').click();
  assert.ok((await page.locator('#discovery').innerText()).includes('pedido'));
  assert.equal(await page.locator('#video').getAttribute('src'),'https://midia.libriconvites.com.br/central-comercial/lv_0_20261011221337.mp4?v=1');
  assert.equal(await page.locator('#prices').isVisible(),false,'tabela exclusiva do video 1');
  await page.locator('#video').evaluate(el=>el.dispatchEvent(new Event('ended')));
  assert.ok((await page.locator('#discovery').innerText()).includes('Vídeo concluído'));
  await page.locator('#order').click();
  assert.ok(await page.locator('#orderArea').isVisible());
  assert.equal(await page.locator('#goOrder').isDisabled(),true);
  await page.locator('#product').selectOption('livro');
  assert.equal(await page.locator('#goOrder').isEnabled(),true);
  await page.locator('#back').click();
  assert.ok(await page.locator('#next').isVisible());
  await page.locator('#close').click();
  assert.equal(await page.locator('#modal').isVisible(),false);
 }

 await page.locator('button[data-video="adicionais"]').click();
 assert.equal(await page.locator('#next').innerText(),'Voltar ao 1º vídeo →');
 await page.locator('#order').click();
 assert.equal(await page.locator('#extras').isVisible(),true);
 await page.keyboard.press('Escape');
 assert.equal(await page.locator('#modal').isVisible(),false);
 assert.deepEqual(errors,[],'sem erros JS no browser');
 await browser.close(); browser=null;
 console.log('PASSOU | Central Libri preços 8 cenas/5 formatos, escolhas, CTAs 3 caminhos, 320/360/390/430 mobile, modal, rodapé e SEO');
} finally {
 if(browser)await browser.close();
 await new Promise(resolve=>server.close(resolve));
}
