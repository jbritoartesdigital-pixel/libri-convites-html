# Libri Convites | Central Comercial (staging)

Página independente de apresentação, com três botões em arte única, glow suave, modais sem título, autoplay por gesto, botão de fechar, próximo vídeo e seletor de modelos.

**Branch de preparação**: sem deploy automático. Não modificar convites já publicados, Libri Pedidos, RSVP, Moments, D1 ou pagamentos.

## Arquivos obrigatórios no R2
No bucket existente `librivideos`, dentro de `central-comercial/`:
- `lv_0_20261011214938.mp4`: Vídeo 1 McQueen, Modelos e valores
- `lv_0_20261011221337.mp4`: Vídeo 2 Mickey, Como encomendar
- `lv_0_20261011224331.mp4`: Vídeo 3 Elsa, Adicionais
- `arte-central-libri.webp`: arte visual 9:16 aprovada (disponível no pacote ZIP entregue no chat)

Não renomear os três MP4. Não armazenar vídeos no GitHub.

A página aponta para `https://midia.libriconvites.com.br/central-comercial/`. Confirmar que este endereço HTTPS realmente serve os quatro arquivos antes da publicação.

## Segurança e divulgação
Links de produtos são os slugs existentes do Libri Pedidos V2. Adicionais ficam dentro da configuração do convite; não há rota avulsa inventada. Não publicar até testar áudio por gesto, reprodução em celular, navegação, fechamento, links, acessibilidade e ausência de cortes na arte. Prefers-reduced-motion desliga o pulso dos botões.

## Arquivos
`index.html`, `styles.css`, `app.js`, `config.js`, `README.md`.

A arte aprovada não é gerada nem modificada neste repositório: referenciar o arquivo WebP no R2 após enviá-lo.
## Preview e metatags sociais
- `preview-central-libri.jpg`: imagem OG/Twitter em 1200 × 630 (referência HTTPS: `https://midia.libriconvites.com.br/central-comercial/preview-central-libri.jpg`).
- `preview-central-libri.webp`: segunda versão em 1200 × 630, otimizada.
- `index.html` possui `og:title`, `og:description`, `og:image`, dimensões, `og:locale`, `og:site_name` e `twitter:card=summary_large_image`.
- Enviar ao R2 os dois previews; URL OG só funcionará após o JPG estar público. O preview JPG e a arte vertical são arquivos diferentes.
- Antes de publicar, validar a imagem social no compartilhamento real do link final; adicionar `og:url` e canonical quando o domínio/slug público estiver confirmado.

## Vídeos comprimidos
Os três MP4 mantêm nomes originais, H.264/AAC, 720 × 1280, 30fps, faststart. Tamanhos aproximados: McQueen 23,9 MB; Mickey 23,5 MB; Elsa 21,2 MB. Validados codec, resolução, duração, canais de áudio e decodificação do final dos três. Os vídeos NÃO estão neste repositório.
