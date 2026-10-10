/* Painel de investigação: dados agregados, sem informações pessoais. */
(function(){
  'use strict';
  const number=value=>{const n=Number(value);return Number.isFinite(n)&&n>0?n:0;};
  function thresholdLevel(mb,settings){
    const value=number(mb),alert=number(settings?.alertMb)||20,critical=number(settings?.criticalMb)||35;
    return value>critical?'Muito pesado':value>alert?'Pesado':value>8?'Moderado':'Leve';
  }
  function mediaByInvite(invite){
    const media=Array.isArray(invite?.media)?invite.media:[];
    return media.filter(item=>typeof item?.path==='string' &&
      /^\/[a-z0-9][a-z0-9-]{0,119}\/[a-z0-9_\-./]{1,250}\.(?:mp4|webm|mov|m4v|mp3|m4a|aac|ogg|wav|png|jpg|jpeg|webp|avif|gif|svg|pdf)$/i.test(item.path)
      && !item.path.includes('..'))
      .sort((a,b)=>number(b.bytes)-number(a.bytes)).slice(0,6)
      .map(item=>({path:item.path,bytes:number(item.bytes),requests:number(item.requests)}));
  }
  function pastEvents(invites,dates,today){
    const date=typeof today==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(today)
      ?today:new Date().toISOString().slice(0,10);
    const results=[];
    for(const invite of Array.isArray(invites)?invites:[]){
      const slug=String(invite?.slug||String(invite?.path||'').split('/')[1]||'');
      const planned=dates?.[slug];
      if(typeof planned!=='string'||!/^20\d\d-\d\d-\d\d$/.test(planned)||planned>=date)continue;
      if(number(invite?.visits)<=0)continue;
      results.push({slug,title:String(invite.title||slug),date:planned,visits:number(invite.visits),bytes:number(invite.bytes),path:String(invite.path||'')});
    }
    return results.sort((a,b)=>b.bytes-a.bytes).slice(0,30);
  }
  function spikes7d(response){
    return (Array.isArray(response?.highlights?.spikes)?response.highlights.spikes:[])
      .filter(item=>number(item.visits)>=10&&number(item.multiple)>=1.8)
      .slice(0,5).map(item=>({slug:item.slug,title:String(item.title||item.slug),
        path:String(item.path||''),visits:number(item.visits),multiple:number(item.multiple),date:item.date}));
  }
  function settingsValid(input){
    const a=Number(input?.alertMb),b=Number(input?.criticalMb);
    return Number.isFinite(a)&&a>=1&&a<=200&&Number.isFinite(b)&&b>a&&b<=500;
  }
  window.LibriPerformanceInsights=Object.freeze({
    thresholdLevel,mediaByInvite,pastEvents,spikes7d,settingsValid
  });
})();
