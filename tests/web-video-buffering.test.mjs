import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';

test('spinner de video: so aparece em buffering real e some na retomada', () => {
  const listeners = new Map(), pending = new Map();
  let seq = 0;
  const target = () => ({ addEventListener(evt, fn) {
    listeners.set(evt, [...(listeners.get(evt)||[]), fn]);
  }});
  const classes = initial => {
    const s = new Set(initial);
    return { add:x=>s.add(x), remove:x=>s.delete(x), contains:x=>s.has(x) };
  };
  const video = Object.assign(target(), { paused:false, ended:false, error:null, seeking:false, readyState:2 });
  const quadro = { appendChild(el) { this.spinner = el; } };
  const tela = { classList: classes(['ativo']), querySelector: () => quadro };
  const document = Object.assign(target(), {
    hidden:false,
    head:{ appendChild(el) { assert.match(el.textContent,/pointer-events:none/); } },
    createElement: () => ({classList:classes([]),setAttribute(){},textContent:''}),
    getElementById: id => ({video,videoTela:tela,pular})[id]
  });
  const pular = target();
  const ctx = {
    document, MutationObserver: class { observe(){} },
    setTimeout(fn, delay) { assert.equal(delay,280); pending.set(++seq,fn); return seq; },
    clearTimeout(id) { pending.delete(id); }
  };
  runInNewContext(readFileSync('assets/libri-video-buffering-v1.js','utf8'),ctx);
  const fire=e=>(listeners.get(e)||[]).forEach(fn=>fn());
  const tick=()=>{const arr=[...pending.values()];pending.clear();arr.forEach(fn=>fn());};
  assert.ok(quadro.spinner,'overlay criado');
  fire('waiting');assert.equal(quadro.spinner.classList.contains('visivel'),false);
  tick();assert.equal(quadro.spinner.classList.contains('visivel'),true);
  fire('playing');assert.equal(quadro.spinner.classList.contains('visivel'),false);
  fire('stalled');fire('canplay');tick();assert.equal(quadro.spinner.classList.contains('visivel'),false);
  video.readyState=4;fire('waiting');tick();assert.equal(quadro.spinner.classList.contains('visivel'),false);
  video.readyState=2;fire('waiting');tick();assert.equal(quadro.spinner.classList.contains('visivel'),true);
  fire('click');assert.equal(quadro.spinner.classList.contains('visivel'),false);
  fire('waiting');tick();assert.equal(quadro.spinner.classList.contains('visivel'),false);
});

test('motores Libri compatíveis incluem a bolinha no HTML', () => {
  let total=0;
  for(const pasta of readdirSync('.')) {
    try {if(!statSync(pasta).isDirectory())continue;}catch{continue;}
    let html;
    try {html=readFileSync(join(pasta,'index.html'),'utf8');}catch{continue;}
    if(!html.includes('function iniciarMusicaSilenciosa()') &&
       !html.includes('function iniciarAudioSilencioso()') &&
       !(html.includes('function iniciarSincronizacao()')&&html.includes('VOLUME_TECNICO'))) continue;
    total++;
    assert.match(html,/src="\/assets\/libri-video-buffering-v1\.js\?v=20261030"/,pasta);
  }
  assert.ok(total>=25,'escopo de motores inesperado');
});
