(() => {
  "use strict";
  const main=document.querySelector("#dashboardView main.page");
  const hero=main?.querySelector(":scope > .hero");
  if(!main||!hero||document.getElementById("desMultiTabs"))return;
  const types=[
    {id:"overview",name:"Visão geral",icon:"",title:"Desempenho em um só lugar",subtitle:"Indicadores, eventos e disponibilidade das fontes."},
    {id:"convites",name:"Convites",icon:"✉",title:"Como os convites estão performando?",
      subtitle:"Visitas, requisições e transferência de dados por convite. Não são pessoas únicas."},
    {id:"moments",name:"Moments",icon:"📸",title:"Desempenho do Libri Moments",
      subtitle:"Álbuns de festa e filtros independentes, sem misturar com os convites."},
    {id:"rsvp",name:"RSVP",icon:"✓",title:"Confirmações de presença",
      subtitle:"Respostas e convidados por evento. Totais atuais e alterações no período."},
    {id:"presentes",name:"Presentes",icon:"🎁",title:"Listas e presentes",
      subtitle:"Listas simples e experiências, reservas e contribuições confirmadas."},
    {id:"loja",name:"Loja",icon:"🏬",title:"Desempenho da Libri Store",
      subtitle:"Visualizações, canais de acesso e jornadas de contratação, sem misturar públicos."},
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
      (area==="pedidos"?'<div id="des-funnel" class="des-funnel"></div>':area==="loja"?'<div id="des-store-details" class="des-funnel"></div>':"")+
      '<p class="des-area-message" id="des-message-'+area+'" role="status"></p>'+
      '</div>';
  }
  skeleton("rsvp","Confirmações por evento","Totais refletem o estado atual; a coluna Atualizados respeita o período selecionado.",
    ["Evento","Confirmaram","Não vão","Pendentes","Adultos","Crianças","Atualizados"]);
  skeleton("presentes","Listas de presentes","Reservas e contribuições confirmadas, sem identificar convidados.",
    ["Lista","Tipo","Itens","Reservados","Contribuições","Valor confirmado","Reservas no período"]);
  skeleton("loja","Alcance e origens da loja","Acessos estimados pelo Cloudflare; jornadas registradas com consentimento.",
    ["Origem do acesso","Jornadas","Com pagamento","Conversão"]);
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
  let savedTab="overview";try{savedTab=sessionStorage.getItem("libriDesempenhoActiveArea")||savedTab}catch{}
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
  function renderLoja(data){
    const t=data.traffic,j=data.journeys,a=j?.attribution;
    const val=(o,key)=>o&&Number.isFinite(o[key])?fmt(Math.round(o[key])):"—";
    const pct=v=>v===null||!Number.isFinite(v)?"—":v.toLocaleString("pt-BR",{maximumFractionDigits:1})+"%";
    setKpis("loja",[["Visualizações estimadas",val(t,"views")],["Visitas estimadas",val(t,"visits")],
      ["Jornadas com consentimento",val(j,"total")],["Jornadas com origem registrada",val(a,"recorded")],["Pedidos vinculados",val(j,"linked")],
      ["Jornadas com pagamento",val(j,"paid")],["Conversão das jornadas",j?pct(j.conversionPct):"—"]]);
    const body=document.getElementById("des-rows-loja");
    if(!a?.recorded)body.innerHTML='<tr><td colspan="4">'+esc(a?"Sem jornadas com a nova autorização neste período.":"Coleta ampliada ainda indisponível.")+'</td></tr>';
    else setRows("loja",a.sources||[],x=>'<tr>'+textCol(x.label)+numCol(x.journeys)+numCol(x.paid)+textCol(pct(x.journeys?100*x.paid/x.journeys:null))+'</tr>');
    const details=document.getElementById("des-store-details");
    const bars=(rows,key,total)=>rows.map(x=>'<div class="des-funnel-row"><span>'+esc(x.label)+'</span><div class="des-funnel-track"><div style="width:'+Math.max(0,Math.min(100,total?100*x[key]/total:0))+'%"></div></div><strong>'+fmt(Math.round(x[key]||0))+'</strong></div>').join("");
    let html='<h3>Mídia de origem · paga, orgânica e outras</h3>';
    if(a?.recorded){
      html+='<p>'+fmt(a.recorded)+' jornadas com atribuição; o restante não tem origem registrada. Conversão não é calculada sobre visualizações.</p>';
      html+=a.media.map(x=>'<p>'+esc(x.label)+' · '+fmt(x.journeys)+' jornadas · '+fmt(x.paid)+' com pagamento</p>').join("");
      for(const [title,key] of [["Dispositivos","devices"],["Países","countries"],["Estados / regiões","regions"],["Cidades","cities"]]){
        const list=(a[key]||[]).slice(0,20).map(x=>({...x,label:key==="countries"?countryName(x.label):x.label}));
        html+='<h3>'+esc(title)+'</h3>'+ (bars(list,"journeys",a.recorded)||'<p>Sem registros.</p>');
      }
      html+='<h3>Interesse nos modelos</h3>'+(a.interests||[]).map(x=>'<p><strong>'+esc(x.name)+'</strong> · '+fmt(x.viewed)+' jornadas visualizaram · '+fmt(x.selected)+' adicionaram à sacola</p>').join("");
      if(!a.interests?.length)html+='<p>Sem registros de modelos.</p>';
      html+='<p class="des-funnel-caption">'+esc(a.note||"")+'</p>';
    }else html+='<p>Origens, dispositivos, localização e modelos serão medidos somente nas jornadas que autorizarem a análise ampliada. Não há reconstrução retroativa.</p>';
    html+='<h3>Etapas visitadas</h3>';
    if(j){
      html+='<p>Jornadas que chegaram a cada etapa; etapas opcionais podem ser puladas.</p>'+bars(j.stages||[],"reached",j.total);
      html+='<h3>Onde as clientes pararam</h3><p>Sem pedido registrado e sem atividade há 24 horas; não é desistência confirmada.</p>'+bars((j.stages||[]).filter(x=>x.inactive>0).sort((a,b)=>b.inactive-a.inactive),"inactive",j.outcomes?.inactive)||"";
      if(!j.outcomes?.inactive)html+='<p>Nenhuma jornada inativa registrada.</p>';
      html+='<h3>Produtos contratados pelas jornadas</h3>'+(j.products===null?'<p>Dados de produtos indisponíveis.</p>':(j.products||[]).map(x=>'<p>'+esc(x.name)+' · '+fmt(x.orders)+' pedidos</p>').join("")||'<p>Nenhum produto registrado.</p>');
      html+='<p class="des-funnel-caption">'+esc(j.note||"")+'</p>';
    }else html+='<p>Jornadas indisponíveis; os acessos continuam sendo exibidos.</p>';
    if(t)html+='<p class="des-funnel-caption">'+esc(t.note||"")+'</p>';
    html+='<p class="des-funnel-caption">Visitantes únicos não são medidos; visualizações estimadas do Cloudflare e jornadas autorizadas são bases diferentes.</p>';
    details.innerHTML=html;
    document.getElementById("des-message-loja").textContent=t&&j?"Fontes consultadas.":t||j?"Uma das fontes está temporariamente indisponível.":"Fontes indisponíveis.";
  }
  function countryName(code){
    try{return /^[A-Z]{2}$/.test(code)?new Intl.DisplayNames(["pt-BR"],{type:"region"}).of(code)||code:code;}catch{return code;}
  }
  function renderPedidos(data){
    const t=data.totals||{},f=data.funnel||{};
    setKpis("pedidos",[["Pedidos no período",fmt(t.orders)],
      ["Pela loja",fmt(t.storeOrders)],["Pagamento aprovado",fmt(t.paidOrders)],
      ["Aguardando pagamento",fmt(t.awaitingPayment)]]);
    const commercial=data.commercial;
    if(commercial){
      const node=document.getElementById("des-kpis-pedidos");
      node.insertAdjacentHTML("beforeend",kpi("Valor contratado",money(commercial.contractCents))+kpi("Ticket contratado",commercial.averageContractCents===null?"—":money(commercial.averageContractCents))+kpi("Recebido líquido no período",money(commercial.netReceivedCents)));
    }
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
    if(commercial){funnel.insertAdjacentHTML("beforeend",'<h3>Produtos contratados</h3>'+commercial.products.map(x=>'<p>'+esc(x.name)+' · '+fmt(x.orders)+' pedidos</p>').join("")+'<p>'+esc(commercial.note)+'</p>');}
    else{funnel.insertAdjacentHTML("beforeend","<p>Indicadores financeiros adicionais indisponíveis.</p>");}
    document.getElementById("des-message-pedidos").textContent=
      "Pagos: pedidos criados no período com ao menos um pagamento aprovado, não um funil de conversão individual. Pedidos manuais não entram no abandono do checkout online.";
  }

  const overview=views.querySelector('[data-area="overview"]');
  overview.innerHTML='<div class="panel des-overview"><div class="panel-header"><div><h2 class="panel-title">Visão geral</h2><p class="panel-description">Cada indicador mantém sua própria unidade e origem.</p></div></div>'+
    '<div id="des-overview-kpis" class="des-area-kpis"></div>'+
    '<div class="des-overview-head"><h2>Eventos</h2><span id="des-event-count"></span></div>'+
    '<div class="des-overview-filters"><input type="search" id="des-event-search" placeholder="Buscar evento" aria-label="Buscar evento"><select id="des-event-status" aria-label="Data do evento"><option value="">Todas as datas</option><option value="future">Próximos</option><option value="today">Hoje</option><option value="past">Encerrados</option><option value="unknown">Sem data</option></select><select id="des-event-source" aria-label="Aplicativo"><option value="">Todos os apps</option><option value="convites">Convites</option><option value="moments">Moments</option><option value="rsvp">RSVP</option><option value="presentes">Presentes</option></select></div>'+
    '<div id="des-event-list" class="des-event-list"></div><button type="button" id="des-event-more" class="des-multi-tab">Mostrar mais</button>'+
    '<details class="des-overview-details"><summary>Comparar convites</summary><p>Visitas registradas, não visitantes únicos. Mesmo período para ambos.</p><div class="des-overview-filters"><select aria-label="Primeiro convite" id="des-compare-a"></select><select aria-label="Segundo convite" id="des-compare-b"></select></div><div id="des-compare-result"></div></details>'+
    '<details class="des-overview-details"><summary>Diagnóstico e qualidade dos dados</summary><div id="des-source-health" role="status"></div><div class="des-overview-filters"><select id="des-link-check" aria-label="Convite para verificar"></select><button type="button" class="des-multi-tab" id="des-link-check-button">Verificar acesso</button></div><p id="des-link-check-state" role="status"></p><p>Uma fonte indisponível não equivale a zero. As datas e os totais atuais podem ter bases distintas. Não é uma verificação de todos os links dos convites.</p></details></div>';
  const get=id=>document.getElementById(id);
  const snapshot={}; const health={};let overviewLimit=12, eventDates={},periodVersion=0;
  const sourceNames={convites:"Convites",moments:"Moments",rsvp:"RSVP",presentes:"Presentes",loja:"Loja",pedidos:"Pedidos"};
  function metric(data,key){return data&&typeof data[key]==="number"&&Number.isFinite(data[key])?fmt(data[key]):"—";}
  function phase(date,today){return !/^\d{4}-\d{2}-\d{2}$/.test(date||"")?"unknown":date===today?"today":date>today?"future":"past";}
  function localDay(){const parts=new Intl.DateTimeFormat("en-CA",{timeZone:"America/Sao_Paulo",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date());return ["year","month","day"].map(k=>parts.find(p=>p.type===k).value).join("-");}
  function renderOverview(){
    const c=snapshot.convites,m=snapshot.moments,r=snapshot.rsvp,g=snapshot.presentes,p=snapshot.pedidos,l=snapshot.loja;
    get("des-overview-kpis").innerHTML=[["Visitas aos convites",metric(c?.totals,"visits")],["Acessos Moments",metric(m?.totals,"accesses")],["RSVP · confirmaram (atual)",metric(r?.totals,"yes")],["Reservas de presentes (atual)",metric(g?.totals,"reserved")],["Visualizações da loja",metric(l?.traffic,"views")],["Pedidos no período",metric(p?.totals,"orders")],["Pedidos com pagamento aprovado",metric(p?.totals,"paidOrders")]].map(([a,b])=>kpi(a,b)).join("");
    const entries=[];
    const add=(source,slug,title,date,summary)=>entries.push({source,slug:String(slug||""),title:String(title||slug||"Evento"),date:String(date||"").slice(0,10),summary});
    const invites=new Map((c?.invites||[]).map(x=>[String(x.path||"").replace(/^\/|\/$/g,""),x]));
    for(const [slug,x] of invites)add("convites",slug,x.title,eventDates[slug],metric(x,"visits")+" visitas");
    for(const [slug,date] of Object.entries(eventDates))if(!invites.has(slug))add("convites",slug,slug,date,c?"Sem linha de tráfego no período":"Tráfego indisponível");
    for(const x of m?.events||[])add("moments",x.slug,x.title,x.eventDate,metric(x,"eventViews")+" acessos · "+metric(x,"shares")+" compartilhamentos");
    for(const x of r?.events||[])add("rsvp",x.slug,x.title,x.eventDate,metric(x,"yes")+" confirmações · "+metric(x,"pending")+" pendentes");
    for(const x of g?.lists||[])add("presentes",x.slug,x.title,"",metric(x,"reserved")+" reservas");
    const today=localDay(), q=get("des-event-search").value.trim().toLocaleLowerCase("pt-BR"), status=get("des-event-status").value,src=get("des-event-source").value;
    const priority={today:0,future:1,past:2,unknown:3};
    const filtered=entries.filter(e=>(!q||(e.title+" "+e.slug).toLocaleLowerCase("pt-BR").includes(q))&&(!status||phase(e.date,today)===status)&&(!src||src===e.source)).sort((a,b)=>priority[phase(a.date,today)]-priority[phase(b.date,today)]||(phase(a.date,today)==="past"?b.date.localeCompare(a.date):a.date.localeCompare(b.date))||a.title.localeCompare(b.title,"pt-BR"));
    get("des-event-count").textContent=filtered.length+" registros por aplicativo";
    const labels={today:"Hoje",future:"Próximo",past:"Encerrado",unknown:"Sem data"};
    get("des-event-list").innerHTML=filtered.slice(0,overviewLimit).map(e=>'<article class="des-event-row"><div><strong>'+esc(e.title)+'</strong><small>'+esc(sourceNames[e.source])+' · '+esc(e.summary)+'</small></div><div><span>'+labels[phase(e.date,today)]+'</span><small>'+esc(e.date?e.date.split("-").reverse().join("/"):"")+'</small><button class="des-event-open" type="button" data-area-link="'+e.source+'">Ver área</button></div></article>').join("")||'<p class="des-area-message">Nenhum registro para os filtros atuais.</p>';
    get("des-event-more").hidden=filtered.length<=overviewLimit;
    get("des-source-health").innerHTML=Object.keys(sourceNames).map(key=>{
      const state=health[key]||"Aguardando";const data=snapshot[key];const arr=data?.events||data?.lists||data?.invites||[];
      const ids=arr.map(x=>String(x.slug||x.path||"")+"|"+String(x.kind||""));const duplicates=ids.length-new Set(ids).size;
      return '<div class="des-health-row"><strong>'+sourceNames[key]+'</strong><span>'+esc(state)+(duplicates?' · '+duplicates+' identificadores repetidos':'')+'</span></div>';
    }).join("");
    const opts=(c?.invites||[]).map(x=>'<option value="'+esc(x.path)+'">'+esc(x.title||x.path)+'</option>').join("");
    for(const [index,id] of ["des-compare-a","des-compare-b"].entries()){const el=get(id),old=el.value;if(el.dataset.options!==opts){el.innerHTML=opts;el.dataset.options=opts;if([...el.options].some(o=>o.value===old))el.value=old;else el.selectedIndex=Math.min(index,el.options.length-1);}}
    const check=get("des-link-check"),previous=check.value;
    if(check.dataset.options!==opts){check.innerHTML=opts;check.dataset.options=opts;if([...check.options].some(o=>o.value===previous))check.value=previous;}
    get("des-link-check-button").disabled=!check.value;
    renderInviteCompare();
  }
  function renderInviteCompare(){
    const data=snapshot.convites, all=data?.invites||[];
    const selected=["des-compare-a","des-compare-b"].map(id=>all.find(x=>x.path===get(id).value));
    if(selected.some(x=>!x)){get("des-compare-result").textContent="Dados de convites indisponíveis.";return;}
    if(selected[0].path===selected[1].path){get("des-compare-result").textContent="Escolha dois convites diferentes.";return;}
    const max=Math.max(1,...selected.map(x=>Number(x.visits)||0));
    get("des-compare-result").innerHTML=selected.map(x=>'<div class="des-compare-item"><strong>'+esc(x.title||x.path)+'</strong><span>'+metric(x,"visits")+' visitas · '+metric(x,"requests")+' requisições</span><div class="des-funnel-track"><div style="width:'+Math.min(100,Math.max(0,100*(Number(x.visits)||0)/max))+'%"></div></div><small>MB por visita: '+metric(x,"mbPerVisit")+'</small></div>').join("");

    const daysByPath=new Map((data.dailyInviteVisits||[]).map(row=>[row.path,row.days||[]]));
    const left=daysByPath.get(selected[0].path),right=daysByPath.get(selected[1].path);
    if(left&&right){
      const a=new Map(left.map(x=>[x.date,x.visits])),b=new Map(right.map(x=>[x.date,x.visits]));
      const days=[...new Set([...a.keys(),...b.keys()])].sort();
      if(days.length){
        const chartMax=Math.max(1,...days.flatMap(d=>[Number(a.get(d))||0,Number(b.get(d))||0]));
        get("des-compare-result").insertAdjacentHTML("beforeend",'<h3 class="panel-title">Visitas por dia</h3><p>A: '+esc(selected[0].title||selected[0].path)+' · B: '+esc(selected[1].title||selected[1].path)+'</p><div class="des-day-chart">'+days.map(d=>'<div class="des-day-row"><small>'+esc(d.slice(5).split("-").reverse().join("/"))+'</small>'+[a,b].map((map,i)=>{const n=Number(map.get(d))||0;return '<div class="des-day-pair"><div class="des-funnel-track"><div class="des-day-'+i+'" style="width:'+Math.max(0,Math.min(100,100*n/chartMax))+'%"></div></div><span>'+fmt(n)+'</span></div>';}).join("")+'</div>').join("")+'</div>');
      }
    }
  }
  for(const id of ["des-event-search","des-event-status","des-event-source"])get(id).addEventListener("input",()=>{overviewLimit=12;renderOverview();});
  for(const id of ["des-compare-a","des-compare-b"])get(id).addEventListener("change",renderInviteCompare);
  get("des-event-more").addEventListener("click",()=>{overviewLimit+=12;renderOverview();});
  get("des-event-list").addEventListener("click",e=>{const button=e.target.closest("[data-area-link]");if(button)activate(button.dataset.areaLink);});
  window.addEventListener("libri:desempenho-source",event=>{const {area,data,error,version}=event.detail||{};if(version!==periodVersion||!Object.hasOwn(sourceNames,area))return;snapshot[area]=data||null;health[area]=error?"Indisponível":data?"Disponível":"Aguardando";renderOverview();});
  window.addEventListener("libri:desempenho-config",event=>{eventDates=event.detail?.eventDates||{};renderOverview();});

  let checkVersion=0;
  get("des-link-check").addEventListener("change",()=>{checkVersion++;get("des-link-check-state").textContent="";get("des-link-check-button").disabled=!get("des-link-check").value;});
  get("des-link-check-button").addEventListener("click",async()=>{
    const chosen=get("des-link-check").value;
    const safe=window.LibriDesempenhoTools?.safeInvitePath(chosen);
    if(!safe||!snapshot.convites?.invites?.some(x=>x.path===safe))return;
    const version=++checkVersion;const state=get("des-link-check-state");state.textContent="Verificando resposta HTTP…";
    get("des-link-check-button").disabled=true;
    try{
      const response=await fetch(safe,{method:"HEAD",cache:"no-store",credentials:"omit",redirect:"follow",signal:AbortSignal.timeout(8000)});
      if(version!==checkVersion)return;
      const samePath=new URL(response.url).pathname.replace(/\/$/,"")===safe.replace(/\/$/,"");
      state.textContent=response.ok&&samePath?"Endereço respondeu HTTP "+response.status+". Botões internos não foram testados.":response.redirected&&!samePath?"Endereço redirecionou para outra página.":"Resposta HTTP "+response.status+"; confira o endereço.";
    }catch{if(version===checkVersion)state.textContent="Não foi possível confirmar o endereço. Pode ser uma falha temporária.";}
    finally{if(version===checkVersion)get("des-link-check-button").disabled=!get("des-link-check").value;}
  });
  renderOverview();

  const renderers={rsvp:renderRsvp,presentes:renderPresentes,loja:renderLoja,pedidos:renderPedidos};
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
      snapshot[area]=payload;health[area]="Disponível";renderOverview();
    }catch(error){
      if(version!==refreshVersion)return;
      document.getElementById("des-rows-"+area).innerHTML=
        '<tr><td colspan="'+(area==="pedidos"||area==="loja"?4:7)+
        '">Não foi possível carregar os dados desta área.</td></tr>';
      document.getElementById("des-kpis-"+area).innerHTML="";
      snapshot[area]=null;health[area]="Indisponível";renderOverview();
      message.textContent=error.message||"Não foi possível consultar esta área.";
      if(area==="pedidos")document.getElementById("des-funnel").innerHTML="";
      if(area==="loja")document.getElementById("des-store-details").innerHTML="";
    }
  }
  window.addEventListener("libri:desempenho-period",event=>{
    const period=event.detail?.period||"7d";
    const version=++refreshVersion;
    periodVersion=event.detail?.version;checkVersion++;get("des-link-check-state").textContent="";for(const key of Object.keys(sourceNames)){delete snapshot[key];health[key]="Atualizando";}renderOverview();
    for(const area of ["rsvp","presentes","pedidos","loja"])void fetchArea(area,period,version);
  });
})();
