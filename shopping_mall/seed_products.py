"""
Saksham 3D Mall - seed script
Creates 10 categories x 36 products = 360 products,
each with an auto-generated packaging label image.

HOW TO RUN:
1. Copy this file into your project folder (same folder as manage.py)
2. Terminal:  python seed_products.py
Safe to run again: existing products are skipped.
"""
import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'shopping_mall.settings')
django.setup()

from django.conf import settings
from PIL import Image, ImageDraw, ImageFont
from shopping_app.models import Category, Product

# category: (color, [36 product names])
CATALOG = {
    'Beverages': ('#27ae60', [
        'Cold Drink', 'Mango Juice', 'Orange Juice', 'Apple Juice', 'Lemon Soda',
        'Mineral Water', 'Energy Drink', 'Iced Tea', 'Cold Coffee', 'Milk Shake',
        'Banana Shake', 'Strawberry Shake', 'Pineapple Juice', 'Grape Juice',
        'Coconut Water', 'Green Tea', 'Black Tea', 'Masala Tea', 'Coffee Powder',
        'Hot Chocolate', 'Lassi', 'Buttermilk', 'Soy Milk', 'Almond Milk',
        'Sparkling Water', 'Ginger Ale', 'Tonic Water', 'Fruit Punch',
        'Watermelon Juice', 'Carrot Juice', 'Beetroot Juice', 'Aloe Vera Drink',
        'Herbal Drink', 'Sports Drink', 'Vitamin Water', 'Sugarcane Juice',
    ]),
    'Noodles': ('#f39c12', [
        'Chicken Noodles', 'Veg Noodles', 'Masala Noodles', 'Spicy Noodles',
        'Hakka Noodles', 'Chowmein Pack', 'Instant Ramen', 'Cup Noodles',
        'Egg Noodles', 'Garlic Noodles', 'Schezwan Noodles', 'Thai Noodles',
        'Korean Ramen', 'Cheese Noodles', 'Tomato Noodles', 'Curry Noodles',
        'Mushroom Noodles', 'Paneer Noodles', 'Seafood Noodles', 'Kimchi Ramen',
        'Miso Ramen', 'Shoyu Ramen', 'Udon Noodles', 'Soba Noodles',
        'Rice Noodles', 'Glass Noodles', 'Wheat Noodles', 'Spinach Noodles',
        'Beetroot Noodles', 'Whole Wheat Noodles', 'Family Noodle Pack',
        'Mini Noodle Pack', 'Spicy Ramen Bowl', 'Veg Ramen Bowl',
        'Chicken Ramen Bowl', 'Noodle Soup Pack',
    ]),
    'Chocolates': ('#8e44ad', [
        'Milk Chocolate', 'Dark Chocolate', 'White Chocolate', 'Hazelnut Chocolate',
        'Almond Chocolate', 'Cashew Chocolate', 'Fruit Nut Chocolate',
        'Caramel Chocolate', 'Coffee Chocolate', 'Mint Chocolate',
        'Orange Chocolate', 'Strawberry Chocolate', 'Chocolate Bar',
        'Chocolate Coins', 'Chocolate Gems', 'Choco Wafer', 'Choco Biscuit',
        'Chocolate Spread', 'Chocolate Syrup', 'Cocoa Powder', 'Choco Chips',
        'Truffle Chocolate', 'Praline Chocolate', 'Belgian Chocolate',
        'Swiss Chocolate', 'Chocolate Egg', 'Chocolate Heart',
        'Chocolate Gift Box', 'Mini Chocolates', 'Choco Roll', 'Choco Cake Bar',
        'Peanut Chocolate', 'Raisin Chocolate', 'Coconut Chocolate',
        'Chilli Chocolate', 'Sea Salt Chocolate',
    ]),
    'Snacks': ('#e74c3c', [
        'Biscuit Pack', 'Cream Biscuit', 'Glucose Biscuit', 'Digestive Biscuit',
        'Salted Crackers', 'Cheese Crackers', 'Peanut Pack', 'Roasted Almonds',
        'Cashew Nuts', 'Mixed Nuts', 'Trail Mix', 'Popcorn', 'Caramel Popcorn',
        'Cheese Popcorn', 'Namkeen Mix', 'Bhujia', 'Sev', 'Roasted Chana',
        'Masala Peanuts', 'Dry Fruits Mix', 'Raisins', 'Dates Pack',
        'Figs Pack', 'Walnuts', 'Pistachios', 'Sunflower Seeds',
        'Pumpkin Seeds', 'Flax Seeds', 'Granola Bar', 'Protein Bar',
        'Oat Bar', 'Rice Crackers', 'Corn Snacks', 'Puffed Rice',
        'Banana Chips', 'Jackfruit Chips',
    ]),
    'Ice Creams': ('#e91e63', [
        'Vanilla Ice Cream', 'Chocolate Ice Cream', 'Strawberry Ice Cream',
        'Mango Ice Cream', 'Butterscotch Ice Cream', 'Pista Ice Cream',
        'Coffee Ice Cream', 'Cookies Cream', 'Mint Choco Chip',
        'Black Currant', 'Kesar Pista', 'Kulfi', 'Malai Kulfi',
        'Mango Kulfi', 'Ice Cream Cone', 'Choco Bar', 'Orange Bar',
        'Lemon Sorbet', 'Raspberry Sorbet', 'Blueberry Ice Cream',
        'Caramel Ice Cream', 'Hazelnut Ice Cream', 'Almond Ice Cream',
        'Coconut Ice Cream', 'Lychee Ice Cream', 'Guava Ice Cream',
        'Chikoo Ice Cream', 'Tender Coconut', 'Family Ice Cream Tub',
        'Mini Ice Cream Cup', 'Ice Cream Sandwich', 'Sundae Cup',
        'Falooda Ice Cream', 'Rose Ice Cream', 'Tutti Frutti', 'Rainbow Ice Cream',
    ]),
    'Chips and Crisps': ('#2980b9', [
        'Salted Chips', 'Masala Chips', 'Sour Cream Chips', 'Cheese Chips',
        'Barbecue Chips', 'Peri Peri Chips', 'Tomato Chips', 'Onion Chips',
        'Garlic Chips', 'Chilli Chips', 'Lemon Chips', 'Mint Chips',
        'Classic Crisps', 'Wavy Crisps', 'Kettle Chips', 'Potato Sticks',
        'Corn Chips', 'Nachos', 'Cheese Nachos', 'Salsa Nachos',
        'Tortilla Chips', 'Multigrain Chips', 'Oat Chips', 'Ragi Chips',
        'Beetroot Chips', 'Sweet Potato Chips', 'Tapioca Chips',
        'Plantain Chips', 'Veggie Chips', 'Protein Chips', 'Baked Chips',
        'Party Chips Pack', 'Mini Chips Pack', 'Family Chips Pack',
        'Spicy Crisps', 'Herb Crisps',
    ]),
    'Cakes and Pastries': ('#d35400', [
        'Chocolate Cake', 'Vanilla Cake', 'Strawberry Cake', 'Black Forest Cake',
        'White Forest Cake', 'Red Velvet Cake', 'Pineapple Cake',
        'Butterscotch Cake', 'Coffee Cake', 'Fruit Cake', 'Plum Cake',
        'Marble Cake', 'Sponge Cake', 'Cupcake', 'Choco Cupcake',
        'Vanilla Cupcake', 'Blueberry Muffin', 'Choco Muffin', 'Banana Muffin',
        'Croissant', 'Choco Croissant', 'Danish Pastry', 'Cream Roll',
        'Jam Roll', 'Swiss Roll', 'Donut', 'Glazed Donut', 'Choco Donut',
        'Eclair', 'Cream Puff', 'Fruit Tart', 'Lemon Tart', 'Cheesecake',
        'Brownie', 'Walnut Brownie', 'Pastry Box',
    ]),
    'Street Food': ('#c0392b', [
        'Momo Pack', 'Veg Momo', 'Chicken Momo', 'Jhol Momo', 'Fried Momo',
        'Chowmein', 'Thukpa', 'Chatpate', 'Pani Puri Kit', 'Samosa Pack',
        'Aloo Chop', 'Pakoda Mix', 'Spring Roll', 'Burger Bun Pack',
        'Pizza Base', 'Sandwich Pack', 'Frankie Roll', 'Kathi Roll',
        'Veg Roll', 'Egg Roll', 'Chicken Roll', 'Paneer Roll',
        'French Fries', 'Peri Peri Fries', 'Cheese Fries', 'Garlic Bread',
        'Cheese Garlic Bread', 'Momos Sauce', 'Chilli Sauce', 'Tomato Ketchup',
        'Mayonnaise', 'Mint Chutney', 'Tamarind Chutney', 'Sel Roti',
        'Bara Pack', 'Yomari Pack',
    ]),
    'Home Appliances': ('#16a085', [
        'Electric Kettle', 'Mixer Grinder', 'Blender', 'Toaster',
        'Sandwich Maker', 'Rice Cooker', 'Pressure Cooker', 'Induction Cooktop',
        'Gas Stove', 'Microwave Oven', 'Air Fryer', 'Oven Toaster',
        'Refrigerator', 'Washing Machine', 'Ceiling Fan', 'Table Fan',
        'Room Heater', 'Air Cooler', 'Water Purifier', 'Vacuum Cleaner',
        'Iron Box', 'Steam Iron', 'Hair Dryer', 'Trimmer', 'Electric Shaver',
        'Juicer', 'Food Processor', 'Coffee Maker', 'Tea Maker',
        'Egg Boiler', 'Popcorn Maker', 'Dinner Set', 'Nonstick Pan',
        'Steel Pot Set', 'Knife Set', 'Cutlery Set',
    ]),
    'Body Products': ('#9b59b6', [
        'Body Lotion', 'Face Wash', 'Moisturizer', 'Sunscreen', 'Shampoo',
        'Conditioner', 'Hair Oil', 'Hair Gel', 'Hair Serum', 'Body Soap',
        'Hand Wash', 'Hand Sanitizer', 'Toothpaste', 'Toothbrush',
        'Mouthwash', 'Deodorant', 'Perfume', 'Body Spray', 'Talcum Powder',
        'Face Cream', 'Night Cream', 'Serum', 'Toner', 'Cleanser',
        'Scrub', 'Face Mask', 'Lip Balm', 'Petroleum Jelly', 'Aloe Vera Gel',
        'Coconut Oil', 'Almond Oil', 'Beard Oil', 'Shaving Cream',
        'After Shave', 'Cotton Pads', 'Wet Wipes',
    ]),
}

