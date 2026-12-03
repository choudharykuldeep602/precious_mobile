from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand

from shop.models import Category, Product

CATEGORIES = [
    ("Smartphones", "smartphones", "📱"),
    ("Earphones and audio", "audio", "🎧"),
    ("Chargers and cables", "chargers", "🔌"),
    ("Smartwatches", "smartwatches", "⌚"),
    ("Power banks", "power-banks", "🔋"),
    ("TVs and speakers", "tv-speakers", "📺"),
    ("Cases and accessories", "accessories", "🛡️"),
]

# slug, name, brand, price, mrp, stock, featured, description, specs
PRODUCTS = [
    ("smartphones", "Galaxy M35 5G", "Samsung", 17999, 24999, 12, True,
     "Large AMOLED screen and a battery that lasts a full day and a half.",
     "Display: 6.6 inch AMOLED, 120 Hz\nRAM and storage: 8 GB + 128 GB\nCamera: 50 MP + 8 MP + 2 MP\nBattery: 6000 mAh"),
    ("smartphones", "Redmi Note 13", "Xiaomi", 15499, 18999, 15, True,
     "Bright display, fast charging and a clean everyday camera.",
     "Display: 6.67 inch AMOLED, 120 Hz\nRAM and storage: 6 GB + 128 GB\nCamera: 108 MP main\nBattery: 5000 mAh, 33 W charging"),
    ("smartphones", "Narzo 70x", "Realme", 11999, 14999, 9, False,
     "Smooth for daily apps, with a big battery for long days.",
     "Display: 6.72 inch, 120 Hz\nRAM and storage: 4 GB + 128 GB\nCamera: 50 MP\nBattery: 5000 mAh, 45 W charging"),
    ("smartphones", "iPhone 13", "Apple", 49900, 59900, 4, True,
     "Compact, fast and well supported with software updates.",
     "Display: 6.1 inch Super Retina OLED\nStorage: 128 GB\nCamera: 12 MP dual\nChip: A15 Bionic"),
    ("audio", "Airdopes 141", "boAt", 1299, 4490, 40, True,
     "True wireless earbuds with a low lag mode for games and videos.",
     "Playback: up to 42 hours with case\nBluetooth: 5.1\nCharging: Type-C\nWater resistance: IPX4"),
    ("audio", "Rockerz 255 Neckband", "boAt", 999, 2990, 30, False,
     "Light neckband with a magnetic clasp and all day battery.",
     "Playback: up to 60 hours\nBluetooth: 5.0\nCharging: Type-C\nMic: Built in"),
    ("audio", "Wired earphones with mic", "Generic", 249, 599, 80, False,
     "3.5 mm wired earphones with an inline mic and volume buttons.",
     "Connector: 3.5 mm\nCable length: 1.2 m\nControls: Call and volume"),
    ("chargers", "33 W fast charger", "Mi", 899, 1499, 35, False,
     "Wall charger with a Type-C cable included in the box.",
     "Output: 33 W\nPort: USB-A\nCable: Type-C, 1 m"),
    ("chargers", "Type-C braided cable", "Ambrane", 199, 499, 100, False,
     "Strong braided cable for fast charging and data transfer.",
     "Length: 1.5 m\nCurrent: up to 3 A\nConnectors: USB-A to Type-C"),
    ("smartwatches", "Wave Call 3", "Noise", 1799, 4999, 18, True,
     "Bluetooth calling on the wrist, with step, sleep and heart rate tracking.",
     "Display: 1.83 inch\nBattery: up to 7 days\nCalling: Bluetooth\nWater resistance: IP68"),
    ("smartwatches", "Active 2 Lite", "Fire-Boltt", 1499, 3999, 14, False,
     "Everyday fitness watch with 100 plus sports modes.",
     "Display: 1.69 inch\nBattery: up to 5 days\nModes: 100+ sports\nWater resistance: IP67"),
    ("power-banks", "Power bank 10000 mAh", "Ambrane", 999, 1999, 25, False,
     "Slim power bank that charges two devices at once.",
     "Capacity: 10000 mAh\nOutput: 22.5 W\nPorts: USB-A, Type-C"),
    ("power-banks", "Power bank 20000 mAh", "Mi", 1899, 2999, 11, False,
     "Big capacity for trips. Charges a phone four to five times.",
     "Capacity: 20000 mAh\nOutput: 22.5 W\nPorts: 2 x USB-A, Type-C"),
    ("tv-speakers", "Bluetooth speaker 10 W", "JBL", 2499, 3999, 16, False,
     "Portable speaker with clear sound and a 12 hour battery.",
     "Output: 10 W\nBattery: up to 12 hours\nWater resistance: IPX7\nBluetooth: 5.1"),
    ("tv-speakers", "43 inch Full HD smart TV", "Acer", 21999, 32999, 3, True,
     "Android TV with built in streaming apps and a voice remote.",
     "Screen: 43 inch Full HD\nOS: Android TV\nHDMI ports: 3\nUSB ports: 2\nWarranty: 1 year"),
    ("accessories", "Tempered glass, 2 pack", "Generic", 149, 399, 120, False,
     "Scratch protection for your screen. Tell us your phone model at checkout.",
     "Pack: 2 pieces\nHardness: 9H\nFit: Most popular models"),
    ("accessories", "Shockproof back cover", "Generic", 199, 499, 90, False,
     "Clear back cover with raised edges for the camera and screen.",
     "Material: TPU\nFit: Most popular models"),
]


class Command(BaseCommand):
    help = "Adds sample categories and products, and a demo admin user."

    def handle(self, *args, **options):
        cats = {}
        for name, slug, icon in CATEGORIES:
            cats[slug], _ = Category.objects.get_or_create(slug=slug, defaults={"name": name, "icon": icon})

        added = 0
        for slug, name, brand, price, mrp, stock, featured, desc, specs in PRODUCTS:
            _, created = Product.objects.get_or_create(
                name=name,
                brand=brand,
                defaults={
                    "category": cats[slug],
                    "price": price,
                    "mrp": mrp,
                    "stock": stock,
                    "featured": featured,
                    "description": desc,
                    "specs": specs,
                },
            )
            added += int(created)

        User = get_user_model()
        if not User.objects.filter(username="admin").exists():
            User.objects.create_superuser("admin", "admin@example.com", "admin123")
            self.stdout.write("Admin user created: admin / admin123")

        self.stdout.write(self.style.SUCCESS(f"Seed complete. {added} new products added."))
