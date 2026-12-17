from django.contrib import admin
from django.urls import path

from . import views

urlpatterns = [
    path('admin/login/', views.admin_entry_login, name='admin_entry_login'),
    path('admin/', admin.site.urls),
    path('', views.home, name='home'),
    path('api/products/', views.product_api, name='product_api'),
    path('api/orders/', views.create_order, name='create_order'),
    path('signup/', views.signup, name='signup'),
    path('login/', views.login_view, name='login'),
    path('logout/', views.logout_view, name='logout'),
    path('orders/', views.order_history, name='order_history'),
]
