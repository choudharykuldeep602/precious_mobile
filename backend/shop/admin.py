from django.contrib import admin

from .models import Category, Order, OrderItem, Product

admin.site.site_header = "Precious Mobile Gallery"
admin.site.site_title = "Precious Mobile Gallery"
admin.site.index_title = "Shop management"


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ("name", "slug", "icon")
    prepopulated_fields = {"slug": ("name",)}


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ("name", "brand", "category", "price", "mrp", "stock", "featured")
    list_filter = ("category", "brand", "featured")
    list_editable = ("price", "stock", "featured")
    search_fields = ("name", "brand")


class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0
    readonly_fields = ("product", "quantity", "price")
    can_delete = False


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ("id", "customer_name", "phone", "user", "total", "status", "created_at")
    list_filter = ("status", "created_at")
    list_editable = ("status",)
    search_fields = ("customer_name", "phone")
    inlines = [OrderItemInline]
