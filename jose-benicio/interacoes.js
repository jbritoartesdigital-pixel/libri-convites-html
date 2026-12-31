const $=id=>document.getElementById(id);
export function initInteractions(cfg){
let active=null,previous=null,nome='',step=0;
const modals=[...document.querySelectorAll('.modal')];
function close(){if(!active)return;active.hidden=true;active=null;$('finalTela').inert=false;previous?.focus();}
function show(id){if(active)close();previous=document.activeElement;active=$(id);active.hidden=false;$('finalTela').inert=true;active.querySelector('.modal-fechar')?.focus();}
for(const modal of modals){modal.querySelector('.modal-fechar')?.addEventListener('click',close);modal.addEventListener('click',e=>{if(e.target===modal)close();});}
document.addEventListener('keydown',e=>{if(!active)return;if(e.key==='Escape')close();if(e.key==='Tab'){const nodes=[...active.querySelectorAll('button,input,a[href],iframe')].filter(x=>!x.disabled&&x.getClientRects().length);if(!nodes.length)return;const first=nodes[0],last=nodes[nodes.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}});
function button(label,fn){const b=document.createElement('button');b.type='button';b.textContent=label;b.addEventListener('click',fn);return b;}
function title(s){const h=document.createElement('h2');h.textContent=s;return h;}
function route(label,url){const a=document.createElement('a');a.textContent=label;a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a;}
$('localNome').textContent=cfg.local.nome;
$('localEndereco').textContent=[cfg.local.linha1,cfg.local.linha2,cfg.local.linha3].filter(Boolean).join(' · ');
$('rotas').replaceChildren(route(cfg.botoes.mapa,cfg.linkMapa),route(cfg.botoes.waze,cfg.linkWaze),route(cfg.botoes.uber,cfg.linkUber));
$('popupImagem').src=cfg.presentesArquivo;
function send(yes,qty){const template=yes?cfg.mensagemWhatsapp:'Olá, Raquel! Aqui é {nome}. Infelizmente, não poderei comparecer à comemoração do José Benício. Desejo uma festa linda e cheia de amor! 🩵';const msg=template.replaceAll('{nome}',nome).replaceAll('{quantidade}',String(qty||''));window.open('https://wa.me/'+cfg.numeroWhatsapp.replace(/\D/g,'')+'?text='+encodeURIComponent(msg),'_blank','noopener,noreferrer');}
function render(){const body=$('waBody');body.replaceChildren();
if(step===0){const input=document.createElement('input');input.type='text';input.autocomplete='name';input.required=true;input.setAttribute('aria-label','Seu nome');input.value=nome;const form=document.createElement('form');const next=button('Continuar',()=>{});next.type='submit';form.append(input,next);form.addEventListener('submit',e=>{e.preventDefault();nome=input.value.trim();if(!nome){input.setCustomValidity('Informe seu nome');input.reportValidity();return;}step=1;render();});input.addEventListener('input',()=>input.setCustomValidity(''));body.append(title('Qual é o seu nome?'),form);}
if(step===1){body.append(title('Você vai?'),button('Sim',()=>{step=2;render();}),button('Não',()=>send(false)),button('‹ Voltar',()=>{step=0;render();}));}
if(step===2){const qty=document.createElement('input');qty.type='number';qty.min='1';qty.step='1';qty.value='1';qty.required=true;qty.inputMode='numeric';qty.setAttribute('aria-label','Quantidade de pessoas');const form=document.createElement('form');const submit=button('Confirmar pelo WhatsApp',()=>{});submit.type='submit';form.append(qty,submit);form.addEventListener('submit',e=>{e.preventDefault();if(qty.reportValidity())send(true,qty.value);});body.append(title('Quantas pessoas irão, incluindo você?'),form,button('‹ Voltar',()=>{step=1;render();}));}}
const actions={localizacao:['Local',()=>show('modalLocalizacao')],confirmacao:['Confirmar presença',()=>{nome='';step=0;render();show('modalConfirmacao');}],presentes:['Sugestões de presentes',()=>show('modalImagem')]};
for(const [key,[label,fn]] of Object.entries(actions)){const h=cfg.hotspotsFinal[key];if(!h)continue;const b=button('',fn);b.className='hotspot';b.dataset.hotspot=key;b.setAttribute('aria-label',label);for(const k of ['left','top','width','height'])b.style[k]=h[k];$('hotspots').append(b);}
}
