export function initExperience(cfg){
const root=document.documentElement;
for(const key of ['escuro','principal','claro','acento','superficie','texto']){
 const value=cfg.tema?.[key];
 if(typeof value==='string'&&CSS.supports('color',value))root.style.setProperty('--'+key,value);
}
const card=document.getElementById('finalTela');
document.addEventListener('libri:card',()=>card.classList.add('libri-card-vivo'),{once:true});
}
