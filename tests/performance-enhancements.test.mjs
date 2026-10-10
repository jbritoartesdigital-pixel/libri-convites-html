import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const sandbox={window:{}};
runInNewContext(readFileSync('painel-desempenho/analytics-enhancements.js','utf8'),sandbox);
const tools=sandbox.window.LibriDesempenhoTools;
tools.setPublishedInvites(['menor','maior']);
const fake=[
 {title:'Convite menor',path:'/menor/',visits:3,requests:8,bytes:1024,mbPerVisit:0.1,consumption:{key:'light'}},
 {title:'=HYPERLINK("https://x.test","TESTE")',path:'/maior/',visits:10,requests:30,bytes:1000000,mbPerVisit:40,consumption:{key:'very-heavy'}},
 {title:'Outro',path:'https://dominio-falso.com/',visits:5,requests:12,bytes:9000,mbPerVisit:21,consumption:{key:'heavy'}},
];

test('somente slugs locais e rotas permitidas abrem convites',()=>{
 assert.equal(tools.safeInvitePath('/menor/'),'/menor/');
 assert.equal(tools.safeInvitePath('/nao-cadastrado/'),'');
 for(const candidate of ['https://dominio-falso.com/','//dominio-falso.com','/api/','/admin/','/painel-desempenho/','/a/b/','/../','javascript:alert(1)']){
  assert.equal(tools.safeInvitePath(candidate),'',candidate);
 }
});

test('ordenar e filtrar sem alterar a ordem da resposta do servidor',()=>{
 const old=[...fake];
 assert.equal(tools.sortInvites(fake,'bytes')[0].path,'/maior/');
 assert.equal(tools.sortInvites(fake,'visits')[0].path,'/maior/');
 assert.equal(tools.sortInvites(fake,'title')[0].path,'/maior/');
 assert.equal(tools.sortInvites(fake,'bytes','menor').length,1);
 assert.equal(tools.sortInvites(fake,'bytes','nao existe').length,0);
 assert.deepEqual(fake,old);
 assert.equal(tools.onlyPublishedInvites(fake).length,2);
});

test('atenção prioriza peso e mostra o maior tráfego, sem inventar cobrança',()=>{
 const x=tools.classifyAlerts(fake);
 assert.equal(x[0].kind,'weight');
 assert.equal(x[0].path,'/maior/');
 assert.equal(x[x.length-1].kind,'traffic');
 assert.equal(x.find(t=>t.title==='Outro').path,'');
 assert.equal(x.some(t=>/R\$|cobrado|taxa/.test(t.description)),false);
});

test('hoje comparado à média dos seis dias anteriores, não ao total semanal',()=>{
 const c=tools.comparison({totals:{visits:10,bytes:200}}, {totals:{visits:40,bytes:800}});
 assert.equal(c.visits.today,10);
 assert.equal(c.visits.previousAverage,5);
 assert.equal(c.visits.delta,100);
 assert.equal(c.bytes.previousAverage,100);
 assert.equal(tools.comparison({totals:{visits:0}},{totals:{visits:0}}).visits.delta,null);
 assert.equal(tools.comparison(null,{}),null);
});

test('CSV com BOM, seleção de período, vírgulas decimais e proteção contra fórmulas',()=>{
 const csv=tools.csvText(fake,'30d');
 assert.equal(csv.charCodeAt(0),65279);
 assert.ok(csv.includes('MB por visita'));
 assert.ok(csv.includes('30d'));
 assert.ok(csv.includes('"\'=HYPERLINK('));
 assert.ok(csv.includes('";"'));
 assert.equal(csv.trim().split('\r\n').length,4);
});
