(() => {
  "use strict";
  const main=document.querySelector("#dashboardView main.page");
  const hero=main?.querySelector(":scope > .hero");
  if(!main||!hero||document.getElementById("desMultiTabs"))return;
  const types=[
    {id:"convites",name:"Convites",icon:"✉",title:"Como os convites estão performando?",
      subtitle:"Visitas, requisições e transferência de dados por convite. Não são pessoas únicas."},
    {id:"moments",name:"Moments",icon:"📸",title:"Desempenho do Libri Moments",
      subtitle:"Álbuns de festa e filtros independentes, sem misturar com os convites."},
    {id:"rsvp",name:"RSVP",icon:"✓",title:"Confirmações de presença",
      subtitle:"Respostas e convidados por evento. Totais atuais e alterações no período."},
    {id:"presentes",name:"Presentes",icon:"🎁",title:"Listas e presentes",
      subtitle:"Listas simples e experiências, reservas e contribuições confirmadas."},
    {id:"pedidos",name:"Pedidos",icon:"🛍",title:"Pedidos e pontos de abandono",
      subtitle:"Pedidos criados, pagamentos registrados e etapas em que sessões ficaram inativas."}
  ];
  const nav=document.createElement("nav");
  nav.id="desMultiTabs";nav.className="des-multi-tabs";nav.setAttribute("aria-label","Áreas de desempenho");
  nav.setAttribute("role","tablist");
  const views=document.createElement("div");views.id="desPerformanceViews";
  hero.after(nav,views);
  for(const item of types){
    const button=document.createElement("button");
    button.type="button";button.className="des-multi-tab";button.dataset.tab=item.id;
    button.setAttribute("role","tab");button.setAttribute("aria-controls","des-panel-"+item.id);
    button.textContent=item.icon+" "+item.name;
    button.addEventListener("click",()=>activate(item.id));
    nav.appendChild(button);
    const section=document.createElement("section");
    section.id="des-panel-"+item.id;section.dataset.area=item.id;section.setAttribute("role","tabpanel");
    views.appendChild(section);
  }
  const convites=views.querySelector('[data-area="convites"]');
  for(const selector of [":scope > #errorBox",":scope > .stats-grid",
    ":scope > .insights-grid",":scope > .advanced-insights",
    ":scope > .main-grid",":scope > .table-card"]){
    const node=main.querySelector(selector);
    if(node&&node.id!=="momentsSection")convites.appendChild(node);
  }
  const moments=main.querySelector("#momentsSection");
  if(moments)views.querySelector('[data-area="moments"]').appendChild(moments);

  function skeleton(area,title,note,tableHeaders){
    const section=views.querySelector('[data-area="'+area+'"]');
    section.innerHTML='<div class="panel table-card des-area-panel">'+
      '<div class="panel-header"><div><h2 class="panel-title">'+title+'</h2>'+
      '<div class="panel-description">'+note+'</div></div></div>'+
      '<div class="des-area-kpis" id="des-kpis-'+area+'"></div>'+
      '<div class="table-wrap"><table><thead><tr>'+
      tableHeaders.map(label=>'<th>'+label+'</th>').join("")+
      '</tr></thead><tbody id="des-rows-'+area+'">'+
      '<tr><td colspan="'+tableHeaders.length+'">Aguardando os dados…</td></tr>'+
      '</tbody></table></div>'+
      (area==="pedidos"?'<div id="des-funnel" class="des-funnel"></div>':"")+
      '<p class="des-area-message" id="des-message-'+area+'" role="status"></p>'+
      '</div>';
  }
  skeleton("rsvp","Confirmações por evento","Totais refletem o estado atual; a coluna Atualizados respeita o período selecionado.",
    ["Evento","Confirmaram","Não vão","Pendentes","Adultos","Crianças","Atualizados"]);
  skeleton("presentes","Listas de presentes","Reservas e contribuições confirmadas, sem identificar convidados.",
    ["Lista","Tipo","Itens","Reservados","Contribuições","Valor confirmado","Reservas no período"]);
  skeleton("pedidos","Resumo comercial e jornada de compra","Acompanhamento agrupado e sem dados pessoais de compradores.",
    ["Origem","Situação","Pedidos","Com pagamento aprovado"]);

  const heroTitle=hero.querySelector("h1");
  const heroCopy=hero.querySelector(".hero-copy > p");
  function activate(id){
    const item=types.find(x=>x.id===id)||types[0];
    for(const option of types){
      const active=option.id===item.id;
      const section=views.querySelector('[data-area="'+option.id+'"]');
      section.hidden=!active;
      const button=nav.querySelector('[data-tab="'+option.id+'"]');
      button.classList.toggle("active",active);
      button.setAttribute("aria-selected",String(active));
      button.tabIndex=active?0:-1;
    }
    if(heroTitle)heroTitle.textContent=item.title;
    if(heroCopy)heroCopy.textContent=item.subtitle;
    try{sessionStorage.setItem("libriDesempenhoActiveArea",item.id)}catch{}
  }
  nav.addEventListener("keydown",event=>{
    if(!["ArrowRight","ArrowLeft"].includes(event.key))return;
    const selected=types.findIndex(x=>x.id===nav.querySelector('[aria-selected="true"]')?.dataset.tab);
    activate(types[(selected+(event.key==="ArrowRight"?1:-1)+types.length)%types.length].id);
    nav.querySelector('[aria-selected="true"]')?.focus();
    event.preventDefault();
  });
  let savedTab="convites";try{savedTab=sessionStorage.getItem("libriDesempenhoActiveArea")||savedTab}catch{}
  activate(savedTab);

  const esc=value=>String(value??"").replaceAll("&","&amp;").replaceAll("<","&lt;")
    .replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#39;");
  const fmt=value=>new Intl.NumberFormat("pt-BR").format(Number(value)||0);
  const money=value=>(Number(value||0)/100).toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
  const kpi=(label,value)=>'<article class="des-area-kpi"><span>'+esc(label)+
    '</span><strong>'+esc(String(value))+'</strong></article>';
  const textCol=value=>'<td>'+esc(value)+'</td>';
  const numCol=value=>'<td class="number">'+fmt(value)+'</td>';
  function setKpis(area,pairs){
    document.getElementById("des-kpis-"+area).innerHTML=
      pairs.map(([label,value])=>kpi(label,value)).join("");
  }
  function setRows(area,items,cols){
    const body=document.getElementById("des-rows-"+area);
    body.innerHTML=items.length?items.map(cols).join(""):
      '<tr><td colspan="'+(area==="rsvp"?7:area==="presentes"?7:4)+
      '">Nenhum registro encontrado nesta área.</td></tr>';
  }
  function renderRsvp(data){
    const t=data.totals||{};
    setKpis("rsvp",[["Eventos",fmt(t.events)],["Confirmaram",fmt(t.yes)],
      ["Não vão",fmt(t.no)],["Aguardando",fmt(t.pending)]]);
    setRows("rsvp",data.events||[],row=>'<tr>'+textCol(row.title)+
      numCol(row.yes)+numCol(row.no)+numCol(row.pending)+
      numCol(row.adults)+numCol(row.children)+numCol(row.recent)+'</tr>');
    document.getElementById("des-message-rsvp").textContent=
      "Atualizados no período conta convidados cuja ficha foi alterada, não necessariamente uma nova confirmação.";
  }
  function renderPresentes(data){
    const t=data.totals||{};
    setKpis("presentes",[["Listas",fmt(t.lists)],["Itens",fmt(t.items)],
      ["Itens reservados",fmt(t.reserved)],["Valor confirmado",money(t.confirmedCents)]]);
    setRows("presentes",data.lists||[],row=>'<tr>'+textCol(row.title)+
      textCol(row.kind==="simple"?"Lista simples":"Experiência")+
      numCol(row.gifts)+numCol(row.reserved)+
      textCol(row.kind==="simple"?"—":fmt(row.confirmed))+
      textCol(row.kind==="simple"?"—":money(row.confirmedCents))+
      numCol(row.recent)+'</tr>');
    document.getElementById("des-message-presentes").textContent=
      "Números de itens e reservas são totais atuais. As listas simples não possuem contribuições financeiras neste relatório.";
  }
  function renderPedidos(data){
    const t=data.totals||{},f=data.funnel||{};
    setKpis("pedidos",[["Pedidos no período",fmt(t.orders)],
      ["Pela loja",fmt(t.storeOrders)],["Pagamento aprovado",fmt(t.paidOrders)],
      ["Aguardando pagamento",fmt(t.awaitingPayment)]]);
    setRows("pedidos",data.statuses||[],row=>'<tr>'+
      textCol(row.source==="store"?"Loja":"Pedido manual")+
      textCol(row.status.replaceAll("_"," "))+numCol(row.total)+numCol(row.paid)+'</tr>');
    const funnel=document.getElementById("des-funnel");
    if(!f.instrumented){
      funnel.innerHTML='<h3>Onde as clientes pararam no checkout</h3>'+
        '<p>Coleta de etapas ainda não disponível. As visitas anteriores à ativação não podem ser reconstruídas.</p>';
    }else{
      const max=Math.max(1,...(f.stages||[]).map(s=>s.abandoned||0));
      funnel.innerHTML='<h3>Onde as clientes pararam no checkout</h3>'+
        '<p>Estimativa: sessões sem atividade há pelo menos 30 minutos, sem checkout criado. Não é desistência confirmada.</p>'+
        (f.stages||[]).map(stage=>
          '<div class="des-funnel-row"><span>'+esc(stage.label)+'</span>'+
          '<div class="des-funnel-track"><div style="width:'+
          Math.min(100,100*(stage.abandoned||0)/max)+'%"></div></div>'+
          '<strong>'+fmt(stage.abandoned||0)+'</strong></div>').join("")+
        '<p class="des-funnel-caption">O status de pagamento vem do banco financeiro; etapas visitadas usam identificadores aleatórios por aba, sem nomes ou telefones.</p>';
    }
    document.getElementById("des-message-pedidos").textContent=
      "Pagos: pedidos criados no período com ao menos um pagamento aprovado, não um funil de conversão individual. Pedidos manuais não entram no abandono do checkout online.";
  }
  const renderers={rsvp:renderRsvp,presentes:renderPresentes,pedidos:renderPedidos};
  let refreshVersion=0;
  async function fetchArea(area,period,version){
    const message=document.getElementById("des-message-"+area);
    message.textContent="Atualizando dados…";
    try{
      const response=await fetch("/api/desempenho/"+area+"?periodo="+encodeURIComponent(period),
        {cache:"no-store",credentials:"include",headers:{accept:"application/json"}});
      const payload=await response.json().catch(()=>({}));
      if(version!==refreshVersion)return;
      if(!response.ok)throw Error(String(payload.error||"Consulta indisponível")+" (HTTP "+response.status+")");
      renderers[area](payload);
    }catch(error){
      if(version!==refreshVersion)return;
      document.getElementById("des-rows-"+area).innerHTML=
        '<tr><td colspan="'+(area==="pedidos"?4:7)+
        '">Não foi possível carregar os dados desta área.</td></tr>';
      document.getElementById("des-kpis-"+area).innerHTML="";
      message.textContent=error.message||"Não foi possível consultar esta área.";
      if(area==="pedidos")document.getElementById("des-funnel").innerHTML="";
    }
  }
  window.addEventListener("libri:desempenho-period",event=>{
    const period=event.detail?.period||"7d";
    const version=++refreshVersion;
    for(const area of ["rsvp","presentes","pedidos"])void fetchArea(area,period,version);
  });
})();
