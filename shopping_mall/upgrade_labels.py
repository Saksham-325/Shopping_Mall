import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'shopping_mall.settings')
django.setup()

from django.conf import settings
from PIL import Image, ImageDraw, ImageFont
from shopping_app.models import Product


def hex_to_rgb(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def shade(rgb, factor):
    return tuple(max(0, min(255, int(c * factor))) for c in rgb)


def make_label(name, category, color, price, index, save_path):
    size = 256
    base = hex_to_rgb(color)
    # vary shade per product so boxes look different
    factor = 0.75 + (index % 5) * 0.12
    bg = shade(base, factor)
    img = Image.new('RGB', (size, size), bg)
    draw = ImageDraw.Draw(img)

    # white centre card
    draw.rounded_rectangle([18, 58, size - 18, size - 58], radius=18, fill='white')

    try:
        font_big = ImageFont.truetype('arialbd.ttf', 30)
        font_mid = ImageFont.truetype('arialbd.ttf', 19)
        font_small = ImageFont.truetype('arialbd.ttf', 17)
    except OSError:
        font_big = font_mid = font_small = ImageFont.load_default()

    draw.text((size // 2, 30), category.upper(), fill='white',
              font=font_mid, anchor='mm')

    words = name.split()
    lines, line = [], ''
    for w in words:
        if len(line + ' ' + w) <= 12:
            line = (line + ' ' + w).strip()
        else:
            lines.append(line)
            line = w
    lines.append(line)
    y = size // 2 - (len(lines) - 1) * 20
    for text_line in lines:
        draw.text((size // 2, y), text_line, fill=(15, 30, 61),
                  font=font_big, anchor='mm')
        y += 40

    # price badge
    draw.ellipse([size - 78, 66, size - 14, 130], fill=(39, 174, 96))
    draw.text((size - 46, 88), 'Rs.', fill='white', font=font_small, anchor='mm')
    draw.text((size - 46, 110), str(price), fill='white', font=font_small, anchor='mm')

    draw.text((size // 2, size - 30), 'SAKSHAM 3D MALL', fill='white',
              font=font_small, anchor='mm')

    img.save(save_path, 'WEBP', quality=70)


products = Product.objects.select_related('category').all()
for index, p in enumerate(products):
    if not p.image:
        continue
    path = os.path.join(settings.MEDIA_ROOT, p.image.name)
    category = p.category.name if p.category else 'General'
    make_label(p.name, category, p.color, p.price, index, path)

print('Upgraded labels:', products.count())
