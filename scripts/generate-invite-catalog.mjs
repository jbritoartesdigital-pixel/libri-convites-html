import {readdir,stat,writeFile,mkdir} from 'node:fs/promises';
import {join} from 'node:path';

const excluded=new Set([
  'painel-desempenho','imagens','editor','motor','teste-motor','worker-desempenho',
  'libri-desempenho','api','admin'
]);
const excludedPrefix=/^(?:modelo-|demo-|teste-)/i;
const names=await readdir('.');
const slugs=[];
for(const name of names){
  if(excluded.has(name)||excludedPrefix.test(name)||! /^[a-z0-9][a-z0-9-]*$/i.test(name))continue;
  const folder=await stat(name).catch(()=>null);
  if(!folder?.isDirectory())continue;
  const entry=await stat(join(name,'index.html')).catch(()=>null);
  if(!entry?.isFile())continue;
  slugs.push(name.toLowerCase());
}
slugs.sort();
await mkdir('painel-desempenho',{recursive:true});
await writeFile('painel-desempenho/convites-validos.json',JSON.stringify({
  version:1,source:'libri-convites-html',slugs
},null,2)+'\n');
console.log('Catálogo de convites reais:',slugs.length,'slugs.');
