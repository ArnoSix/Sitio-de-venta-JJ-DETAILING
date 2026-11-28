"""
Prepara la foto de un producto para la tienda:
  1. Quita el fondo con IA (rembg, modelo isnet-general-use).
  2. Pone el producto sobre el fondo de estudio oscuro de la marca,
     con sombra y reflejo en el piso.
  3. Guarda assets/img/productos/<id>.webp (800×1000) y <id>-400.webp (celular).

Uso (una vez):   python3 -m venv .venv && .venv/bin/pip install "rembg[cpu]==2.0.80"
Por foto:        .venv/bin/python tools/fotos/procesar_foto.py foto.jpg rose-foam-1l

<id> debe coincidir con el id del producto en src/data/products.js.
"""
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageOps
from rembg import new_session, remove

ANCHO, ALTO = 800, 1000
DESTINO = os.path.join(os.path.dirname(__file__), "..", "..", "assets", "img", "productos")


def recortar(foto):
    im = ImageOps.exif_transpose(Image.open(foto)).convert("RGB")
    prod = remove(im, session=new_session("isnet-general-use"), post_process_mask=True).convert("RGBA")
    alfa = prod.getchannel("A").point(lambda v: 0 if v < 24 else v)
    prod.putalpha(alfa)
    return prod.crop(alfa.point(lambda v: 255 if v > 40 else 0).getbbox())


def escenario():
    """Degradado oscuro con un foco violeta tenue detrás del producto."""
    y = np.linspace(0, 1, ALTO)[:, None]
    x = np.linspace(-1, 1, ANCHO)[None, :]
    base = np.array([24, 21, 29]) * (1 - y[..., None] * .45) + np.array([12, 11, 15]) * (y[..., None] * .45)
    foco = np.clip(1 - np.sqrt(x ** 2 + ((y - .45) * 1.6) ** 2), 0, 1)[..., None] ** 2
    return Image.fromarray(np.clip(base + foco * np.array([38, 22, 46]), 0, 255).astype(np.uint8)).convert("RGBA")


def componer(prod):
    escala = min(ANCHO * .70 / prod.width, ALTO * .74 / prod.height)
    prod = prod.resize((round(prod.width * escala), round(prod.height * escala)), Image.LANCZOS)
    fondo = escenario()
    x, y = (ANCHO - prod.width) // 2, int(ALTO * .86) - prod.height
    # sombra de piso
    sombra = Image.new("L", (ANCHO, ALTO), 0)
    ImageDraw.Draw(sombra).ellipse([x + prod.width * .08, y + prod.height - 14, x + prod.width * .92, y + prod.height + 18], fill=170)
    fondo = Image.composite(Image.new("RGBA", (ANCHO, ALTO), (0, 0, 0, 255)), fondo, sombra.filter(ImageFilter.GaussianBlur(14)))
    # reflejo tenue
    reflejo = ImageOps.flip(prod).crop((0, 0, prod.width, min(prod.height, 160)))
    desvanecer = ImageOps.flip(Image.linear_gradient("L").resize(reflejo.size).point(lambda v: int(v * .18)))
    a = np.asarray(reflejo.getchannel("A")).astype(int) * np.asarray(desvanecer) // 255
    reflejo.putalpha(Image.fromarray(a.astype(np.uint8)))
    fondo.alpha_composite(reflejo, (x, y + prod.height + 2))
    fondo.alpha_composite(prod, (x, y))
    return fondo.convert("RGB")


def main():
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    foto, pid = sys.argv[1], sys.argv[2]
    final = componer(recortar(foto))
    os.makedirs(DESTINO, exist_ok=True)
    final.save(os.path.join(DESTINO, f"{pid}.webp"), "WEBP", quality=82, method=6)
    final.resize((ANCHO // 2, ALTO // 2), Image.LANCZOS).save(os.path.join(DESTINO, f"{pid}-400.webp"), "WEBP", quality=80, method=6)
    print(f"Listo: assets/img/productos/{pid}.webp")


if __name__ == "__main__":
    main()
