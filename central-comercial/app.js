(() => {
  "use strict";

  const cfg = window.LIBRI_CENTRAL_CONFIG;
  const ids = ["modelos", "encomendar", "adicionais"];
  const copy = {
    modelos: "Vídeo de apresentação anterior à atualização. Consulte os valores vigentes na tabela da loja abaixo.",
    encomendar: "Vídeo anterior à atualização da política: hoje o Pix é integral antecipado e o cartão integral. Entrada de 50% somente com autorização expressa da Libri.",
    adicionais: "Assista ao vídeo e conheça os adicionais para sua festa."
  };
  const q = id => document.getElementById(id);
  const dlg = q("modal");
  const video = q("video");
  const videoArea = q("videoArea");
  const orderArea = q("orderArea");
  const priceArea = q("priceArea");
  const pricesButton = q("prices");
  const priceScroll = q("priceScroll");
  const scrollCue = q("scrollCue");
  const scrollCueText = q("scrollCueText");
  const otherFormats = q("otherFormatsHeading");
  const discovery = q("discovery");
  const fallback = q("playAgain");
  const error = q("videoError");
  const selector = q("product");
  const submit = q("goOrder");
  const next = q("next");
  const slugs = new Set([
    "cinematografico-video", "cinematografico-interativo",
    "interativo", "interativo-gif", "interativo-animado",
    "livro", "infinito"
  ]);
  let current = ids[0];
  let trigger = null;
  let orderOrigin = "video";
  let directPrice = false;
  let catalogRequest = 0;
  const slugCodes = Object.freeze({
    "cinematografico-video":"cinematic_video",
    "cinematografico-interativo":"cinematic_interactive",
    "interativo":"interactive_essential",
    "interativo-gif":"interactive_gif",
    "interativo-animado":"interactive_animated",
    "livro":"book","infinito":"infinite"
  });
  const formatDescriptions = Object.freeze({
    cinematic_video:"História animada personalizada, entregue em vídeo para compartilhar.",
    cinematic_interactive:"História animada com tela final e botões do modelo.",
    interactive_essential:"Arte personalizada, acessível no celular, com até três botões incluídos.",
    interactive_gif:"Arte com detalhes em movimento e até três botões incluídos.",
    interactive_animated:"Uma abertura animada revela a arte e os atalhos da festa.",
    book:"Convite de casamento com páginas para folhear.",
    infinite:"Convite que revela os detalhes conforme o convidado desliza a tela."
  });
  const orderUrl=(code="",examples=false)=>{
    const url=new URL("/loja",cfg.pedidosBase);
    if(code&&Object.hasOwn(formatDescriptions,code)){url.searchParams.set("modelo",code);if(examples)url.searchParams.set("ver","exemplos");}
    return url.href;
  };
  const money=cents=>new Intl.NumberFormat("pt-BR",{style:"currency",currency:"BRL"}).format(cents/100);
  const make=(tag,value)=>{const el=document.createElement(tag);if(value!=null)el.textContent=value;return el;};
  const validPrice=v=>Number.isSafeInteger(v?.priceCents)&&v.priceCents>=0;
  function addLinks(parent,product) {
    const buy=make("a","Escolher ↗");buy.className="commercial-buy";buy.href=orderUrl(product.code);
    const example=make("a","Ver exemplos");example.href=orderUrl(product.code,true);example.className="commercial-example";
    const links=make("div");links.className="commercial-links";links.append(buy,example);parent.append(links);
  }
  function productCard(parent,product,withPrice=true){
    const card=make("article");card.className="commercial-format";
    card.append(make("h4",product.name),make("p",formatDescriptions[product.code]));
    if(withPrice){const vals=product.variants.map(v=>v.priceCents);const lo=Math.min(...vals),hi=Math.max(...vals);card.append(make("strong",lo===hi?money(lo):"De "+money(lo)+" a "+money(hi)));}
    addLinks(card,product);parent.append(card);
  }
  async function loadCommercialCatalog(){
    const id=++catalogRequest, status=q("catalogStatus"), body=q("cinematicPrices"), cinematic=q("cinematicLinks"), other=q("otherFormats");
    body.replaceChildren();cinematic.replaceChildren();other.replaceChildren();status.textContent="Consultando o catálogo da Libri…";
    try{
      const res=await fetch(new URL("/api/v2/commercial-catalog",cfg.pedidosBase),{credentials:"omit",cache:"no-store"});
      if(!res.ok)throw Error("catalog");
      const data=await res.json();if(id!==catalogRequest)return;
      if(!data.ok||!Array.isArray(data.products))throw Error("catalog");
      const products=data.products.filter(p=>Object.hasOwn(formatDescriptions,p.code)&&typeof p.name==="string"&&Array.isArray(p.variants)&&p.variants.length&&p.variants.every(validPrice));
      if(!products.length)throw Error("catalog");
      const videoProduct=products.find(p=>p.code==="cinematic_video"),interactive=products.find(p=>p.code==="cinematic_interactive");
      const scenes=[...new Set([videoProduct,interactive].flatMap(p=>(p?.variants||[]).map(v=>v.sceneCount).filter(n=>Number.isInteger(n)&&n>0)))].sort((a,b)=>a-b);
      for(const n of scenes){const tr=make("tr"),th=make("th",n);th.scope="row";tr.append(th);for(const p of [videoProduct,interactive]){const v=p?.variants.find(x=>x.sceneCount===n);tr.append(make("td",v?money(v.priceCents):"Indisponível"));}body.append(tr);}
      for(const p of [videoProduct,interactive].filter(Boolean))productCard(cinematic,p,false);
      for(const p of products.filter(p=>p.code!=="cinematic_video"&&p.code!=="cinematic_interactive"))productCard(other,p);
      status.textContent="Valores consultados na loja. Confira o total com os adicionais e a forma de pagamento.";
    }catch(e){if(id===catalogRequest)status.textContent="Não foi possível consultar os valores agora. Use Fazer pedido para consultar diretamente a loja.";}
    if(id===catalogRequest)updateScrollCue();
  }
  function showPrices(fromMain=false){
    directPrice=fromMain;
    video.pause();videoArea.hidden=true;orderArea.hidden=true;priceArea.hidden=false;
    priceScroll.scrollTop=0;q("priceBack").textContent=fromMain?"Fechar":"Voltar ao vídeo";
    loadCommercialCatalog();updateScrollCue();
  }

  function resetVideo() {
    video.pause();
    video.removeAttribute("src");
    video.load();
    fallback.hidden = true;
    error.hidden = true;
  }

  function updateText(completed = false) {
    discovery.textContent = current !== "adicionais" ? copy[current] : completed
      ? "Vídeo concluído! Que tal conhecer o próximo ou encomendar?"
      : copy[current];
    next.textContent = current === "adicionais"
      ? "Voltar ao 1º vídeo →"
      : "Próximo vídeo →";
  }

  function startVideo(id) {
    if (!ids.includes(id)) return;
    current = id;
    orderArea.hidden = true;
    priceArea.hidden = true;
    videoArea.hidden = false;
    pricesButton.hidden = id !== "modelos";
    fallback.hidden = true;
    error.hidden = true;
    selector.value = "";
    submit.disabled = true;
    updateText(false);
    video.pause();
    video.src = cfg.media[id];
    video.muted = false;
    video.load();

    // Autoplay iniciado pelo toque que abre ou troca o vídeo.
    if (id === "encomendar" || id === "modelos") { fallback.hidden = false; return; }
    const attempt = video.play();
    if (attempt && typeof attempt.catch === "function") {
      attempt.catch(() => {
        if (dlg.open && !videoArea.hidden && error.hidden) {
          fallback.hidden = false;
        }
      });
    }
  }

  document.querySelectorAll("[data-video]").forEach(button => {
    button.addEventListener("click", () => {
      trigger = button;
      if (!dlg.open) dlg.showModal();
      startVideo(button.dataset.video);
    });
  });

  q("close").addEventListener("click", () => dlg.close());
  dlg.addEventListener("click", event => {
    if (event.target === dlg) dlg.close();
  });
  dlg.addEventListener("close", () => {
    resetVideo();
    trigger?.focus({ preventScroll: true });
  });

  video.addEventListener("ended", () => updateText(true));
  video.addEventListener("playing", () => {
    fallback.hidden = true;
    error.hidden = true;
  });
  video.addEventListener("error", () => {
    if (!video.getAttribute("src") || !dlg.open) return;
    error.hidden = false;
    fallback.hidden = true;
  });

  fallback.addEventListener("click", () => {
    const attempt = video.play();
    if (attempt && typeof attempt.then === "function") {
      attempt.then(() => { fallback.hidden = true; })
        .catch(() => { fallback.hidden = false; });
    }
  });

  next.addEventListener("click", () => {
    const nextIndex = (ids.indexOf(current) + 1) % ids.length;
    startVideo(ids[nextIndex]);
  });

  function openOrder(slug = "", from = "video") {
    orderOrigin = from;
    video.pause();
    videoArea.hidden = true;
    priceArea.hidden = true;
    orderArea.hidden = false;
    q("extras").hidden = current !== "adicionais";
    selector.value = slugs.has(slug) ? slug : "";
    submit.disabled = !slugs.has(selector.value);
    selector.focus({preventScroll: true});
  }

  function updateScrollCue() {
    if (priceArea.hidden) return;
    const remaining = priceScroll.scrollHeight - priceScroll.clientHeight - priceScroll.scrollTop;
    const otherVisible = otherFormats.getBoundingClientRect().top < priceScroll.getBoundingClientRect().bottom - 44;
    scrollCue.hidden = remaining < 24;
    scrollCueText.textContent = (priceScroll.scrollTop > 30 && otherVisible) ? "Deslize para ver as explicações" : "Deslize para ver os outros formatos";
  }

  priceScroll.addEventListener("scroll", updateScrollCue, { passive: true });
  scrollCue.addEventListener("click", () => {
    if (priceArea.hidden) return;
    const target = otherFormats.getBoundingClientRect().top - priceScroll.getBoundingClientRect().top + priceScroll.scrollTop - 10;
    const nextTop = priceScroll.scrollTop < target - 28 ? target : priceScroll.scrollTop + priceScroll.clientHeight * .75;
    priceScroll.scrollTo({ top: nextTop, behavior: "smooth" });
  });

  pricesButton.addEventListener("click", () => {
    if (current !== "modelos") return;
    showPrices(false);
  });
  q("directPrices").addEventListener("click",()=>{
    trigger=q("directPrices");
    if(!dlg.open)dlg.showModal();
    showPrices(true);
  });

  q("priceBack").addEventListener("click", () => {
    if(directPrice){dlg.close();return;}
    priceArea.hidden = true;
    videoArea.hidden = false;
    updateText(video.ended);
  });

  q("priceOrder").addEventListener("click", () => window.location.assign(orderUrl()));

  q("order").addEventListener("click", () => openOrder("", "video"));

  q("back").addEventListener("click", () => {
    orderArea.hidden = true;
    if (orderOrigin === "prices") {
      priceArea.hidden = false;
      updateScrollCue();
    } else {
      videoArea.hidden = false;
      updateText(video.ended);
    }
  });

  selector.addEventListener("change", () => {
    submit.disabled = !slugs.has(selector.value);
  });
  submit.addEventListener("click", () => {
    if (!slugs.has(selector.value)) return;
    window.location.assign(orderUrl(slugCodes[selector.value]));
  });
})();
