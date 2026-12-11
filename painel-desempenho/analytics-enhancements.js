/* Libri Desempenho: insights locais e exportação. Não faz requisições nem armazena dados. */
(() => {
  "use strict";
  const safeNumber = value => {
    const number = Number(value);
    return Number.isFinite(number) && number > 0 ? number : 0;
  };
  const inviteMetrics = invite => ({
    visits: safeNumber(invite?.visits),
    requests: safeNumber(invite?.requests),
    bytes: safeNumber(invite?.bytes),
    mbPerVisit: safeNumber(invite?.mbPerVisit)
  });
  let publishedSlugs = new Set();
  function setPublishedInvites(slugs) {
    const next = new Set();
    if (!Array.isArray(slugs) || slugs.length > 1000) throw new Error('Catálogo inválido.');
    for (const slug of slugs) {
      if (typeof slug === 'string' && /^[a-z0-9][a-z0-9-]{0,119}$/.test(slug)) next.add(slug);
    }
    publishedSlugs = next;
    return next.size;
  }
  function onlyPublishedInvites(invites) {
    return (Array.isArray(invites) ? invites : []).filter(item => {
      const path = String(item?.path || '');
      const match = /^\/([a-z0-9][a-z0-9-]{0,119})\/?$/.exec(path);
      return Boolean(match && publishedSlugs.has(match[1]));
    });
  }
  function safeInvitePath(value) {
    // O backend emite exatamente /slug/. Nunca seguir links externos nem rotas internas.
    const path = String(value || "").trim();
    if (!/^\/[a-z0-9][a-z0-9_-]{0,119}\/?$/i.test(path)) return "";
    const slugCheck = path.replace(/^\//,'').replace(/\/$/,'').toLowerCase();
    if (!publishedSlugs.has(slugCheck)) return "";
    const slug = path.split("/")[1]?.toLowerCase();
    if (["api","admin","login","painel-desempenho","editor","motor","cdn-cgi","wp-admin"].includes(slug))
      return "";
    return path;
  }
  function sortInvites(invites, key = "visits", term = "") {
    const search = String(term || "").trim().toLocaleLowerCase("pt-BR");
    const candidates = Array.isArray(invites) ? invites : [];
    const filtered = candidates.filter(invite => !search ||
      String(invite?.title || "").toLocaleLowerCase("pt-BR").includes(search) ||
      String(invite?.path || "").toLocaleLowerCase("pt-BR").includes(search));
    const allowed = new Set(["visits","requests","bytes","mbPerVisit","title"]);
    const field = allowed.has(key) ? key : "visits";
    return [...filtered].sort((a,b) => {
      const first = field === "title"
        ? String(a?.title || a?.path || "").localeCompare(String(b?.title || b?.path || ""), "pt-BR")
        : safeNumber(b?.[field]) - safeNumber(a?.[field]);
      return first || String(a?.path || "").localeCompare(String(b?.path || ""), "pt-BR");
    });
  }
  function classifyAlerts(invites) {
    const data = (Array.isArray(invites) ? invites : [])
      .filter(item => safeNumber(item?.visits) > 0);
    const heavy = data.filter(item => {
      if(item?.quality?.reliable===false)return false;
      const key=String(item?.consumption?.key||"");
      return key === "very-heavy" || key === "heavy" ||
        (!key && safeNumber(item?.mbPerVisit) > 20);
    }).sort((a,b) => safeNumber(b.mbPerVisit) - safeNumber(a.mbPerVisit));
    const byBytes = [...data].sort((a,b) => safeNumber(b.bytes) - safeNumber(a.bytes));
    const results = [];
    for (const invite of heavy.slice(0,3)) {
      const mb = safeNumber(invite.mbPerVisit);
      results.push({kind:"weight",title:String(invite.title || invite.path || "Convite"),
        path:safeInvitePath(invite.path),
        description:mb.toLocaleString("pt-BR",{maximumFractionDigits:1})+
          " MB por visita · "+(safeNumber(invite.visits)<3?"amostra pequena":"verificar mídias")});
    }
    if (byBytes.length && safeNumber(byBytes[0].bytes)>0) {
      results.push({kind:"traffic",title:String(byBytes[0].title || byBytes[0].path || "Convite"),
        path:safeInvitePath(byBytes[0].path),description:"Maior volume de dados no período"});
    }
    return results;
  }

  function normalizedSettings(config) {
    const a=Number(config?.alertMb),c=Number(config?.criticalMb),l=Number(config?.lightMaxMb);
    const alert=Number.isFinite(a)&&a>=1&&a<=200?a:20;
    const critical=Number.isFinite(c)&&c>alert&&c<=500?c:35;
    return {
      lightMaxMb:Number.isFinite(l)&&l>=0.1&&l<alert?l:Math.min(8,alert/2),
      alertMb:alert,
      criticalMb:critical,
      eventDates:config?.eventDates&&typeof config.eventDates==='object'&&!Array.isArray(config.eventDates)
        ? {...config.eventDates}:{}
    };
  }
  function inviteWeight(invite,settings) {
    const limits=normalizedSettings(settings);
    if(safeNumber(invite?.visits)<5)return {key:"sample",label:"Amostra pequena"};
    if(invite?.quality?.reliable===false)return {key:"sample",label:"Estimativa incerta"};
    const mb=safeNumber(invite?.mbPerVisit);
    if(mb>limits.criticalMb)return {key:"critical",label:"Muito pesado"};
    if(mb>limits.alertMb)return {key:"alert",label:"Pesado"};
    if(mb>limits.lightMaxMb)return {key:"moderate",label:"Moderado"};
    return {key:"normal",label:"Leve"};
  }
  function expiredInvites(invites,settings,today,dailyInviteVisits=[]) {
    const date=String(today||new Intl.DateTimeFormat("en-CA",{
      timeZone:"America/Sao_Paulo",year:"numeric",month:"2-digit",day:"2-digit"
    }).format(new Date()));
    const mapping=normalizedSettings(settings).eventDates;
    const daily=new Map((Array.isArray(dailyInviteVisits)?dailyInviteVisits:[])
      .filter(row=>typeof row?.path==='string').map(row=>[row.path,row.days]));
    return (Array.isArray(invites)?invites:[]).flatMap(item=>{
      const slug=String(item?.path||"").replace(/^\/|\/$/g,"");
      const event=mapping[slug];
      if(typeof event!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(event)||event>=date)return [];
      const days=daily.get(item.path);
      // If daily breakdown is unavailable, never imply pre-event visits were post-event.
      if(!Array.isArray(days))return [];
      const postEventVisits=days.filter(row=>row.date>event && row.date<=date)
        .reduce((sum,row)=>sum+safeNumber(row.visits),0);
      return postEventVisits>0?[{...item,slug,eventDate:event,postEventVisits}]:[];
    }).sort((a,b)=>safeNumber(b.postEventVisits)-safeNumber(a.postEventVisits));
  }
  function topMedia(invites,selected) {
    const published=Array.isArray(invites)?invites:[];
    const matches=selected?published.filter(x=>x.path===selected):published;
    return matches.flatMap(invite=>(Array.isArray(invite.media)?invite.media:[])
      .filter(item=>/^\/[a-z0-9][a-z0-9-]{0,119}\/.+\.(mp4|webm|mov|m4v|mp3|m4a|aac|ogg|wav|png|jpg|jpeg|webp|avif|gif|svg|pdf)$/i.test(item.path||""))
      .map(item=>({
        title:String(invite.title||invite.path||"Convite"),
        path:String(item.path),
        bytes:safeNumber(item.bytes),requests:safeNumber(item.requests),
        host:String(item.host||"").slice(0,100),
        name:String(item.path).split('/').pop().slice(0,85)
      }))).sort((a,b)=>b.bytes-a.bytes).slice(0,12);
  }
  function mergeAlerts(invites,highlights,settings) {
    const results=[];
    const limits=normalizedSettings(settings);
    const high=(Array.isArray(invites)?invites:[])
      .filter(item=>inviteWeight(item,limits).key==="alert"||inviteWeight(item,limits).key==="critical")
      .sort((a,b)=>safeNumber(b.mbPerVisit)-safeNumber(a.mbPerVisit)).slice(0,3);
    for(const item of high)results.push({kind:"weight",
      title:String(item.title||item.path||"Convite"),path:safeInvitePath(item.path),
      description:safeNumber(item.mbPerVisit).toLocaleString("pt-BR",{maximumFractionDigits:1})+
       " MB/visita · "+(safeNumber(item.mbPerVisit)>limits.criticalMb?"acima do limite crítico":"acima do limite")
    });
    const hourly=Array.isArray(highlights?.hourlySpikes)?highlights.hourlySpikes:[];
    for(const spike of hourly.slice(0,2)) {
      const path=safeInvitePath(spike.path);
      if(!path||!Number.isFinite(Number(spike.visits))||Number(spike.visits)<0)continue;
      const start=new Date(spike.hourStart),end=new Date(spike.hourEnd);
      const valid=Number.isFinite(start.getTime())&&Number.isFinite(end.getTime())&&end>start;
      const timeFormat=new Intl.DateTimeFormat("pt-BR",{
        timeZone:"America/Sao_Paulo",day:"2-digit",month:"2-digit",
        hour:"2-digit",minute:"2-digit"
      });
      const interval=valid?timeFormat.format(start)+" até "+
        timeFormat.format(end):"última hora completa";
      results.push({kind:"hour-spike",title:String(spike.title||spike.path),
        path,description:String(Math.round(Number(spike.visits)))+" visitas · "+interval+
        " · "+Number(spike.multiple).toLocaleString("pt-BR",{maximumFractionDigits:1})+
        "× a média das "+String(spike.previousHours||6)+" horas anteriores"});
    }
    const visitSpikes=Array.isArray(highlights?.spikes)?highlights.spikes:[];
    for(const spike of visitSpikes.slice(0,2)){
      if(!safeInvitePath(spike.path))continue;
      results.push({kind:"visit-spike",title:String(spike.title||spike.path),
        path:safeInvitePath(spike.path),description:String(spike.visits)+
          " visitas ontem · "+Number(spike.multiple).toLocaleString("pt-BR",{maximumFractionDigits:1})+
          "× a média dos "+String(spike.previousDays||3)+" dias completos anteriores"});
    }
    const spikes=Array.isArray(highlights?.bandwidthSpikes)?highlights.bandwidthSpikes:[];
    for(const spike of spikes.slice(0,2)){
      if(!safeInvitePath(spike.path))continue;
      results.push({kind:"spike",title:String(spike.title||spike.path),
        path:safeInvitePath(spike.path),
        description:"Dados no domínio principal ontem: "+Number(spike.multiple).toLocaleString("pt-BR",{maximumFractionDigits:1})+
          "× a média dos "+String(spike.previousDays||3)+" dias completos anteriores ("+
          (safeNumber(spike.bytes)/(1024*1024)).toLocaleString("pt-BR",{maximumFractionDigits:1})+" MB)"});
    }
    const traffic=(Array.isArray(invites)?invites:[]).sort((a,b)=>safeNumber(b.bytes)-safeNumber(a.bytes))[0];
    if(traffic&&safeNumber(traffic.bytes)>0)results.push({kind:"traffic",
      title:String(traffic.title||traffic.path),path:safeInvitePath(traffic.path),
      description:"Maior volume de dados do período"});
    return results;
  }
  function comparison(today,week) {
    if (!today?.totals || !week?.totals) return null;
    const metric = key => {
      const value=safeNumber(today.totals[key]);
      const weekly=safeNumber(week.totals[key]);
      const previous=Math.max(0,weekly-value);
      const average=previous/6;
      const delta=average>0?(value-average)/average*100:null;
      return {today:value,previousAverage:average,delta};
    };
    return {visits:metric("visits"),bytes:metric("bytes")};
  }
  function csvCell(value) {
    const raw=String(value ?? "").replace(/\r\n?/g,"\n");
    // Excel/Sheets tratam esses prefixos como fórmulas. Forçar célula textual.
    const safe=/^[\s\uFEFF]*[=+@\-\t\r]/.test(raw) ? "'"+raw : raw;
    return '"'+safe.replace(/"/g,'""')+'"';
  }
  function csvText(invites, period, settings) {
    const header=["Convite","Caminho","Visitas","Requisições","Dados (bytes)","MB por visita","Classificação","Período"];
    const lines=[header.map(csvCell).join(";")];
    for(const item of Array.isArray(invites)?invites:[]) {
      const n=inviteMetrics(item);
      const reading=inviteWeight(item,settings).label;
      lines.push([
        item.title||item.path||"Convite",item.path||"",n.visits,n.requests,n.bytes,
        n.mbPerVisit.toFixed(3).replace(".",","),reading,period
      ].map(csvCell).join(";"));
    }
    return "\uFEFF"+lines.join("\r\n")+"\r\n";
  }
  function downloadCsv(invites,period,settings) {
    const content=csvText(invites,period,settings);
    const url=URL.createObjectURL(new Blob([content],{type:"text/csv;charset=utf-8"}));
    const a=document.createElement("a");
    a.href=url;
    a.download="libri-desempenho-"+(/^(1d|7d|30d)$/.test(period)?period:"periodo")+".csv";
    document.body.appendChild(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  window.LibriDesempenhoTools=Object.freeze({
    setPublishedInvites,onlyPublishedInvites,safeInvitePath,sortInvites,classifyAlerts,comparison,csvText,downloadCsv,
    normalizedSettings,inviteWeight,expiredInvites,topMedia,mergeAlerts
  });
})();
