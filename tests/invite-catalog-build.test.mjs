import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
test('catálogo publica somente diretórios reais com index.html',()=>{
 const data=JSON.parse(readFileSync('painel-desempenho/convites-validos.json','utf8'));
 assert.equal(data.version,1);
 assert.ok(data.slugs.length>20);
 assert.ok(data.slugs.includes('lucca-1-ano'));
 assert.ok(data.slugs.includes('o-primeiro-aninho-de-benicio'));
 assert.ok(data.slugs.includes('fazendinha-do-noah'));
 assert.equal(data.slugs.some(x=>x.startsWith('modelo-')||x.startsWith('demo-')),false);
 assert.equal(data.slugs.some(x=>['painel-desempenho','imagens','editor','motor'].includes(x)),false);
 assert.deepEqual(data.slugs,[...data.slugs].sort());
});
