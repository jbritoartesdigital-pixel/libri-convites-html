import {readdir,stat,writeFile,mkdir,readFile} from 'node:fs/promises';
import {join} from 'node:path';

const excluded=new Set([
  'painel-desempenho','imagens','editor','motor','teste-motor','worker-desempenho',
  'libri-desempenho','api','admin'
]);
const excludedPrefix=/^(?:modelo-|demo-|teste-)/i;
const names=await readdir('.');
const slugs=[];
const eventDates={};
for(const name of names){
  if(excluded.has(name)||excludedPrefix.test(name)||! /^[a-z0-9][a-z0-9-]*$/i.test(name))continue;
  const folder=await stat(name).catch(()=>null);
  if(!folder?.isDirectory())continue;
  const entry=await stat(join(name,'index.html')).catch(()=>null);
  if(!entry?.isFile())continue;
  slugs.push(name.toLowerCase());
  // Só extrair datas explícitas em formato ISO dos arquivos de configuração.
  // Não adivinhar datas lendo texto de convites ou nome de pastas.
  try {
    const data=JSON.parse(await readFile(join(name,'config.json'),'utf8'));
    const candidates=[data?.evento?.data,data?.evento?.dataISO,data?.dataEvento,
      data?.eventDate,data?.countdown?.alvo];
    for(const value of candidates) {
      if(typeof value!=='string')continue;
      const match=/^(20\d{2}-\d{2}-\d{2})(?:T|$)/.exec(value);
      if(!match)continue;
      const date=match[1];
      if(new Date(date+'T12:00:00Z').toISOString().slice(0,10)===date) {
        eventDates[name.toLowerCase()]=date;break;
      }
    }
  }catch{}

}
slugs.sort();
await mkdir('painel-desempenho',{recursive:true});
await writeFile('painel-desempenho/convites-validos.json',JSON.stringify({
  version:1,source:'libri-convites-html',slugs,eventDates
},null,2)+'\n');
console.log('Catálogo de convites reais:',slugs.length,'slugs.');
