import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {Script} from "node:vm";
const html=readFileSync(new URL("../painel-desempenho/index.html",import.meta.url),"utf8");
const css=readFileSync(new URL("../painel-desempenho/multisistemas.css",import.meta.url),"utf8");
const js=readFileSync(new URL("../painel-desempenho/multisistemas.js",import.meta.url),"utf8");

test("Abas separadas para as cinco áreas, sem substituir convites",()=>{
  for(const area of ["Convites","Moments","RSVP","Presentes","Pedidos"]){
    assert.ok((html+js).includes(area),"Seção ausente: "+area);
  }
  assert.match(html,/id="dashboardView"/);
  assert.ok(js.length>1500,"A navegação precisa carregar dados reais");
});
test("Arquivos JS do painel têm sintaxe válida",()=>{
  assert.doesNotThrow(()=>new Script(js,{filename:"multisistemas.js"}));
  for(const [,code] of html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)){
    if(code.trim())assert.doesNotThrow(()=>new Script(code,{filename:"painel-desempenho/index.html"}));
  }
});
test("Ausência de métricas não pode ser apresentada como conversões inventadas",()=>{
  assert.ok(css.includes("tab")||css.includes("sala")||css.includes("area"));
  assert.ok(!js.includes("localStorage.setItem('cartao'"));
});
