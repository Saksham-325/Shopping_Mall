import json

from django.contrib.auth import get_user_model
from django.contrib.staticfiles import finders
from django.test import TestCase
from django.urls import reverse

from .models import Category, Order, OrderItem, Product


class MallFlowTests(TestCase):
    def setUp(self):
        self.category = Category.objects.create(name='Beverages')
        self.product = Product.objects.create(
            name='Mango Juice', price=120, category=self.category, color='#27ae60'
        )
        self.user = get_user_model().objects.create_user(username='shopper', password='safe-test-password')

    def test_home_page_exposes_mall_controls(self):
        response = self.client.get(reverse('home'))
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, 'product-search')
        self.assertContains(response, 'header-search')
        self.assertContains(response, 'mobile-cart-toggle')
        self.assertNotContains(response, 'category-jumps')
        self.assertContains(response, 'data-authenticated="false"')

    def test_atlas_assets_are_available_to_staticfiles(self):
        self.assertIsNotNone(finders.find('atlas/beverages.webp'))

    def test_product_api_includes_stable_ids_and_atlas_indexes(self):
        response = self.client.get(reverse('product_api'))
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()[0]['id'], self.product.id)
        self.assertEqual(response.json()[0]['atlasIndex'], 0)

    def test_order_uses_database_price_and_saves_item(self):
        self.client.force_login(self.user)
        response = self.client.post(
            reverse('create_order'),
            data=json.dumps({'items': [{'id': self.product.id, 'quantity': 2}]}),
            content_type='application/json',
        )
        self.assertEqual(response.status_code, 201)
        order = Order.objects.get(pk=response.json()['order_id'])
        self.assertEqual(order.user, self.user)
        self.assertEqual(order.total, 240)
        item = OrderItem.objects.get(order=order)
        self.assertEqual(item.quantity, 2)
        self.assertEqual(item.unit_price, 120)
        self.assertEqual(response.json()['items'][0]['price'], 120)

    def test_order_requires_login(self):
        response = self.client.post(
            reverse('create_order'),
            data=json.dumps({'items': [{'id': self.product.id, 'quantity': 1}]}),
            content_type='application/json',
        )
        self.assertEqual(response.status_code, 401)
        self.assertFalse(Order.objects.exists())

    def test_invalid_order_does_not_create_record(self):
        self.client.force_login(self.user)
        response = self.client.post(
            reverse('create_order'),
            data=json.dumps({'items': [{'id': 999999, 'quantity': 1}]}),
            content_type='application/json',
        )
        self.assertEqual(response.status_code, 400)
        self.assertFalse(Order.objects.exists())

    def test_signup_creates_user(self):
        response = self.client.post(reverse('signup'), {
            'username': 'newshopper', 'password1': 'Safe-pass-1234', 'password2': 'Safe-pass-1234',
        })
        self.assertEqual(response.status_code, 302)
        self.assertTrue(get_user_model().objects.filter(username='newshopper').exists())

    def test_admin_url_uses_branded_sign_in_page(self):
        response = self.client.get('/admin/login/?next=/admin/')
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, 'Account sign in')
        self.assertNotContains(response, 'Django administration')

    def test_regular_user_can_sign_in_from_admin_entry_page(self):
        response = self.client.post('/admin/login/', {
            'username': 'shopper',
            'password': 'safe-test-password',
            'next': '/admin/',
        })
        self.assertRedirects(response, '/')
        self.assertTrue(response.wsgi_request.user.is_authenticated)
        self.assertFalse(response.wsgi_request.user.is_staff)

    def test_staff_user_can_sign_in_from_admin_entry_page(self):
        staff_user = get_user_model().objects.create_superuser(
            username='mallstaff', email='mallstaff@example.com', password='safe-test-password'
        )
        response = self.client.post('/admin/login/', {
            'username': staff_user.username,
            'password': 'safe-test-password',
            'next': '/admin/',
        })
        self.assertRedirects(response, '/admin/')
        self.assertTrue(response.wsgi_request.user.is_staff)
