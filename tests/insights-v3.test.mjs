import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const sandbox={window:{}};
runInNewContext(readFileSync('painel-desempenho/insights-v3.js','utf8'),sandbox);
const tools=sandbox.window.LibriPerformanceInsights;

test('limites configuráveis não representam cobrança real',()=>{
 assert.equal(tools.thresholdLevel(7,{alertMb:10,criticalMb:25}),'Leve');
 assert.equal(tools.thresholdLevel(15,{alertMb:10,criticalMb:25}),'Pesado');
 assert.equal(tools.thresholdLevel(30,{alertMb:10,criticalMb:25}),'Muito pesado');
 assert.equal(tools.settingsValid({alertMb:20,criticalMb:30}),true);
 assert.equal(tools.settingsValid({alertMb:30,criticalMb:20}),false);
});
test('identifica mídia por caminho e bytes transferidos, sem renderizar links externos',()=>{
 const assets=tools.mediaByInvite({media:[
 {path:'/lucca-1-ano/imagens/preview.webp',bytes:104857600,requests:35},
 {path:'/lucca-1-ano/video.mp4',bytes:52428800,requests:2},
 {path:'https://outro.site/file.mp4',bytes:900000000,requests:1},
 {path:'/lucca-1-ano/../../private.jpg',bytes:9999999,requests:1}
 ]});
 assert.equal(assets.length,2);
 assert.equal(assets[0].path,'/lucca-1-ano/imagens/preview.webp');
 assert.equal(assets[1].path,'/lucca-1-ano/video.mp4');
});
test('eventos sem data não entram automaticamente em alerta de festa passada',()=>{
 const entries=[{slug:'lucca-1-ano',path:'/lucca-1-ano/',visits:22,bytes:120},
  {slug:'sem-data',visits:80,bytes:300,path:'/sem-data/'}];
 assert.equal(tools.pastEvents(entries,{'lucca-1-ano':'2026-10-08'},'2026-10-10').length,1);
 assert.equal(tools.pastEvents(entries,{'lucca-1-ano':'2026-10-10'},'2026-10-10').length,0);
 assert.equal(tools.pastEvents(entries,{},'2026-10-10').length,0);
});
test('spikes usam informações agregadas e limite mínimo de 10 visitas',()=>{
 const items=tools.spikes7d({highlights:{spikes:[
  {slug:'um',visits:25,multiple:3},
  {slug:'dois',visits:4,multiple:7}
 ]}});
 assert.equal(items.length,1);
 assert.equal(items[0].slug,'um');
});
