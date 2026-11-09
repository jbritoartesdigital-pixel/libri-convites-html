import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,statSync,existsSync} from 'node:fs';
import {join} from 'node:path';

// Auditoria dinamica: nenhuma festa/pasta antiga fica codificada no teste.
test('audio exclusivo no iPhone para motores Libri com MP4 e MP3 simultaneos',()=>{
  const folders=readdirSync('.').filter(x=>{
    try{return statSync(x).isDirectory() && existsSync(join(x,'index.html'));}catch{return false;}
  });
  const matched=[];
  for(const slug of folders){
    const html=readFileSync(join(slug,'index.html'),'utf8');
    const familyA=/function iniciarMusicaSilenciosa\(\)/.test(html);
    const familyB=/function iniciarAudioSilencioso\(\)/.test(html);
    const familyC=/function iniciarSincronizacao\(\)/.test(html)&&/VOLUME_TECNICO\s*=\s*0\.001/.test(html);
    if(!familyA&&!familyB&&!familyC)continue;
    matched.push(slug);
    assert.match(html,/musica\.muted\s*=\s*true\s*;/,slug+': MP3 deve iniciar mutado');
    assert.match(html,/video\.muted\s*=\s*true\s*;/,slug+': MP4 deve ser silenciado no handoff');
    // Convites com controle de som intencionalmente oculto nao possuem um
    // callback de mute acionavel. Exigir esse callback neles e falso positivo.
    // Ainda exigimos MP3 inicialmente mutado, video mutado no handoff e
    // desmute explicito do MP3 quando o crossfade inicia.
    const controleOculto = /controleSom\.style\.display\s*=\s*["']none["']\s*;/.test(html);
    const controleInativo = /function alternarSom\(\)\s*\{\s*(?:\/\/[^\n]*\n\s*)*return\s*;\s*\}/.test(html);
    if (controleOculto && controleInativo) {
      assert.match(html,/musica\.muted\s*=\s*false\s*;/,slug+': MP3 deve desmutar no crossfade');
    } else {
    assert.match(html,/musica\.muted\s*=\s*!somLigado\s*;|musica\.muted\s*=\s*somMudo\s*;/,slug+': controle no card deve usar muted');
    }
    assert.doesNotMatch(html,/musica\.volume\s*=\s*0\.001\s*;/,slug+': volume tecnico nao silencia no iPhone');
    if(familyA||familyB)assert.doesNotMatch(html,/function manterSincronia\(/,slug+': nao fazer seek continuo');
    if(familyC)assert.doesNotMatch(html,/setInterval\(\(\) =>/,slug+': nao fazer seek periodico');
  }
  assert.ok(matched.length>0,'Nenhum motor audio/video encontrado para auditar');
});
