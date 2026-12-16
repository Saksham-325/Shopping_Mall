import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'shopping_mall.settings')
django.setup()

from django.conf import settings
from PIL import Image
from shopping_app.models import Category, Product

CELL = 256
COLS = 6
ROWS = 6

atlas_dir = os.path.join(settings.MEDIA_ROOT, 'atlas')
os.makedirs(atlas_dir, exist_ok=True)

for category in Category.objects.all():
    products = list(
        Product.objects.filter(category=category).order_by('id')[:36]
    )
    if not products:
        continue

    sheet = Image.new('RGB', (COLS * CELL, ROWS * CELL), (255, 255, 255))
    for index, product in enumerate(products):
        if not product.image:
            continue
        path = os.path.join(settings.MEDIA_ROOT, product.image.name)
        label = Image.open(path).convert('RGB').resize((CELL, CELL))
        col = index % COLS
        row = index // COLS
        sheet.paste(label, (col * CELL, row * CELL))

    file_name = category.name.lower().replace(' ', '-') + '.webp'
    sheet.save(os.path.join(atlas_dir, file_name), 'WEBP', quality=75)
    print(category.name, '->', file_name, f'({len(products)} labels)')

print('Atlas sheets ready in media/atlas/')
