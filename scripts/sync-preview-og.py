#!/usr/bin/env python3
"""Libri: sincroniza preview otimizado JPG com tags OG/Twitter no deploy.

A imagem original permanece intocada. Metatags de imagens personalizadas
(capa, artwork, dominio externo) sao preservadas.
"""
from __future__ import annotations

import hashlib
import re
from pathlib import Path
from urllib.parse import urljoin, urlparse, unquote

TAG_RE = re.compile(r"<meta\b[^>]*>", re.IGNORECASE)
PREVIEW_RE = re.compile(r"^preview(?:-otimizada)?\.(?:png|jpe?g|webp)$", re.I)
SOURCE_RE = re.compile(r"^preview\.(?:png|jpe?g|webp)$", re.I)
ATTR_RE = r"\b{}\s*=\s*([\"'])(.*?)\1"
OPTIMIZED = "preview-otimizada.jpg"


def attribute(tag: str, name: str) -> str | None:
    found = re.search(ATTR_RE.format(re.escape(name)), tag, re.I)
    return found.group(2) if found else None


def meta_kind(tag: str) -> str:
    return (attribute(tag, "property") or attribute(tag, "name") or "").lower()


def meta_content(html: str, key: str) -> str | None:
    for found in TAG_RE.finditer(html):
        tag = found.group()
        if meta_kind(tag) == key:
            return attribute(tag, "content")
    return None


def set_meta(html: str, key: str, value: str) -> str:
    matched = False
    content_pattern = re.compile(r"\bcontent\s*=\s*([\"'])(.*?)\1", re.I)

    def replace(match: re.Match) -> str:
        nonlocal matched
        tag = match.group()
        if matched or meta_kind(tag) != key:
            return tag
        matched = True
        if content_pattern.search(tag):
            return content_pattern.sub(
                lambda part: 'content=' + part.group(1) + value + part.group(1),
                tag, count=1
            )
        return tag.rstrip(" >") + ' content="' + value + '">'

    html = TAG_RE.sub(replace, html)
    if matched:
        return html
    if not re.search(r"</head\s*>", html, re.I):
        raise ValueError("HTML sem </head>")
    kind = "property" if key.startswith("og:") else "name"
    tag = '<meta ' + kind + '="' + key + '" content="' + value + '">'
    return re.sub(r"</head\s*>", lambda _: tag + "\n</head>", html, count=1, flags=re.I)


def own_preview(reference: str | None, slug: str) -> bool:
    if not reference:
        return False
    parsed = urlparse(urljoin(
        "https://libriconvites.com.br/" + slug + "/", reference
    ))
    if parsed.hostname not in ("libriconvites.com.br", "www.libriconvites.com.br"):
        return False
    parts = [unquote(part) for part in parsed.path.split("/") if part]
    return (
        len(parts) == 3 and parts[0] == slug
        and parts[1] == "imagens" and bool(PREVIEW_RE.fullmatch(parts[2]))
    )


def synchronize_html(html: str, slug: str, image_hash: str) -> tuple[str, str]:
    og = meta_content(html, "og:image")
    twitter = meta_content(html, "twitter:image")
    if og and not own_preview(og, slug):
        return html, "custom-og"
    if not og and twitter and not own_preview(twitter, slug):
        return html, "custom-twitter"

    url = ("https://libriconvites.com.br/" + slug +
           "/imagens/" + OPTIMIZED + "?v=" + image_hash)
    updated = set_meta(html, "og:image", url)
    updated = set_meta(updated, "og:image:type", "image/jpeg")
    if not twitter or own_preview(twitter, slug):
        updated = set_meta(updated, "twitter:image", url)
    secure = meta_content(updated, "og:image:secure_url")
    if secure and own_preview(secure, slug):
        updated = set_meta(updated, "og:image:secure_url", url)
    return updated, "ok"


def synchronize(root: Path) -> dict[str, int]:
    summary = dict(scanned=0, updated=0, already_correct=0, preserved_custom=0)
    for folder in sorted(root.iterdir()):
        if not folder.is_dir() or folder.name.startswith("."):
            continue
        img_dir = folder / "imagens"
        jpeg = img_dir / OPTIMIZED
        index = folder / "index.html"
        if not jpeg.is_file() or not index.is_file():
            continue
        originals = [item for item in img_dir.iterdir()
                     if item.is_file() and SOURCE_RE.fullmatch(item.name)]
        if len(originals) > 1:
            raise ValueError(
                f"{folder.name}: previews de origem duplicadas: "
                + ", ".join(item.name for item in originals)
            )
        summary["scanned"] += 1
        data = jpeg.read_bytes()
        if not data.startswith(bytes([255, 216, 255])):
            raise ValueError(f"{jpeg}: nao e um JPEG valido")
        digest = hashlib.sha256(data).hexdigest()[:12]
        before = index.read_text(encoding="utf-8")
        after, state = synchronize_html(before, folder.name, digest)
        if state.startswith("custom"):
            summary["preserved_custom"] += 1
            print(f"[OG] Preservado preview especifico: {folder.name}")
            continue
        if after != before:
            index.write_text(after, encoding="utf-8")
            summary["updated"] += 1
            print(f"[OG] Sincronizado: {folder.name}")
        else:
            summary["already_correct"] += 1
        expected = ("https://libriconvites.com.br/" + folder.name
                    + "/imagens/" + OPTIMIZED + "?v=" + digest)
        if meta_content(after, "og:image") != expected:
            raise RuntimeError(f"{folder.name}: og:image incorreto")
        if meta_content(after, "og:image:type") != "image/jpeg":
            raise RuntimeError(f"{folder.name}: og:image:type incorreto")
    print("[OG] Resultado:", summary)
    return summary


if __name__ == "__main__":
    synchronize(Path("."))
