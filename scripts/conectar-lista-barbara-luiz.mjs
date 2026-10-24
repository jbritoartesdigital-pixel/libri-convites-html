#!/usr/bin/env node
/**
 * Provisionamento MANUAL do chá de Bárbara e Luiz via GitHub Actions.
 * Usa os secrets do GitHub; NUNCA grava chave administrativa no repositório.
 * Reutiliza banco existente somente quando indicado, usando tabela com nome isolado.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, appendFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = resolve(ROOT, 'chadecasanovabarbaraeluiz');
const CONFIG = resolve(BASE, 'worker/wrangler.toml');
const DB_DEFAULT = 'lista-presentes-barbara-luiz';
const WORKER_NAME = 'lista-presentes-barbara-luiz';
const table = 'cha_barbara_luiz_presentes';

function ensure(value, message) {
  if (!value) throw new Error(message);
  return value;
}
function command(bin, args, options={}) {
  return execFileSync(bin,args,{cwd:ROOT,encoding:'utf8',stdio:['ignore','pipe','pipe'],...options}).trim();
}
function wrangler(args,options={}) {return command('wrangler',args,options);}
function note(text) {
  const summary=process.env.GITHUB_STEP_SUMMARY;
  if(summary)appendFileSync(summary, text+'\n');
  else console.log(text);
}
function escapeSql(text) {return text.replaceAll("'", "''");}
function dbId(record) {return record.uuid||record.id||record.database_id;}
function listDatabases() {
  const data=JSON.parse(wrangler(['d1','list','--json']));
  return Array.isArray(data) ? data : data.result || [];
}
async function getWorkersSubdomain() {
  const url='https://api.cloudflare.com/client/v4/accounts/'+process.env.CLOUDFLARE_ACCOUNT_ID+'/workers/subdomain';
  const response=await fetch(url,{headers:{Authorization:'Bearer '+process.env.CLOUDFLARE_API_TOKEN}});
  if(!response.ok) throw Error('Não foi possível consultar o subdomínio workers.dev ('+response.status+').');
  const data=await response.json();
  return ensure(data?.result?.subdomain, 'Subdomínio workers.dev não configurado na conta Cloudflare.');
}
async function waitForUrl(url) {
  for(let attempt=0;attempt<5;attempt++){
    try{
      const response=await fetch(url+'/presentes',{headers:{accept:'application/json'}});
      if(response.ok) {
        const data=await response.json();
        if(Array.isArray(data.itens))return data.itens.length;
      }
    }catch{}
    await new Promise(r=>setTimeout(r,1400));
  }
  throw Error('Worker implantado, porém a API não respondeu ao teste. Verifique workers.dev antes de compartilhar o convite.');
}
async function main() {
  ensure(process.env.CLOUDFLARE_API_TOKEN, 'Falta o secret CLOUDFLARE_API_TOKEN.');
  ensure(process.env.CLOUDFLARE_ACCOUNT_ID, 'Falta o secret CLOUDFLARE_ACCOUNT_ID.');
  ensure(process.env.LIBRI_PRESENTES_ADMIN_TOKEN, 'Crie primeiro o secret LIBRI_PRESENTES_ADMIN_TOKEN com uma chave forte em Settings > Secrets and variables > Actions. Nunca envie a chave por chat.');
  if(process.env.LIBRI_PRESENTES_ADMIN_TOKEN.length<24)throw Error('LIBRI_PRESENTES_ADMIN_TOKEN precisa ter pelo menos 24 caracteres.');

  const requested=(process.env.D1_DATABASE_NAME||'').trim()||DB_DEFAULT;
  if(!/^[a-zA-Z0-9_-]{3,80}$/.test(requested))throw Error('Nome do banco inválido.');
  let databases=listDatabases();
  let db=databases.find(d=>d.name===requested);

  if(!db) {
    console.log('Criando novo banco D1: '+requested);
    try {
      wrangler(['d1','create',requested],{stdio:['ignore','pipe','pipe']});
    }catch(e){
      throw new Error('Não foi possível criar D1 (limite da conta ou permissão da API). Se os 10 bancos estiverem ocupados, execute novamente informando o nome de um D1 existente no campo banco_d1_existente. Nenhum banco será excluído.');
    }
    databases=listDatabases();
    db=databases.find(d=>d.name===requested);
  }
  if(!db || !dbId(db))throw Error('D1 foi encontrado, mas não foi possível identificar seu ID.');
  const uuid=dbId(db);
  if(!/^[0-9a-f-]{32,36}$/i.test(uuid))throw Error('ID do banco D1 inválido.');
  console.log('Banco escolhido: '+requested+'; tabela isolada: '+table);
  const original=readFileSync(CONFIG,'utf8');
  const config=original.replace(/(database_name\\s*=\\s*")[^"]+(")/, '$1'+requested+'$2')
    .replace('SUBSTITUA_PELO_ID_REAL_DO_BANCO_D1',uuid);
  writeFileSync(CONFIG,config);
  const wranglerConfig='chadecasanovabarbaraeluiz/worker/wrangler.toml';
  const prefix=['--config',wranglerConfig];

  wrangler(['d1','execute',requested,'--remote','--file=chadecasanovabarbaraeluiz/worker/schema.sql',...prefix]);
  const catalog=readFileSync(resolve(BASE,'presentes-padrao.js'),'utf8');
  const match=catalog.match(/window\.LIBRI_GIFTS_PRESET\s*=\s*(\[[\s\S]*\]);/);
  if(!match)throw Error('Arquivo presentes-padrao.js não contém um catálogo válido.');
  const gifts=JSON.parse(match[1]);
  if(gifts.length!==50)throw Error('Esperados exatamente 50 presentes no catálogo.');
  const inserts=gifts.map(g=>{
    const nome=escapeSql(g.nome);
    const nota=escapeSql(g.observacao||'');
    return "INSERT INTO "+table+" (nome, observacao) SELECT '"+nome+"', '"+nota+"' WHERE NOT EXISTS (SELECT 1 FROM "+table+" WHERE nome='"+nome+"');";
  }).join('\n');
  const seedFile=resolve(BASE,'worker/.seed-temporario.sql');
  writeFileSync(seedFile,inserts+'\n');
  wrangler(['d1','execute',requested,'--remote','--file=chadecasanovabarbaraeluiz/worker/.seed-temporario.sql',...prefix]);

  console.log('Publicando Worker (API + D1)...');
  const deployOutput=wrangler(['deploy',...prefix]);
  const workerUrl=(deployOutput.match(/https:\/\/[-a-zA-Z0-9.]+\\.workers\\.dev/)||[])[0];
  const secret=spawnSync('wrangler',['secret','put','ADMIN_TOKEN',...prefix],{
    cwd:ROOT,encoding:'utf8',input:process.env.LIBRI_PRESENTES_ADMIN_TOKEN,maxBuffer:1024*1024
  });
  if(secret.status!==0)throw Error('Falha ao configurar ADMIN_TOKEN no Worker. Verifique permissões do token Cloudflare.');
  const subdomain=workerUrl?null:await getWorkersSubdomain();
  const api=workerUrl||('https://'+WORKER_NAME+'.'+subdomain+'.workers.dev');
  const count=await waitForUrl(api);
  const publicConfig="// API de presentes de Bárbara e Luiz, provisionada por workflow manual.\n"
    +"window.LIBRI_GIFTS_API = "+JSON.stringify(api)+";\n";
  const configPath=resolve(BASE,'config.js');
  writeFileSync(configPath,publicConfig);
  command('git',['add','chadecasanovabarbaraeluiz/config.js']);
  const changed=command('git',['diff','--cached','--name-only']);
  if(changed){
    command('git',['-c','user.name=github-actions[bot]','-c','user.email=41898282+github-actions[bot]@users.noreply.github.com','commit','-m','Conectar lista de presentes de Barbara e Luiz ao D1']);
    command('git',['push','origin','HEAD:main']);
  }
  note('### Lista de presentes conectada');
  note('- Banco D1: `'+requested+'` (tabela isolada `'+table+'`)');
  note('- Presente(s) disponíveis na API: **'+count+'**');
  note('- Worker de presentes: '+api);
  note('- `config.js` atualizado na branch `main`.');
  note('- **Próximo passo:** rodar manualmente o workflow **Publicar Libri Convites** para colocar o HTML e a conexão no domínio.');
  console.log('Provisionamento concluído; próximo passo: Run workflow > Publicar Libri Convites.');
}
main().catch(error=>{console.error('Falha de configuração:',error.message);process.exitCode=1});
