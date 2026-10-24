/** Cloudflare Worker dedicado aos presentes de Bárbara e Luiz.
 * Bindings: DB (D1), ADMIN_TOKEN (secret), ALLOWED_ORIGIN (optional, exact origin).
 */
function json(body,status=200,origin='*'){
 return new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','Access-Control-Allow-Origin':origin,'Vary':'Origin','X-Content-Type-Options':'nosniff'}});
}
function getOrigin(request,env){const origin=request.headers.get('Origin');return env.ALLOWED_ORIGIN||'*'}
const clean=(v,n=120)=>typeof v==='string'?v.trim().slice(0,n+1):'';
async function parseJson(req){if(Number(req.headers.get('content-length')||0)>12000)throw Error('Dados muito grandes.');return await req.json()}
function adminAllowed(req,env){return !!env.ADMIN_TOKEN&&req.headers.get('Authorization')==='Bearer '+env.ADMIN_TOKEN}
export default {async fetch(req,env){
 const origin=getOrigin(req,env),reqOrigin=req.headers.get('Origin');
 const common={'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type, Authorization','Access-Control-Max-Age':'600','Vary':'Origin'};
 if(env.ALLOWED_ORIGIN && reqOrigin && reqOrigin!==env.ALLOWED_ORIGIN) return json({erro:'Origem não autorizada.'},403,origin);
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers:common});
 const path=new URL(req.url).pathname.replace(/\/$/,'');
 if(!env.DB)return json({erro:'Banco não configurado.'},503,origin);
 try{
   if(path==='/presentes'&&req.method==='GET'){
     const q=await env.DB.prepare('SELECT id, nome, observacao FROM cha_barbara_luiz_presentes WHERE reservado_por IS NULL ORDER BY id ASC').all();
     return json({itens:q.results||[]},200,origin);
   }
   if(path==='/presentes/reservar'&&req.method==='POST'){
     const body=await parseJson(req),id=Number(body.id),nome=clean(body.nome,100);
     if(!Number.isSafeInteger(id)||id<=0||nome.length<2||nome.length>100)return json({erro:'Informe um presente e seu nome.'},400,origin);
     const result=await env.DB.prepare('UPDATE cha_barbara_luiz_presentes SET reservado_por=?, reservado_em=CURRENT_TIMESTAMP WHERE id=? AND reservado_por IS NULL').bind(nome,id).run();
     if(!result.meta||result.meta.changes!==1)return json({erro:'Esse presente já foi escolhido.'},409,origin);
     return json({ok:true},200,origin);
   }
   if(path.startsWith('/admin/')){
     if(!adminAllowed(req,env))return json({erro:'Acesso administrativo não autorizado.'},401,origin);
     if(path==='/admin/presentes'&&req.method==='GET'){
       const q=await env.DB.prepare('SELECT id, nome, observacao, reservado_por, reservado_em FROM cha_barbara_luiz_presentes ORDER BY id ASC').all();
       return json({itens:q.results||[]},200,origin);
     }
     if(path==='/admin/presentes'&&req.method==='POST'){
       const body=await parseJson(req),itens=body.itens;
       if(!Array.isArray(itens)||itens.length<1||itens.length>60)return json({erro:'Envie de 1 a 60 presentes.'},400,origin);
       const cleaned=itens.map(x=>clean(x));
       if(cleaned.some(x=>!x||x.length>120))return json({erro:'Nome de presente inválido.'},400,origin);
       await env.DB.batch(cleaned.map(nome=>env.DB.prepare('INSERT INTO cha_barbara_luiz_presentes(nome, observacao) VALUES (?,?)').bind(nome,'')));
       return json({ok:true,adicionados:cleaned.length},200,origin);
     }
     if(path==='/admin/presentes/acao'&&req.method==='POST'){
       const b=await parseJson(req),id=Number(b.id);
       if(!Number.isSafeInteger(id)||id<=0)return json({erro:'Item inválido.'},400,origin);
       if(b.acao==='liberar'){
         const r=await env.DB.prepare('UPDATE cha_barbara_luiz_presentes SET reservado_por=NULL, reservado_em=NULL WHERE id=?').bind(id).run();
         return json({ok:!!r.meta?.changes},200,origin);
       }
       if(b.acao==='excluir'){
         const r=await env.DB.prepare('DELETE FROM cha_barbara_luiz_presentes WHERE id=?').bind(id).run();
         return json({ok:!!r.meta?.changes},200,origin);
       }
       return json({erro:'Ação inválida.'},400,origin);
     }
   }
   return json({erro:'Rota inexistente.'},404,origin);
 }catch(err){console.error('Erro na lista',err);return json({erro:'Não foi possível concluir a solicitação.'},500,origin)}
}};
