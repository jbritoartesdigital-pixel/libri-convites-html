(()=>{"use strict";
const cfg=window.LIBRI_CENTRAL_CONFIG,ids=["modelos","encomendar","adicionais"];
const q=id=>document.getElementById(id),dlg=q("modal"),v=q("video"),videoArea=q("videoArea"),orderArea=q("orderArea"),actions=q("actions"),fallback=q("playAgain"),err=q("videoError"),selector=q("product"),go=q("goOrder");
let current="modelos",lastButton=null;
const valid=new Set(["cinematografico-video","cinematografico-interativo","interativo","interativo-gif","interativo-animado","livro","infinito"]);
function stop(){v.pause();v.removeAttribute("src");v.load();fallback.hidden=true;err.hidden=true}
function afterVideo(){actions.hidden=false;q("next").textContent=current==="adicionais"?"Ver modelos e valores →":"Próximo vídeo →"}
function play(which){
 if(!ids.includes(which))return;current=which;videoArea.hidden=false;orderArea.hidden=true;actions.hidden=true;fallback.hidden=true;err.hidden=true;selector.value="";go.disabled=true;
 v.pause();v.src=cfg.media[which];v.load();v.muted=false;
 const attempt=v.play();if(attempt?.catch)attempt.catch(()=>{if(dlg.open && !videoArea.hidden && err.hidden)fallback.hidden=false});
}
document.querySelectorAll("[data-video]").forEach(btn=>btn.addEventListener("click",()=>{
 lastButton=btn;if(!dlg.open)dlg.showModal();play(btn.dataset.video)
}));
q("close").addEventListener("click",()=>dlg.close());
dlg.addEventListener("click",e=>{if(e.target===dlg)dlg.close()});
dlg.addEventListener("close",()=>{stop();actions.hidden=true;lastButton?.focus({preventScroll:true})});
v.addEventListener("ended",afterVideo);
v.addEventListener("error",()=>{if(!v.getAttribute("src")||!dlg.open)return;err.hidden=false;fallback.hidden=true});
v.addEventListener("playing",()=>{fallback.hidden=true;err.hidden=true});
fallback.addEventListener("click",()=>v.play().then(()=>fallback.hidden=true).catch(()=>fallback.hidden=false));
q("next").addEventListener("click",()=>play(ids[(ids.indexOf(current)+1)%ids.length]));
q("order").addEventListener("click",()=>{v.pause();videoArea.hidden=true;orderArea.hidden=false;q("extras").hidden=current!=="adicionais";selector.focus()});
q("back").addEventListener("click",()=>{orderArea.hidden=true;videoArea.hidden=false;afterVideo()});
selector.addEventListener("change",()=>go.disabled=!valid.has(selector.value));
go.addEventListener("click",()=>{if(valid.has(selector.value))window.location.assign(cfg.pedidosBase+"/pedido/"+selector.value)});
})();