"""
generate_icons.py
-----------------
Generates all PWA icon sizes for MatTracker.
Dark background (#0a0a0f) with mint-green "MT" initials (#00e5a0).

Output:
  public/icons/icon-192.png       (192x192, maskable)
  public/icons/icon-512.png       (512x512, maskable)
  public/icons/apple-touch-icon.png (180x180)

Usage:
  pip install Pillow
  python scripts/generate_icons.py
"""

import os
from PIL import Image, ImageDraw, ImageFont

BG_COLOR   = (10,  10,  15)   # #0a0a0f — app dark background
TEXT_COLOR = (0,   229, 160)   # #00e5a0 — accent-mint

SIZES = {
    "icon-192.png":          192,
    "icon-512.png":          512,
    "apple-touch-icon.png":  180,
}

OUT_DIR = os.path.join(os.path.dirname(__file__), "..", "public", "icons")


def make_icon(size: int) -> Image.Image:
    img  = Image.new("RGBA", (size, size), BG_COLOR + (255,))
    draw = ImageDraw.Draw(img)

    # Rounded-rect mask for the maskable safe area
    radius = size // 8
    draw.rounded_rectangle([0, 0, size - 1, size - 1], radius=radius, fill=BG_COLOR + (255,))

    # Try to load a bold system font; fall back to PIL default
    font_size = int(size * 0.38)
    font = None
    for path in [
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        "/System/Library/Fonts/Helvetica.ttc",
        "C:/Windows/Fonts/arialbd.ttf",
        "C:/Windows/Fonts/calibrib.ttf",
    ]:
        if os.path.exists(path):
            try:
                font = ImageFont.truetype(path, font_size)
                break
            except Exception:
                pass

    if font is None:
        font = ImageFont.load_default()

    text = "MT"
    bbox = draw.textbbox((0, 0), text, font=font)
    tw   = bbox[2] - bbox[0]
    th   = bbox[3] - bbox[1]
    x    = (size - tw) / 2 - bbox[0]
    y    = (size - th) / 2 - bbox[1]
    draw.text((x, y), text, fill=TEXT_COLOR, font=font)

    return img


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    for filename, size in SIZES.items():
        img  = make_icon(size)
        path = os.path.join(OUT_DIR, filename)
        img.save(path, "PNG")
        print(f"  {filename} ({size}x{size}) -> {path}")
    print("\nIcons generated.")


if __name__ == "__main__":
    main()
