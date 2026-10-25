import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync, statSync, existsSync} from 'node:fs';
import {join} from 'node:path';

test('catálogo publica somente diretórios reais com index.html', () => {
  const data=JSON.parse(readFileSync('painel-desempenho/convites-validos.json','utf8'));
  assert.equal(data.version,1);
  assert.equal(data.source,'libri-convites-html');
  assert.ok(Array.isArray(data.slugs));
  assert.ok(data.slugs.length>0,'Deve haver pelo menos um convite publicado.');

  const excluded=new Set([
    'painel-desempenho','imagens','editor','motor','teste-motor','worker-desempenho',
    'libri-desempenho','api','admin'
  ]);
  const excludedPrefix=/^(?:modelo-|demo-|teste-)/i;
  const expected=readdirSync('.').filter(name=>{
    if(excluded.has(name)||excludedPrefix.test(name)||!/^[a-z0-9][a-z0-9-]*$/i.test(name))return false;
    try {
      return statSync(name).isDirectory()&&existsSync(join(name,'index.html'))&&statSync(join(name,'index.html')).isFile();
    } catch {
      return false;
    }
  }).map(name=>name.toLowerCase()).sort();

  // Nunca exigir convites específicos: festas encerradas são removidas do GitHub.
  // Comparar o catálogo gerado com as pastas que realmente existem nesta publicação.
  assert.deepEqual(data.slugs,expected);
  assert.deepEqual(data.slugs,[...new Set(data.slugs)].sort());
});
