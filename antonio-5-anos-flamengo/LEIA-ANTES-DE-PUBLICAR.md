# Antonio • LIBRI-1026 | Entrega técnica

**Produto:** Cinematográfico Interativo, duas cenas.
**Pasta:** `antonio-5-anos-flamengo/`
**URL prevista:** https://libriconvites.com.br/antonio-5-anos-flamengo/
**Motor:** Libri Web Cinematográfico, index V1.7 e config V1.9.
**Publicação:** somente via GitHub Actions > Publicar Libri Convites > Run workflow, após inclusão na main.

## Arquivos de imagens

Os seguintes arquivos foram encontrados e conferidos visualmente na branch de preparação:
- `imagens/capa.jpg`: abertura com envelope fechado.
- `imagens/final.jpg`: Card Final revisado, com três botões.
- `imagens/presentes.jpg`: três categorias aprovadas.
- `imagens/preview.jpg`: composição própria 16:9 e CTA de abertura.

O workflow manual criará `imagens/preview-otimizada.jpg` ao publicar. A arte original permanece intacta.

## Mídia externa

O index espera buscar `abertura.mp4` e `musica.mp3` em:
`https://midia.libriconvites.com.br/antonio-5-anos-flamengo/`

A cliente informou que o Cloudflare está certo, mas este ambiente não conseguiu confirmar HTTP 200 para os arquivos de mídia. **Testar os dois URLs, playback e áudio antes de compartilhar o convite.** Música escolhida: hino oficial do Flamengo; conferir direitos de uso da gravação.

## Links e interações

- **WhatsApp de confirmação:** número `5533999685279`, confirmado pela cliente.
- **Mensagem:** Olá! Quero confirmar presença no aniversário de 5 anos do Antonio, dia 01/11/2026, às 17h.
- **Google Maps:** https://maps.app.goo.gl/d4dm16EeF1PMhdJS9 (link do pin fornecido diretamente pela cliente).
- **Waze:** URL padrão de pesquisa pelo nome/endereço; **não** possui coordenadas validadas e pode requerer escolha do destino no app. Não afirmar que é rota exata.
- **Uber:** deep link por nome/endereço textual, sem coordenadas; confirmar destino antes de solicitar corrida.
- **Localização:** Minha casa sítio do Brito, BR-367, próximo à Palavra da Vida.
- **Presentes:** roupas 4 e 6, calçados 26, brinquedos. Pix desativado.
- **Hotspots:** área de localização, confirmação e presentes medida sobre o Card Final revisado; testar em celular.

## Antes de distribuir o link

1. Integrar este convite na branch main com commit sem conflitos.
2. Executar a publicação manual, sem ativar push-trigger.
3. Confirmar HTTP 200 para capa, final, presentes, preview, vídeo e música.
4. Conferir “Pular abertura” desde o começo real do vídeo por 7 s e depois fade-out.
5. Testar três hotspots, pop-ups, Maps, Waze (busca), Uber (destino) e WhatsApp.
6. Testar vídeo e som em Android e iOS.
7. Confirmar OG de compartilhamento e `preview-otimizada.jpg`.
8. Conferir direito de uso da gravação musical.

Esta documentação registra verificações e ressalvas. Não significa que o convite esteja publicado.
