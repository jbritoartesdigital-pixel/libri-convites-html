export function initExperience(cfg){
const root=document.documentElement;
for(const key of ['escuro','principal','claro','acento','superficie','texto']){
 const value=cfg.tema?.[key];
 if(typeof value==='string'&&CSS.supports('color',value))root.style.setProperty('--'+key,value);
}
const cta=document.getElementById('capaViva');
const lights=document.createElement('div');lights.className='libri-door-lights';lights.setAttribute('aria-hidden','true');
for(const [x,y,d] of [[26,48,0],[74,48,-1.5],[46,60,-.7],[54,60,-2.5],[34,72,-3.4],[66,72,-1]]){const i=document.createElement('i');i.style.setProperty('--x',x+'%');i.style.setProperty('--y',y+'%');i.style.setProperty('--d',d+'s');i.style.setProperty('--period',(5.8+(x%7)*.37)+'s');i.style.setProperty('--size',(0.75+(y%5)*.12));lights.append(i)}cta.after(lights);
const card=document.getElementById('finalTela');
card.addEventListener('click',event=>{const b=event.target.closest('.hotspot');if(!b)return;b.classList.remove('libri-touched');void b.offsetWidth;b.classList.add('libri-touched');},{capture:true});
card.addEventListener('animationend',event=>{if(event.animationName==='libri-touch-glint')event.target.classList.remove('libri-touched');});
document.addEventListener('libri:card',()=>card.classList.add('libri-card-vivo'),{once:true});
}
