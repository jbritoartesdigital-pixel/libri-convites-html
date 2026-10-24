# Antonella | Mídias para enviar nesta pasta `img/`

**Ainda não publique este convite.**

| Nome do arquivo | Conteúdo esperado |
|---|---|
| `capa.png` ou `capa.webp` | Capa de entrada aprovada, vertical 9:16 |
| `final.png` ou `final.webp` | Card Final com os dois personagens inseridos, vertical 9:16 |
| `presentes.png` ou `presentes.webp` | Arte de sugestões de presentes, vertical 9:16 |
| `preview-otimizada.jpg` | Prévia horizontal 16:9 para WhatsApp, **JPG exato** |
| `abertura.mp4` | Vídeo completo dos sete clipes, vertical 9:16 |
| `musica.mp3` | Música escolhida e autorizada para uso |
| `local.jpg` / `local.png` | Foto **real** do espaço, se disponível |

A capa, o Card Final, os presentes e a foto do local aceitam JPG, JPEG, PNG, WEBP ou AVIF, pois o motor encontra a extensão automaticamente. Não use nomes como `final (1).png`.

Vídeo e música precisam dos **nomes exatos**. O código já está configurado para servir tudo desta pasta, no mesmo site, sem depender de outro host.

**Antes de publicar:** escolher a música, confirmar o destino de confirmação de presença (não usar automaticamente o telefone comercial da mãe), conferir o endereço do local e testar os três hotspots. Os hotspots foram medidos sobre o Card Final base de 941 × 1672 px e devem ser revisados se a arte final composta alterar os botões.

**Atenção ao tamanho do vídeo:** o upload pelo navegador no GitHub e os assets do Cloudflare Pages têm limite de **25 MiB por arquivo**. Se `abertura.mp4` passar desse tamanho, não envie para esta pasta: hospede o vídeo no R2 (`midia.libriconvites.com.br`) e ajuste `hostMidia`/`videoArquivo` no `config.json` antes do deploy. Não use Git LFS como substituto automático de um asset publicado.
