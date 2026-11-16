import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {Script} from "node:vm";

const html=readFileSync(new URL("../painel-desempenho/index.html",import.meta.url),"utf8");

test("Desempenho has distinct albums and independent filters, not camera presets",()=>{
  assert.match(html,/id="momentsSection"/);
  assert.match(html,/Libri Moments \| Álbuns e filtros/);
  assert.match(html,/<option value="album">Somente álbuns<\/option>/);
  assert.match(html,/<option value="filter">Somente filtros<\/option>/);
  assert.match(html,/Filtros independentes/);
  assert.match(html,/const type=item.kind==="filter"/);
  assert.match(html,/item.kind==="album"\?metric\(item.uploads\):"—"/);
  assert.doesNotMatch(html,/id="cameraPresetsStats"/);
});

test("Moments metrics load independently of invitation analytics and reuse date period",()=>{
  assert.match(html,/void loadMomentsData\(period,version\);/);
  assert.match(html,/api\("\/moments\?periodo="\+encodeURIComponent\(period\)\)/);
  assert.match(html,/if\(version!==loadVersion \|\| dashboardView.classList.contains\("hidden"\)\)return;/);
  assert.match(html,/Dados dos álbuns e filtros indisponíveis. Os convites continuam funcionando normalmente/);
  assert.match(html,/formatNumber\(total.filters\|\|0\)/);
  assert.match(html,/function renderTable\(/,"Original invitation ranking stays");
  assert.match(html,/function renderMoments\(/,"Moment rankings are separate");
});

test("Dashboard inline JavaScript remains syntactically valid",()=>{
  const scripts=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)]
    .map(match=>match[1]).filter(code=>code.trim());
  assert.ok(scripts.length>0);
  for(const script of scripts){
    assert.doesNotThrow(()=>new Script(script,{filename:"painel-desempenho/index.html"}));
  }
});
