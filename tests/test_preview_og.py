"""Regressoes do workflow de previews: arquivo real, OG e Twitter."""
import importlib.util
import tempfile
import unittest
from pathlib import Path

SCRIPT = Path(__file__).resolve().parents[1] / "scripts" / "sync-preview-og.py"
SPEC = importlib.util.spec_from_file_location("libri_preview", SCRIPT)
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


class PreviewTests(unittest.TestCase):
    slug = "convite-infantil"
    base = "https://libriconvites.com.br/convite-infantil/imagens/"

    def test_different_extensions_become_same_optimized_url(self):
        html = (
            '<html><head>'
            '<meta property="og:image" content="' + self.base + 'preview.png">'
            '<meta property="og:image:type" content="image/png">'
            '<meta name="twitter:image" content="' + self.base + 'preview.webp">'
            '</head><body>Convite</body></html>'
        )
        updated, reason = MODULE.synchronize_html(html, self.slug, "abc123")
        target = self.base + "preview-otimizada.jpg?v=abc123"
        self.assertEqual(reason, "ok")
        self.assertEqual(MODULE.meta_content(updated, "og:image"), target)
        self.assertEqual(MODULE.meta_content(updated, "twitter:image"), target)
        self.assertEqual(MODULE.meta_content(updated, "og:image:type"), "image/jpeg")
        twice, _ = MODULE.synchronize_html(updated, self.slug, "abc123")
        self.assertEqual(updated, twice)

    def test_preserve_custom_og(self):
        for ref in [
            self.base + "capa.png",
            "https://midia.libriconvites.com.br/og-exclusiva.png",
            "https://libriconvites.com.br/outro/imagens/preview.png",
        ]:
            with self.subTest(ref=ref):
                html = '<html><head><meta property="og:image" content="' + ref + '"></head></html>'
                updated, status = MODULE.synchronize_html(html, self.slug, "abc123")
                self.assertEqual(updated, html)
                self.assertEqual(status, "custom-og")

    def test_add_missing_metadata_without_touching_copy(self):
        html = "<html><head><title>Aniversario especial</title></head><body>17h</body></html>"
        updated, _ = MODULE.synchronize_html(html, self.slug, "abc123")
        self.assertIn("<title>Aniversario especial</title>", updated)
        self.assertIn("<body>17h</body>", updated)
        self.assertIn("preview-otimizada.jpg?v=abc123", updated)
        self.assertEqual(MODULE.meta_content(updated, "og:image:type"), "image/jpeg")

    def test_integrated_files_keep_original_untouched(self):
        with tempfile.TemporaryDirectory() as root:
            folder = Path(root) / self.slug
            images = folder / "imagens"
            images.mkdir(parents=True)
            original = b"source-webp-kept-untouched"
            (images / "preview.webp").write_bytes(original)
            (images / "preview-otimizada.jpg").write_bytes(bytes([255, 216, 255, 0, 1]))
            (folder / "index.html").write_text(
                '<html><head><meta property="og:image" content="' +
                self.base + 'preview.png"></head></html>', encoding="utf-8"
            )
            summary = MODULE.synchronize(Path(root))
            self.assertEqual(summary["updated"], 1)
            self.assertEqual((images / "preview.webp").read_bytes(), original)
            updated = (folder / "index.html").read_text(encoding="utf-8")
            self.assertIn("preview-otimizada.jpg?v=", updated)
            summary_again = MODULE.synchronize(Path(root))
            self.assertEqual(summary_again["already_correct"], 1)

    def test_duplicate_origins_block_ambiguous_preview(self):
        with tempfile.TemporaryDirectory() as root:
            folder = Path(root) / self.slug
            images = folder / "imagens"
            images.mkdir(parents=True)
            (folder / "index.html").write_text("<html><head></head></html>")
            (images / "preview.png").write_bytes(b"one")
            (images / "preview.webp").write_bytes(b"two")
            (images / "preview-otimizada.jpg").write_bytes(bytes([255, 216, 255]))
            with self.assertRaisesRegex(ValueError, "duplicadas"):
                MODULE.synchronize(Path(root))


if __name__ == "__main__":
    unittest.main()
