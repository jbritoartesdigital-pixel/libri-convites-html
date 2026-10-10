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

test('limites configurados mudam a classificação sem alterar o total de bytes',()=>{
 const invite={visits:5,bytes:400000000,mbPerVisit:30};
 assert.equal(tools.inviteWeight(invite,{alertMb:15,criticalMb:25}).key,'critical');
 assert.equal(tools.inviteWeight(invite,{alertMb:35,criticalMb:50}).key,'moderate');
 assert.equal(tools.normalizedSettings({alertMb:0,criticalMb:0}).alertMb,20);
 assert.equal(tools.inviteWeight(invite,{lightMaxMb:45,alertMb:35,criticalMb:50}).key,'moderate');
});
test('picos reais de bytes aparecem com aviso do domínio medido',()=>{
 const spikes=[{title:'Convite maior',path:'/maior/',multiple:2.5,bytes:90000000}];
 const results=tools.mergeAlerts(fake,{bandwidthSpikes:spikes},{alertMb:25,criticalMb:35});
 assert.ok(results.some(x=>x.kind==='spike'&&x.description.includes('domínio principal')));
 assert.ok(results.some(x=>x.kind==='weight'));
 assert.equal(results.some(x=>x.description.includes('R$')),false);
});
test('lista mídias por bytes transferidos, não por tamanho armazenado',()=>{
 const items=[{title:'Um',path:'/maior/',media:[
  {path:'/maior/video.mp4',bytes:4000,requests:3},
  {path:'/maior/capa.webp',bytes:2000,requests:2},
  {path:'https://other.invalid/secret.mp4',bytes:9999999,requests:20}
 ]}];
 const files=tools.topMedia(items);
 assert.equal(files.length,2);
 assert.equal(files[0].name,'video.mp4');
 assert.equal(files[0].bytes,4000);
 assert.equal(tools.topMedia(items,'/menor/').length,0);
});
test('festas passadas só são sinalizadas com datas conhecidas e visitas',()=>{
 const dates={maior:'2026-10-01',menor:'2026-10-22'};
 const days=[{path:'/maior/',days:[{date:'2026-09-30',visits:40},{date:'2026-10-02',visits:3}]}];
 let expired=tools.expiredInvites(fake,{eventDates:dates,alertMb:20,criticalMb:35},'2026-10-10',days);
 assert.equal(expired.length,1);
 assert.equal(expired[0].slug,'maior');
 assert.equal(expired[0].postEventVisits,3);
 assert.equal(tools.expiredInvites(fake,{eventDates:{},alertMb:20,criticalMb:35},'2026-10-10',days).length,0);
 assert.equal(tools.expiredInvites(fake,{eventDates:dates,alertMb:20,criticalMb:35},'2026-10-10',[]).length,0);
});

test('faixas personalizadas e baixa amostragem não geram alerta indevido',()=>{
 const sample={path:'/maior/',visits:1,mbPerVisit:400};
 assert.equal(tools.inviteWeight(sample,{lightMaxMb:4,alertMb:12,criticalMb:23}).key,'sample');
 assert.equal(tools.inviteWeight({visits:12,mbPerVisit:6},{lightMaxMb:4,alertMb:12,criticalMb:23}).label,'Moderado');
 const found=tools.mergeAlerts([sample],{}, {lightMaxMb:4,alertMb:12,criticalMb:23});
 assert.equal(found.some(row=>row.kind==='weight'),false);
 const csv=tools.csvText([sample],'7d',{lightMaxMb:4,alertMb:12,criticalMb:23});
 assert.ok(csv.includes('Amostra pequena'));
});
test('picos de visita mostram período de referência e não confundem cobrança',()=>{
 const alerts=tools.mergeAlerts([], {spikes:[{path:'/maior/',title:'Convite maior',visits:30,multiple:3,previousDays:3}]}, {});
 assert.equal(alerts[0].kind,'visit-spike');
 assert.match(alerts[0].description,/3 dias completos anteriores/);
 assert.doesNotMatch(alerts[0].description,/R\$/);
});

test('pico de uma hora usa o intervalo completo em São Paulo, nunca cobrança',()=>{
 const spike={path:'/maior/',title:'Convite maior',visits:45,multiple:15,
  previousHours:6,hourStart:'2026-10-10T11:00:00.000Z',hourEnd:'2026-10-10T12:00:00.000Z'};
 const alerts=tools.mergeAlerts(fake,{hourlySpikes:[spike]}, {alertMb:20,criticalMb:35});
 const item=alerts.find(row=>row.kind==='hour-spike');
 assert.equal(item.path,'/maior/');
 assert.match(item.description,/45 visitas/);
 assert.match(item.description,/08:00/);
 assert.match(item.description,/09:00/);
 assert.match(item.description,/6 horas anteriores/);
 assert.doesNotMatch(item.description,/R\$/);
 assert.equal(tools.mergeAlerts(fake,{hourlySpikes:[{...spike,path:'/nao-cadastrado/'}]},{}).some(x=>x.kind==='hour-spike'),false);
});
