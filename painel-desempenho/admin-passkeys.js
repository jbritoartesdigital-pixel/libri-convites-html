// WebAuthn usa a digital, o rosto ou o PIN do próprio dispositivo.
function b64decode(value){
  const raw=atob(String(value).replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-String(value).length%4)%4));
  return Uint8Array.from(raw,c=>c.charCodeAt(0));
}
function b64encode(bytes){
  if(!bytes)return null;
  let binary='';for(const value of new Uint8Array(bytes))binary+=String.fromCharCode(value);
  return btoa(binary).replace(/\+/g,'-').replace(/\//g,'_').replace(/=/g,'');
}
async function request(path,data){
  const response=await fetch(path,{method:'POST',credentials:'same-origin',
    headers:{'content-type':'application/json'},body:JSON.stringify(data)});
  const payload=await response.json();
  if(!response.ok)throw new Error(payload.error||payload.message||'Não foi possível validar a digital.');
  return payload;
}
function credentialJSON(credential){
  if(typeof credential.toJSON==='function')return credential.toJSON();
  const r=credential.response;
  const base={id:credential.id,rawId:b64encode(credential.rawId),type:'public-key',
    clientExtensionResults:credential.getClientExtensionResults?.()||{}};
  if(r.attestationObject)return {...base,response:{clientDataJSON:b64encode(r.clientDataJSON),
    attestationObject:b64encode(r.attestationObject),transports:r.getTransports?.()||[]}};
  return {...base,response:{clientDataJSON:b64encode(r.clientDataJSON),
    authenticatorData:b64encode(r.authenticatorData),signature:b64encode(r.signature),
    userHandle:b64encode(r.userHandle)}};
}
function supported(){
  if(!window.isSecureContext||!window.PublicKeyCredential||!navigator.credentials)
    throw new Error('Seu navegador ou aparelho não oferece suporte ao acesso por digital.');
}
export async function enterWithDigital(){
  supported();
  const {options,challenge_id}=await request('/api/desempenho/passkeys/login/options',{});
  const publicKey={...options,challenge:b64decode(options.challenge),
    allowCredentials:(options.allowCredentials||[]).map(x=>({...x,id:b64decode(x.id)}))};
  const credential=await navigator.credentials.get({publicKey});
  if(!credential)throw new Error('Identificação cancelada.');
  await request('/api/desempenho/passkeys/login/verify',{challenge_id,response:credentialJSON(credential)});
}
export async function enableDigital(){
  supported();
  const {options,challenge_id}=await request('/api/desempenho/passkeys/register/options',{});
  const publicKey={...options,challenge:b64decode(options.challenge),
    user:{...options.user,id:b64decode(options.user.id)},
    excludeCredentials:(options.excludeCredentials||[]).map(x=>({...x,id:b64decode(x.id)}))};
  const credential=await navigator.credentials.create({publicKey});
  if(!credential)throw new Error('Cadastro cancelado.');
  await request('/api/desempenho/passkeys/register/verify',{
    challenge_id,response:credentialJSON(credential),label:'Meu dispositivo'});
}
window.LibriDesempenhoPasskeys={enterWithDigital,enableDigital};
