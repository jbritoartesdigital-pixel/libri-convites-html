import { initInteractions } from './interacoes.js?v=20261231-15';
import { initExperience } from './experiencia.js?v=20261231-15';
const $=id=>document.getElementById(id);
const v=$('video'),m=$('musica'),open=$('abrirConvite'),skip=$('pular');
let cfg,state='loading',first=false,skipped=false,drift=false,fade=false,hidden=false,blocked=false;
let generation=0,framePending=false,bufferTimer=0,resumeV=false,resumeM=false,volumeSupported=true;
let raf=0;
let fadeStart=0,fadeDuration=500,fadeLead=650,target=1;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function screen(id){for(const el of document.querySelectorAll('.tela')){const on=el.id===id;el.classList.toggle('ativo',on);el.inert=!on;}}
function spinner(on){$('capaSpinner').hidden=!on||first;$('videoSpinner').hidden=!on||!first;}
function clearBuffer(){clearTimeout(bufferTimer);bufferTimer=0;if(first||state!=='playing')spinner(false);}
function stopTick(){cancelAnimationFrame(raf);raf=0;}
function scheduleTick(){if(!raf&&state==='playing'&&!hidden)raf=requestAnimationFrame(tick);}
function error(){stopTick();generation++;framePending=false;clearBuffer();if(state==='card')return;state='ready';spinner(false);v.pause();m.pause();v.muted=false;v.volume=1;m.muted=true;first=false;fade=false;$('capaViva').hidden=false;screen('capaTela');open.disabled=false;$('capaViva').hidden=false;$('capaViva').textContent='Toque para tentar novamente';skip.hidden=true;}
function reveal(){if(state!=='playing'||first)return;first=true;screen('videoTela');spinner(false);}
function frame(){if(first||framePending||state!=='playing'||v.paused||v.readyState<2)return;framePending=true;const g=generation;const painted=()=>requestAnimationFrame(()=>requestAnimationFrame(()=>{if(g!==generation)return;framePending=false;if(!v.paused&&v.readyState>=2&&!hidden)reveal();}));if(typeof v.requestVideoFrameCallback==='function')v.requestVideoFrameCallback(painted);else painted();}
function finish(){if(state!=='playing')return;state='card';stopTick();generation++;framePending=false;skip.hidden=true;clearBuffer();v.muted=true;v.pause();if(!m.error){m.volume=target;m.muted=false;if(m.paused&&!hidden)m.play().then(()=>{blocked=false;}).catch(e=>{blocked=true;console.warn('MP3 indisponível',e);});}screen('finalTela');document.dispatchEvent(new Event('libri:card'));}
function start(){if(state!=='ready')return;state='playing';generation++;framePending=false;first=false;skipped=false;drift=false;fade=false;blocked=false;open.disabled=true;$('capaViva').hidden=true;spinner(true);if(v.error)v.load();if(m.error)m.load();v.muted=false;v.volume=1;m.muted=true;m.volume=0;volumeSupported=m.volume===0;try{v.currentTime=0;m.currentTime=Number(cfg.inicioMusica)||0;}catch{}const vp=v.play();const mp=m.play();Promise.resolve(vp).then(()=>{if(hidden)v.pause();}).catch(()=>{if(!hidden)error();});Promise.resolve(mp).then(()=>{if(hidden)m.pause();}).catch(()=>{if(!hidden){blocked=true;m.muted=true;}});frame();scheduleTick();}
function tick(){raf=0;if(state==='playing'&&!hidden){const t=v.currentTime;skip.hidden=!first||skipped||t>=Number(cfg.tempoPular??7000)/1000;if(t>=Number(cfg.tempoPular??7000)/1000)skipped=true;
if(!drift&&!blocked&&!v.paused&&t>1&&v.duration-t>5&&Number.isFinite(m.duration)&&m.duration>0){const expected=((t+(Number(cfg.inicioMusica)||0))%m.duration+m.duration)%m.duration;drift=true;if(Math.abs(m.currentTime-expected)>.35)try{m.currentTime=expected;}catch{}}
if(volumeSupported&&!blocked&&!m.paused&&!m.error&&m.readyState>=2&&Number.isFinite(v.duration)&&!v.paused&&!v.seeking&&v.readyState>=3){const left=(v.duration-t)*1000;if(left<=fadeLead&&!fade){fade=true;fadeStart=t;}if(fade){const p=clamp((t-fadeStart)*1000/fadeDuration,0,1),s=p*p*(3-2*p);m.volume=target*s;if(Math.abs(m.volume-target*s)<.05){v.volume=1-s;m.muted=false;}else{v.volume=1;m.muted=true;}}}}scheduleTick();}
v.addEventListener('playing',()=>{clearBuffer();frame();if(state==='playing'&&!hidden&&!blocked&&m.paused){m.play().catch(()=>{blocked=true;});}});
function buffering(){if(state!=='playing'||hidden)return;clearTimeout(bufferTimer);bufferTimer=setTimeout(()=>{if(state==='playing'&&!hidden&&v.readyState<3)spinner(true);},280);m.pause();}
v.addEventListener('waiting',buffering);v.addEventListener('stalled',()=>{if(v.readyState<3)buffering();});for(const event of ['canplay','seeked','pause'])v.addEventListener(event,clearBuffer);v.addEventListener('loadeddata',frame);
v.addEventListener('ended',finish);
v.addEventListener('error',error);
skip.addEventListener('click',()=>{if(state==='playing'&&first&&!skipped&&v.currentTime<Number(cfg.tempoPular??7000)/1000){skipped=true;finish();}});
open.addEventListener('click',start);
// Suspensão idempotente: não perder intenção de retomada em eventos duplicados.
let pageAway=false;
function suspend(){if(!hidden){hidden=true;resumeV=state==='playing'&&!v.ended;resumeM=(state==='playing'||state==='card')&&!m.error&&!blocked;generation++;framePending=false;}stopTick();clearBuffer();v.pause();m.pause();}
function resume(){if(document.hidden||pageAway||!document.hasFocus())return;if(!hidden)return;hidden=false;const rv=resumeV,rm=resumeM;resumeV=resumeM=false;if(state==='playing'&&rv)v.play().then(()=>{if(hidden)v.pause();else frame();}).catch(e=>{if(!hidden)error();});if((state==='playing'||state==='card')&&rm)m.play().then(()=>{if(hidden)m.pause();}).catch(()=>{if(!hidden)blocked=true;});scheduleTick();}
document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend();else resume();});
window.addEventListener('pagehide',()=>{pageAway=true;suspend();});
window.addEventListener('pageshow',()=>{pageAway=false;resume();});
window.addEventListener('blur',suspend);
window.addEventListener('focus',resume);
document.addEventListener('freeze',suspend);
document.addEventListener('resume',resume);
for(const media of [v,m])for(const event of ['play','playing'])media.addEventListener(event,()=>{if(hidden||document.hidden||pageAway)media.pause();});
async function init(){const response=await fetch('./config.json',{cache:'no-cache'});if(!response.ok)throw Error('Config indisponível');cfg=await response.json();const art=p=>/\.[a-z0-9]+$/i.test(p)?p:p+'.webp';const media=p=>cfg.hostMidia.replace(/\/$/,'')+'/'+cfg.pastaCliente+'/'+p+'?v='+encodeURIComponent(cfg.versaoMidia||'1');$('capaImagem').src=art(cfg.capaArquivo);$('finalImagem').src=art(cfg.finalArquivo);v.src=media(cfg.videoArquivo);m.src=media(cfg.musicaArquivo);target=clamp(Number(cfg.volumeMusicaCard??cfg.volumeMusica??1),0,1);fadeLead=Number(cfg.antecedenciaFadeMusicaMs??650);fadeDuration=Math.max(1,Number(cfg.fadeEntradaMusicaMs??cfg.transicaoAudio??500));initInteractions(cfg);initExperience(cfg);await $('finalImagem').decode();await $('capaImagem').decode();state='ready';open.disabled=false;}
init().catch(e=>{$('capaViva').textContent='Não foi possível carregar o convite. Recarregue a página.';console.error(e);});

m.addEventListener('error',()=>{blocked=true;if(state==='playing'){v.volume=1;v.muted=false;m.muted=true;}});
