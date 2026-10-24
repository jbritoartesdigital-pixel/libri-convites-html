#!/usr/bin/env python3
"""Prepara as imagens do chá de Bárbara e Luiz antes do deploy manual.
Não modifica imagens originais nem arquivos de outros convites.
"""
from pathlib import Path
from shutil import copy2
from PIL import Image, ImageOps

BASE = Path(__file__).resolve().parent.parent / "chadecasanovabarbaraeluiz"
IMAGENS = BASE / "imagens"
EXTS = (".png", ".jpg", ".jpeg", ".webp")

def encontrar(nome, pastas=(BASE, IMAGENS)):
    for pasta in pastas:
        for ext in EXTS:
            candidato = pasta / f"{nome}{ext}"
            if candidato.is_file():
                return candidato
    return None

def preparar_preview():
    originais = [p for p in IMAGENS.glob("preview.*") if p.suffix.lower() in (".png", ".jpg", ".jpeg")] if IMAGENS.exists() else []
    if originais:
        print(f"Prévia já no padrão: {originais[0]}")
        return
    # Aceita preview.png/jpg/jpeg/webp na raiz OU em imagens/.
    original = encontrar("preview", (BASE, IMAGENS))
    if not original:
        print("Prévia não enviada ainda. Nenhuma alteração.")
        return
    IMAGENS.mkdir(parents=True, exist_ok=True)
    if original.suffix.lower() == ".webp":
        with Image.open(original) as im:
            rgb = ImageOps.exif_transpose(im).convert("RGB")
            destino = IMAGENS / "preview.jpg"
            rgb.save(destino, "JPEG", quality=92, optimize=True)
    else:
        destino = IMAGENS / original.name
        copy2(original, destino)
    print(f"Prévia preparada para otimizador padrão: {destino}")

def preparar_capa():
    original = encontrar("capa")
    if not original:
        print("Capa não enviada ainda. Nenhuma alteração.")
        return
    destino = BASE / "capa-otimizada.webp"
    with Image.open(original) as entrada:
        imagem = ImageOps.exif_transpose(entrada)
        if imagem.mode in ("RGBA", "LA"):
            fundo = Image.new("RGB", imagem.size, (248, 244, 237))
            mascara = imagem.getchannel("A") if imagem.mode == "RGBA" else imagem.convert("RGBA").getchannel("A")
            fundo.paste(imagem.convert("RGBA"), (0,0), mascara)
            imagem = fundo
        else:
            imagem = imagem.convert("RGB")
        imagem.thumbnail((1300, 2300), Image.Resampling.LANCZOS)
        melhor = None
        for qualidade in (90, 84, 78, 72, 66):
            imagem.save(destino, "WEBP", quality=qualidade, method=6)
            melhor = qualidade
            if destino.stat().st_size <= 600 * 1024:
                break
        print(f"Capa WebP otimizada: {destino} ({destino.stat().st_size//1024} KB, qualidade {melhor})")

if __name__ == "__main__":
    preparar_preview()
    preparar_capa()
