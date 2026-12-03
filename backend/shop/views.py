import json
import re

from django.conf import settings
from django.contrib.auth import authenticate, get_user_model, login, logout
from django.core.exceptions import ValidationError
from django.core.validators import validate_email
from django.db import transaction
from django.db.models import Count, Q
from django.http import JsonResponse
from django.views.decorators.csrf import ensure_csrf_cookie
from django.views.decorators.http import require_GET, require_http_methods

from .models import Category, Order, OrderItem, Product


def product_to_dict(p, full=False):
    data = {
        "id": p.id,
        "name": p.name,
        "brand": p.brand,
        "category": p.category.slug,
        "icon": p.category.icon,
        "price": p.price,
        "mrp": p.mrp,
        "discount": p.discount_percent,
        "image_url": p.image_url,
        "stock": p.stock,
        "featured": p.featured,
    }
    if full:
        specs = []
        for line in p.specs.splitlines():
            if ":" in line:
                key, value = line.split(":", 1)
                specs.append({"key": key.strip(), "value": value.strip()})
        data["description"] = p.description
        data["specs"] = specs
    return data


@require_GET
def categories(request):
    rows = Category.objects.annotate(count=Count("products")).order_by("name")
    return JsonResponse(
        [{"slug": c.slug, "name": c.name, "icon": c.icon, "count": c.count} for c in rows],
        safe=False,
    )


@require_GET
def products(request):
    qs = Product.objects.select_related("category")
    category = request.GET.get("category")
    query = request.GET.get("q", "").strip()
    sort = request.GET.get("sort", "")

    if category:
        qs = qs.filter(category__slug=category)
    if query:
        qs = qs.filter(Q(name__icontains=query) | Q(brand__icontains=query) | Q(description__icontains=query))
    if sort == "price_asc":
        qs = qs.order_by("price")
    elif sort == "price_desc":
        qs = qs.order_by("-price")
    elif sort == "newest":
        qs = qs.order_by("-created_at")

    return JsonResponse([product_to_dict(p) for p in qs], safe=False)


@require_GET
def product_detail(request, pk):
    try:
        p = Product.objects.select_related("category").get(pk=pk)
    except Product.DoesNotExist:
        return JsonResponse({"error": "Product not found."}, status=404)
    return JsonResponse(product_to_dict(p, full=True))


@require_http_methods(["POST"])
def create_order(request):
    if not request.user.is_authenticated:
        return JsonResponse({"error": "Please log in to place an order.", "login": True}, status=401)
    try:
        body = json.loads(request.body or "{}")
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid request."}, status=400)

    name = str(body.get("name", "")).strip()
    phone = re.sub(r"\D", "", str(body.get("phone", "")))[-10:]
    address = str(body.get("address", "")).strip()
    items = body.get("items") or []

    errors = {}
    if len(name) < 2:
        errors["name"] = "Enter your full name."
    if len(phone) != 10:
        errors["phone"] = "Enter a 10 digit mobile number."
    if len(address) < 8:
        errors["address"] = "Enter your full delivery address."
    if not items:
        errors["items"] = "Your cart is empty."
    if errors:
        return JsonResponse({"error": "Please fix the highlighted fields.", "fields": errors}, status=400)

    with transaction.atomic():
        order = Order.objects.create(user=request.user, customer_name=name, phone=phone, address=address)
        total = 0
        for item in items:
            try:
                product = Product.objects.get(pk=int(item.get("id")))
                qty = max(1, int(item.get("qty", 1)))
            except (Product.DoesNotExist, TypeError, ValueError):
                transaction.set_rollback(True)
                return JsonResponse({"error": "One of the products is no longer available."}, status=400)
            if product.stock < qty:
                transaction.set_rollback(True)
                return JsonResponse(
                    {"error": f"Only {product.stock} left of {product.name}. Reduce the quantity."},
                    status=400,
                )
            product.stock -= qty
            product.save(update_fields=["stock"])
            OrderItem.objects.create(order=order, product=product, quantity=qty, price=product.price)
            total += product.price * qty
        order.total = total
        order.save(update_fields=["total"])

    return JsonResponse({"order_id": order.id, "total": total}, status=201)


@require_GET
def shop_info(request):
    return JsonResponse(settings.SHOP)


# ---------- Login and sign up ----------

User = get_user_model()


def _json_body(request):
    try:
        data = json.loads(request.body or "{}")
        return data if isinstance(data, dict) else {}
    except json.JSONDecodeError:
        return {}


def _user_payload(user):
    return {
        "authenticated": True,
        "name": user.first_name or user.username,
        "email": user.email,
    }


@ensure_csrf_cookie
@require_GET
def me(request):
    if request.user.is_authenticated:
        return JsonResponse(_user_payload(request.user))
    return JsonResponse({"authenticated": False})


@require_http_methods(["POST"])
def register(request):
    body = _json_body(request)
    name = str(body.get("name", "")).strip()
    email = str(body.get("email", "")).strip().lower()
    password = str(body.get("password", ""))

    errors = {}
    if len(name) < 2:
        errors["name"] = "Enter your full name."
    try:
        validate_email(email)
    except ValidationError:
        errors["email"] = "Enter a valid email address."
    if len(password) < 6:
        errors["password"] = "Use at least 6 characters."
    if "email" not in errors and User.objects.filter(username=email).exists():
        errors["email"] = "This email is already registered. Log in instead."
    if errors:
        return JsonResponse({"error": "Please fix the highlighted fields.", "fields": errors}, status=400)

    user = User.objects.create_user(username=email, email=email, password=password, first_name=name)
    login(request, user)
    return JsonResponse(_user_payload(user), status=201)


@require_http_methods(["POST"])
def login_view(request):
    body = _json_body(request)
    identifier = str(body.get("email", "")).strip()
    password = str(body.get("password", ""))
    user = authenticate(request, username=identifier.lower(), password=password) or authenticate(
        request, username=identifier, password=password
    )
    if user is None:
        return JsonResponse({"error": "Email or password is wrong. Check both and try again."}, status=400)
    login(request, user)
    return JsonResponse(_user_payload(user))


@require_http_methods(["POST"])
def logout_view(request):
    logout(request)
    return JsonResponse({"authenticated": False})


@require_GET
def my_orders(request):
    if not request.user.is_authenticated:
        return JsonResponse({"error": "Please log in to see your orders."}, status=401)
    rows = Order.objects.filter(user=request.user).prefetch_related("items__product")[:30]
    return JsonResponse(
        [
            {
                "id": o.id,
                "total": o.total,
                "status": o.get_status_display(),
                "date": o.created_at.strftime("%d %b %Y"),
                "items": [{"name": f"{i.product.brand} {i.product.name}", "qty": i.quantity, "price": i.price} for i in o.items.all()],
            }
            for o in rows
        ],
        safe=False,
    )
