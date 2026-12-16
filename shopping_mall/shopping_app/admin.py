from django.contrib import admin
from django.db.models import Count
from django.utils.html import format_html
from django.templatetags.static import static

from .models import Category, Order, OrderItem, Product


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ['name', 'product_count']
    search_fields = ['name']

    @admin.display(description='Products')
    def product_count(self, obj):
        return obj.products.count()


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ['name', 'price', 'category', 'color', 'image_preview']
    list_filter = ['category']
    search_fields = ['name', 'category__name']
    list_select_related = ['category']
    readonly_fields = ['image_preview']

    @admin.display(description='Image')
    def image_preview(self, obj):
        if not obj.image:
            return 'No image'
        return format_html('<img src="{}" alt="{}" style="height:64px;width:64px;object-fit:contain">', static(obj.image.name), obj.name)


class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0
    readonly_fields = ['product', 'product_name', 'unit_price', 'quantity']
    can_delete = False


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ['id', 'user', 'created_at', 'total', 'status']
    list_filter = ['status', 'created_at']
    search_fields = ['user__username', 'id']
    readonly_fields = ['user', 'created_at', 'total']
    inlines = [OrderItemInline]
