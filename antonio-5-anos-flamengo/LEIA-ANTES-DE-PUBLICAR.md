# Antonio • LIBRI-1026 | Pré-montagem (NÃO PUBLICAR)

**Produto:** Cinematográfico Interativo, duas cenas.
**Pasta:** `antonio-5-anos-flamengo/`
**URL prevista (ainda sem publicação):** https://libriconvites.com.br/antonio-5-anos-flamengo/

Motor oficial Libri Web Cinematográfico: index V1.7 e config V1.9, sem refatoração.

## Enviar para imagens/
- `capa.jpg` (ou png/webp): abertura com envelope fechado
- `final.jpg` (ou png/webp): Card Final **atualizado com 3 botões**. Hotspots calibrados provisoriamente sobre arte 866×1536, conferir ao trocar arquivo.
- `presentes.jpg` (ou png/webp): confirmar arte criada e legibilidade
- `preview.png` (ou jpg/jpeg): Preview horizontal 16:9 original, com “Clique para abrir”. Ainda não confirmada neste chat. Workflow manual gera `preview-otimizada.jpg`.
- `local.jpg` apenas se houver foto REAL do lugar. Campo de foto vazio até confirmação.

## Mídia
O motor carrega `abertura.mp4` e `musica.mp3` em:
`https://midia.libriconvites.com.br/antonio-5-anos-flamengo/`
**Não basta colocá-los no GitHub** sem mudar o host e testar. Música escolhida: hino oficial do Flamengo, verificar direito de uso.

## Validações pendentes antes da publicação
1. **Confirmação:** WhatsApp do cadastro utilizado provisoriamente, validar com família; se for Libri RSVP, adequar implementação real.
2. **Localização:** BR-367, próximo à Palavra da Vida. Faltam cidade/UF e pin validado: `linkMapa` e `linkWaze` vazios. Não publicar assim; verificar também destino Uber.
3. **Hotspots:** Ver Localização, Confirmação e Presentes, medidos sobre arte enviada; testar sobre `imagens/final` definitivo.
4. **Mídias:** vídeo, trilha, capa, final, presentes e preview ainda não enviados à pasta de produção.
5. **Preview 16:9:** não substituí-la por crop automático do Card Final.
6. **Foto do local:** apenas fotografia real quando fornecida; nenhuma imagem inventada.
7. **Sem Pix:** botão Pix desabilitado (hotspot com tamanho zero).
8. **Áudio:** inicioMusica=0.2 (offset interno), atrasoMusica=0, volumeMusica=0.5; Pular visível no primeiro frame real por 7s.
9. **Cache e testes:** ajustar versões após mídia final e testar em celular, 3 botões, pop-ups, Maps/Waze/Uber, áudio, fallback, CTA e metatags.

**Fluxo seguro:** concluir arquivos nesta branch, integrar à main após auditoria e executar `Publicar Libri Convites` somente quando autorizado. Esta preparação NÃO publica.
