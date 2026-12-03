from django.urls import path

from . import views

urlpatterns = [
    path("api/shop/", views.shop_info, name="shop-info"),
    path("api/categories/", views.categories, name="categories"),
    path("api/products/", views.products, name="products"),
    path("api/products/<int:pk>/", views.product_detail, name="product-detail"),
    path("api/orders/", views.create_order, name="create-order"),
    path("api/orders/mine/", views.my_orders, name="my-orders"),
    path("api/auth/me/", views.me, name="auth-me"),
    path("api/auth/register/", views.register, name="auth-register"),
    path("api/auth/login/", views.login_view, name="auth-login"),
    path("api/auth/logout/", views.logout_view, name="auth-logout"),
]
