(() => {
'use strict';
const $ = id => document.getElementById(id);
const defaults = {
 noivos:'Clara & Henrique',data:'2027-05-22T16:30:00-03:00',dataPorExtenso:'22 de maio de 2027',horario:'16h30',
 local:{nome:'Villa Giardini Ecoparque',cidade:'Brasília, DF',demonstrativo:true,fotoArquivo:'',maps:'https://www.google.com/maps/search/?api=1&query=Villa+Giardini+Ecoparque+Brasilia'},
 pastaCliente:'demo-clara-e-henrique',hostMidia:'https://midia.libriconvites.com.br',musicaArquivo:'musica.mp3',versaoMidia:'1',inicioMusica:.2,volumeMusica:.5,programacao:[
 {hora:'16h00',titulo:'Recepção dos convidados',texto:'Chegada e boas-vindas',ilustracao:'arrival.webp'},
 {hora:'16h30',titulo:'Cerimônia',texto:'A celebração do nosso amor',ilustracao:'ceremony.webp'},
 {hora:'17h30',titulo:'Fotos e coquetel',texto:'Encontros para recordar',ilustracao:'cocktail.webp'},
 {hora:'19h00',titulo:'Jantar',texto:'Compartilhando a mesa',ilustracao:'dinner.webp'},
 {hora:'20h30',titulo:'Primeira dança',texto:'O início de uma nova história',ilustracao:'dance.webp'},
 {hora:'22h00',titulo:'Celebração',texto:'Uma noite para brindar',ilustracao:'celebration.webp'}]
};
let config=defaults;
let toastTimer=null;
function toast(msg){const el=$('toast');el.textContent=msg;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),3200)}
function escapeHTML(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
async function loadConfig(){try{const resp=await fetch('config.json',{cache:'no-store'});if(resp.ok){const r=await resp.json();config={...defaults,...r,local:{...defaults.local,...r.local},programacao:Array.isArray(r.programacao)?r.programacao:defaults.programacao}}}catch(_){} }
function setText(){
 document.querySelectorAll('[data-noivos]').forEach(el=>{if(el.tagName==='H1'){const parts=config.noivos.split(/\s*&\s*/);el.innerHTML=parts.length===2?`${escapeHTML(parts[0])} <span class="ampersand">&amp;</span> ${escapeHTML(parts[1])}`:escapeHTML(config.noivos)}else el.textContent=config.noivos});
 document.querySelectorAll('[data-data-extenso]').forEach(el=>el.textContent=config.dataPorExtenso);
 const [year,month,day]=(config.data||'2027-05-22').substring(0,10).split('-').map(Number);
 const months=['JANEIRO','FEVEREIRO','MARÇO','ABRIL','MAIO','JUNHO','JULHO','AGOSTO','SETEMBRO','OUTUBRO','NOVEMBRO','DEZEMBRO'];
 $('dateDay').textContent=String(day||22).padStart(2,'0');$('dateMonth').textContent=months[(month||5)-1];$('dateYear').textContent=String(year||2027);
 $('venueName').textContent=config.local.nome;$('venueCity').textContent=config.local.cidade;
 $('demoNote').hidden=!config.local.demonstrativo;
 const l=$('mapsLink');if(config.local.maps){l.href=config.local.maps;}else{l.hidden=true;}
 if(config.local.fotoArquivo){const img=document.querySelector('.venue-illustration img');img.src=config.local.fotoArquivo;img.alt='Fotografia do espaço do casamento';$('demoNote').hidden=!config.local.demonstrativo}
}
function buildTimeline(){const host=$('timelineEvents');host.innerHTML=(config.programacao||[]).map((e,i)=>`<article class="timeline-event" data-step="${i}"><div class="timeline-info"><strong>${escapeHTML(e.hora||'')}</strong><h3>${escapeHTML(e.titulo||'')}</h3><p>${escapeHTML(e.texto||'')}</p></div><div class="timeline-image"><img src="assets/${encodeURIComponent(e.ilustracao||'arrival.webp')}" loading="lazy" alt="Ilustração de ${escapeHTML(e.titulo||'casamento')}" /></div><span class="timeline-dot" aria-hidden="true"></span></article>`).join('');}
function setupReveals(){const els=[...document.querySelectorAll('.reveal, .timeline-event')];if(!('IntersectionObserver' in window)){els.forEach(x=>x.classList.add('in-view'));return}const ob=new IntersectionObserver(entries=>{entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in-view');ob.unobserve(e.target)}})},{rootMargin:'0px 0px -9% 0px',threshold:.05});els.forEach(x=>ob.observe(x))}
function setupTimeline(){
 const timeline=$('timeline'),progress=$('timelineProgress');let scheduled=false;
 function update(){scheduled=false;const r=timeline.getBoundingClientRect();const focus=innerHeight*.53;const fraction=Math.max(0,Math.min(1,(focus-r.top)/Math.max(r.height,1)));progress.style.height=(fraction*100).toFixed(2)+'%';document.querySelectorAll('.timeline-event').forEach(el=>{const m=el.getBoundingClientRect();el.classList.toggle('active',m.top+m.height*.50 <= focus)});}
 function scroll(){if(!scheduled){scheduled=true;requestAnimationFrame(update)}}
 window.addEventListener('scroll',scroll,{passive:true});window.addEventListener('resize',scroll,{passive:true});update();return update;
}
function setupScratch(){
 const cover=new Image();cover.src='assets/scratch-gold.webp';
 const cards=[...document.querySelectorAll('.scratch-plate')];
 const revealed=new Set();
 function setupCard(card,i){const canvas=card.querySelector('canvas');const ctx=canvas.getContext('2d',{willReadFrequently:true});let erased=false,last=null,strokeLength=0;
 function paint(){if(card.classList.contains('revealed'))return;const rect=card.getBoundingClientRect(),dpr=Math.min(2,window.devicePixelRatio||1);if(!rect.width||!rect.height)return;canvas.width=Math.round(rect.width*dpr);canvas.height=Math.round(rect.height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);ctx.globalCompositeOperation='source-over';ctx.fillStyle='#d6bb83';ctx.fillRect(0,0,rect.width,rect.height);if(cover.complete&&cover.naturalWidth){ctx.drawImage(cover,0,0,rect.width,rect.height)}else{const gradient=ctx.createLinearGradient(0,0,rect.width,rect.height);gradient.addColorStop(0,'#efdfb1');gradient.addColorStop(.5,'#ba9864');gradient.addColorStop(1,'#e8d3a5');ctx.fillStyle=gradient;ctx.fillRect(0,0,rect.width,rect.height)}ctx.fillStyle='#927249';ctx.font=`italic ${Math.round(Math.min(rect.width*.18,20))}px Georgia`;ctx.textAlign='center';ctx.fillText('✦ Revele ✦',rect.width/2,rect.height/2+3)}
 function erase(x,y){const radius=Math.max(15,canvas.getBoundingClientRect().width*.16);ctx.globalCompositeOperation='destination-out';ctx.lineWidth=radius*2;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();if(last){ctx.moveTo(last.x,last.y);ctx.lineTo(x,y);strokeLength+=Math.hypot(x-last.x,y-last.y)}else{ctx.arc(x,y,radius,0,Math.PI*2);strokeLength+=radius*2}ctx.stroke();ctx.globalCompositeOperation='source-over';last={x,y};const b=canvas.getBoundingClientRect();if(strokeLength>b.width*2.0){reveal()}}
 function reveal(){if(card.classList.contains('revealed'))return;card.classList.add('revealed');revealed.add(i);if(revealed.size===3){$('scratchHint').hidden=true;$('scratchGrid').classList.add('all-revealed');}}
 function xy(e){const r=canvas.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top}}
 canvas.addEventListener('pointerdown',e=>{if(card.classList.contains('revealed'))return;e.preventDefault();canvas.setPointerCapture(e.pointerId);erased=true;last=null;const p=xy(e);erase(p.x,p.y)})
 canvas.addEventListener('pointermove',e=>{if(!erased)return;e.preventDefault();const p=xy(e);erase(p.x,p.y)})
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(ev,()=>{erased=false;last=null});
 paint();return {paint,reveal};
 }
 let instantiated=false;let handles=[];function init(){if(instantiated)return;instantiated=true;handles=cards.map(setupCard)}
 cover.onload=()=>{if(!instantiated)init();};cover.onerror=init;setTimeout(init,200);
 window.addEventListener('resize',()=>{if(instantiated)handles.forEach(x=>x.paint())},{passive:true});
}
function setupCountdown(){const target=new Date(config.data).getTime();const parts=['days','hours','minutes','seconds'];function update(){const delta=Math.max(0,target-Date.now());if(delta<=0){$('countdown').hidden=true;$('countFinished').hidden=false;return}
 let seconds=Math.floor(delta/1000);const n=[Math.floor(seconds/86400),Math.floor(seconds%86400/3600),Math.floor(seconds%3600/60),seconds%60];parts.forEach((p,i)=>{$(p).textContent=String(n[i]).padStart(2,'0')});}update();setInterval(update,1000)}
function setupVideo(){const v=$('coupleVideo');v.muted=true;v.volume=0;if(!('IntersectionObserver' in window)){v.play().catch(()=>{});return}
 const ob=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting&&$('intro').classList.contains('done')){v.play().catch(()=>{})}else{v.pause()}}),{threshold:.12});ob.observe(v);
}
function setupMusic(){
 const audio=$('musicAudio'),button=$('musicToggle');
 // Use exactly the same R2 schema as other Libri invitations.
 const host=(config.hostMidia||'').trim().replace(/\/+$/,'');
 const folder=(config.pastaCliente||'').trim().replace(/^\/+|\/+$/g,'');
 const filename=(config.musicaArquivo||'').trim().replace(/^\/+/,'');
 const version=String(config.versaoMidia??'1');
 const src=(host && folder && filename) ? `${host}/${folder}/${filename}?v=${encodeURIComponent(version)}` : '';
 audio.volume=Math.min(1,Math.max(0,Number(config.volumeMusica??.5)));
 const offset=Math.max(0,Number(config.inicioMusica??.2));
 if(src && audio.getAttribute('src')!==src){audio.src=src;audio.preload='metadata';}
 let initialSeekDone=false;
 function applyInitialOffset(){
  if(initialSeekDone || !src || !Number.isFinite(audio.duration))return;
  try{audio.currentTime=Math.min(offset,Math.max(0,audio.duration-0.05));initialSeekDone=true;}catch(_){ }
 }
 if(src)audio.addEventListener('loadedmetadata',applyInitialOffset,{once:true});
 function updateButton(){const playing=!audio.paused;button.classList.toggle('playing',playing);button.setAttribute('aria-pressed',String(playing));}
 function pauseOnExit(){if(!audio.paused)audio.pause();updateButton();}
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')pauseOnExit();});
 window.addEventListener('pagehide',pauseOnExit);
 window.addEventListener('blur',pauseOnExit);
 document.addEventListener('click',event=>{const link=event.target.closest('a[href]');if(!link)return;try{const dest=new URL(link.href,location.href);if(dest.origin!==location.origin || link.target==='_blank')pauseOnExit();}catch(_){}});

 audio.addEventListener('play',updateButton);
 audio.addEventListener('pause',updateButton);
 function startFromGesture(){
  if(!src)return;
  applyInitialOffset();
  // Called directly inside a user click. No timeout or await before play(),
  // to respect mobile-browser gesture requirements.
  const attempt=audio.play();
  if(attempt && typeof attempt.catch==='function')attempt.catch(()=>{updateButton();toast('Toque no botão musical para ativar a trilha.');});
 }
 button.addEventListener('click',()=>{
  if(!src){toast('A trilha ainda não foi vinculada ao convite.');return;}
  if(!audio.paused){audio.pause();updateButton();return;}
  startFromGesture();
 });
 return {startFromGesture};
}
function setupScrollGuide(){
 const guide=$('scrollGuide');let dismissed=false;
 function dismiss(){if(dismissed)return;dismissed=true;guide.classList.remove('visible');guide.setAttribute('aria-hidden','true');}
 window.addEventListener('scroll',()=>{if(window.scrollY>38)dismiss()},{passive:true});
 return {show(){if(dismissed || window.scrollY>38)return;guide.classList.add('visible');guide.setAttribute('aria-hidden','false');}};
}
function setupIntro(music,guide){const intro=$('intro');let opened=false;function open(){if(opened||intro.classList.contains('opening')||intro.classList.contains('done'))return;opened=true;try{music.startFromGesture();}catch(_){}try{window.scrollTo(0,0)}catch(_){}intro.classList.add('opening');setTimeout(()=>{intro.classList.add('done');document.body.classList.remove('intro-lock');$('musicControl').classList.add('visible');guide.show();const video=$('coupleVideo');if(video){const p=video.play();if(p&&p.catch)p.catch(()=>{});}},1500)}
 window.__libriOpenInvitation=open;}
async function main(){
 // A abertura não depende mais da resposta da rede/configuração.
 const guide=setupScrollGuide();
 let music=null;
 const earlyMusic={
  startFromGesture(){
   if(music){music.startFromGesture();return;}
   try {
    const audio=$('musicAudio');
    const host=defaults.hostMidia.endsWith('/')?defaults.hostMidia.slice(0,-1):defaults.hostMidia;
    const url=host+'/'+defaults.pastaCliente+'/'+defaults.musicaArquivo+'?v='+encodeURIComponent(defaults.versaoMidia);
    if(audio.getAttribute('src')!==url)audio.src=url;
    audio.volume=defaults.volumeMusica;
    const play=audio.play();
    if(play && typeof play.catch==='function')play.catch(()=>{});
   }catch(_){}
  }
 };
 setupIntro(earlyMusic,guide);
 try {
  await loadConfig();
  setText();buildTimeline();setupReveals();setupTimeline();setupScratch();setupCountdown();setupVideo();
  music=setupMusic();
 }catch(e){console.error('Falha ao inicializar complementos. Abertura independente preservada.',e)}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',main,{once:true});else main();
})();
