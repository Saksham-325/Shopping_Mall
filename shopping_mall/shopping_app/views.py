import json

from django.contrib import messages
from django.contrib.auth import login, logout
from django.contrib.auth.decorators import login_required
from django.contrib.auth.forms import AuthenticationForm, UserCreationForm
from django.db import transaction
from django.http import JsonResponse
from django.shortcuts import redirect, render
from django.templatetags.static import static
from django.utils.http import url_has_allowed_host_and_scheme
from django.views.decorators.http import require_POST

from .models import Order, OrderItem, Product


def home(request):
    return render(request, 'index.html')


def product_api(request):
    products = Product.objects.select_related('category').order_by('id')
    data = []
    category_indexes = {}
    for product in products:
        category = product.category.name if product.category else 'General'
        index = category_indexes.get(category, 0)
        category_indexes[category] = index + 1
        data.append({
            'id': product.id,
            'name': product.name,
            'price': product.price,
            'category': category,
            'color': product.color,
            'image': static(product.image.name) if product.image else '',
            'atlasIndex': index,
        })
    return JsonResponse(data, safe=False)


def signup(request):
    if request.user.is_authenticated:
        return redirect('home')
    form = UserCreationForm(request.POST or None)
    if request.method == 'POST' and form.is_valid():
        user = form.save()
        login(request, user)
        return redirect('home')
    return render(request, 'signup.html', {'form': form})


def login_view(request):
    if request.user.is_authenticated:
        return redirect('home')
    form = AuthenticationForm(request, data=request.POST or None)
    if request.method == 'POST' and form.is_valid():
        login(request, form.get_user())
        next_url = request.POST.get('next') or request.GET.get('next')
        if next_url and url_has_allowed_host_and_scheme(next_url, allowed_hosts={request.get_host()}, require_https=request.is_secure()):
            return redirect(next_url)
        return redirect('home')
    return render(request, 'login.html', {'form': form})


def admin_entry_login(request):
    """Use the mall's branded sign-in page for both shoppers and staff."""
    if request.method == 'POST':
        form = AuthenticationForm(request, data=request.POST)
        if form.is_valid():
            user = form.get_user()
            login(request, user)
            if user.is_staff:
                next_url = request.POST.get('next') or request.GET.get('next')
                if next_url and url_has_allowed_host_and_scheme(
                    next_url,
                    allowed_hosts={request.get_host()},
                    require_https=request.is_secure(),
                ):
                    return redirect(next_url)
                return redirect('admin:index')
            return redirect('home')
    else:
        form = AuthenticationForm(request)

    return render(request, 'admin_entry_login.html', {
        'form': form,
        'next': request.POST.get('next') or request.GET.get('next', ''),
    })


@require_POST
def logout_view(request):
    logout(request)
    return redirect('home')


@login_required
def order_history(request):
    orders = Order.objects.filter(user=request.user).prefetch_related('items')
    return render(request, 'order_history.html', {'orders': orders})


@require_POST
def create_order(request):
    if not request.user.is_authenticated:
        return JsonResponse({'error': 'Sign in to place an order.'}, status=401)
    try:
        payload = json.loads(request.body or '{}')
        requested_items = payload.get('items', [])
        if not isinstance(requested_items, list) or not requested_items:
            return JsonResponse({'error': 'Your cart is empty.'}, status=400)
        quantities = {}
        for entry in requested_items:
            product_id = int(entry.get('id'))
            quantity = int(entry.get('quantity', 1))
            if quantity < 1 or quantity > 99:
                return JsonResponse({'error': 'Each quantity must be between 1 and 99.'}, status=400)
            quantities[product_id] = quantities.get(product_id, 0) + quantity
    except (TypeError, ValueError, json.JSONDecodeError, AttributeError):
        return JsonResponse({'error': 'The cart data is invalid.'}, status=400)

    products = {p.id: p for p in Product.objects.filter(id__in=quantities)}
    if len(products) != len(quantities):
        return JsonResponse({'error': 'A product in your cart is no longer available.'}, status=400)

    with transaction.atomic():
        total = sum(products[pk].price * qty for pk, qty in quantities.items())
        order = Order.objects.create(user=request.user, total=total)
        OrderItem.objects.bulk_create([
            OrderItem(
                order=order,
                product=products[pk],
                product_name=products[pk].name,
                unit_price=products[pk].price,
                quantity=qty,
            )
            for pk, qty in quantities.items()
        ])
    return JsonResponse({
        'order_id': order.pk,
        'total': order.total,
        'items': [
            {
                'name': products[pk].name,
                'price': products[pk].price,
                'quantity': quantity,
            }
            for pk, quantity in quantities.items()
        ],
    }, status=201)