PRICE_BASE = {
    'Beverages': 80, 'Noodles': 60, 'Chocolates': 100, 'Snacks': 70,
    'Ice Creams': 120, 'Chips and Crisps': 50, 'Cakes and Pastries': 250,
    'Street Food': 150, 'Home Appliances': 1500, 'Body Products': 200,
}


def hex_to_rgb(hex_color):
    h = hex_color.lstrip('#')
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def make_label(name, category, color, price, save_path):
    """Draw a clean packaging label: colour band, big name, category, price badge."""
    size = 512
    img = Image.new('RGB', (size, size), (255, 255, 255))
    draw = ImageDraw.Draw(img)
    rgb = hex_to_rgb(color)

    # top colour band + bottom band
    draw.rectangle([0, 0, size, 120], fill=rgb)
    draw.rectangle([0, size - 90, size, size], fill=rgb)

    try:
        font_big = ImageFont.truetype('arialbd.ttf', 54)
        font_mid = ImageFont.truetype('arial.ttf', 34)
        font_small = ImageFont.truetype('arialbd.ttf', 30)
    except OSError:
        font_big = ImageFont.load_default()
        font_mid = font_big
        font_small = font_big

    # category text in top band
    draw.text((size // 2, 60), category.upper(), fill='white',
              font=font_mid, anchor='mm')

    # product name, wrapped by words, centre
    words = name.split()
    lines, line = [], ''
    for w in words:
        if len(line + ' ' + w) <= 14:
            line = (line + ' ' + w).strip()
        else:
            lines.append(line)
            line = w
    lines.append(line)
    y = size // 2 - (len(lines) - 1) * 36
    for text_line in lines:
        draw.text((size // 2, y), text_line, fill=(15, 30, 61),
                  font=font_big, anchor='mm')
        y += 72

    # price badge circle
    draw.ellipse([size - 150, 140, size - 30, 260], fill=(39, 174, 96))
    draw.text((size - 90, 185), 'Rs.', fill='white', font=font_small, anchor='mm')
    draw.text((size - 90, 225), str(price), fill='white', font=font_small, anchor='mm')

    # brand in bottom band
    draw.text((size // 2, size - 45), 'SAKSHAM 3D MALL', fill='white',
              font=font_small, anchor='mm')

    img.save(save_path, 'WEBP', quality=80)


def main():
    media_products = os.path.join(settings.MEDIA_ROOT, 'products')
    os.makedirs(media_products, exist_ok=True)

    created = 0
    skipped = 0
    for category_name, (color, names) in CATALOG.items():
        category, _ = Category.objects.get_or_create(name=category_name)
        base = PRICE_BASE[category_name]
        for index, name in enumerate(names):
            if Product.objects.filter(name=name, category=category).exists():
                skipped += 1
                continue
            price = base + (index % 9) * 10
            file_name = name.lower().replace(' ', '-') + '.webp'
            make_label(name, category_name, color, price,
                       os.path.join(media_products, file_name))
            Product.objects.create(
                name=name,
                price=price,
                category=category,
                color=color,
                image='products/' + file_name,
            )
            created += 1
        print(f'{category_name}: done')

    print(f'\nFinished. Created {created} products, skipped {skipped} existing.')
    print('Total products in database:', Product.objects.count())


if __name__ == '__main__':
    main()
