from decimal import Decimal

from django.contrib.auth import get_user_model
from django.test import TestCase
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import RefreshToken

from apps.inventory.models import Category, Product, StockMovement
from apps.sales.models import Sale
from apps.vendors.models import Vendor


class POSBackendContractTests(TestCase):
	def setUp(self):
		self.client = APIClient()
		self.user = get_user_model().objects.create_user(
			username='pos-user',
			email='pos@example.com',
			password='test-password-123',
		)
		self.client.force_authenticate(self.user)
		self.category = Category.objects.create(name='POS category')
		self.product = Product.objects.create(
			name='POS item',
			category=self.category,
			cost_price=Decimal('50.00'),
			selling_price=Decimal('100.00'),
			stock_quantity=5,
			tax_rate=Decimal('5.00'),
		)

	def test_create_walk_in_sale_returns_receipt_fields_and_records_payment(self):
		response = self.client.post('/api/sales/', {
			'customer': 0,
			'payment_method': 'mobile_pay',
			'extra_discount': '5.00',
			'amount_tendered': '200.00',
			'paid_amount': '50.00',
			'notes': 'POS test',
			'items': [{
				'product': self.product.pk,
				'quantity': 2,
				'unit_price': '100.00',
				'discount_percent': '10.00',
				'tax_rate': '5.00',
			}],
		}, format='json')

		self.assertEqual(response.status_code, 201, response.data)
		self.assertIn('id', response.data)
		self.assertTrue(response.data['sale_number'])
		self.assertIsNone(response.data['customer'])
		self.assertEqual(response.data['payment_method'], 'mobile_pay')
		self.assertEqual(Decimal(response.data['total_amount']), Decimal('184.00'))
		self.assertEqual(Decimal(response.data['paid_amount']), Decimal('50.00'))
		self.assertEqual(response.data['payment_status'], 'partial')
		self.assertEqual(Product.objects.get(pk=self.product.pk).stock_quantity, 3)

	def test_daily_summary_uses_frontend_register_shape(self):
		sale = Sale.objects.create(
			customer=None,
			payment_method='mobile_pay',
			salesperson=self.user,
		)
		sale.items.create(
			product=self.product,
			quantity=1,
			unit_price=Decimal('100.00'),
			tax_rate=Decimal('5.00'),
		)

		response = self.client.get('/api/sales/daily_summary/')

		self.assertEqual(response.status_code, 200)
		self.assertEqual(response.data['sales_count'], 1)
		self.assertEqual(Decimal(response.data['gross_revenue']), Decimal('105.00'))
		self.assertEqual(Decimal(response.data['by_method']['mobile_pay']['amount']), Decimal('105.00'))

	def test_catalog_fields_and_adjust_stock_match_frontend_contract(self):
		catalog = self.client.get('/api/products/', {'page_size': 500})

		self.assertEqual(catalog.status_code, 200)
		product_data = next(item for item in catalog.data['results'] if item['id'] == str(self.product.pk))
		self.assertEqual(product_data['category'], self.category.pk)
		self.assertEqual(Decimal(product_data['tax_rate']), Decimal('5.00'))

		response = self.client.post(
			f'/api/products/{self.product.pk}/adjust_stock/',
			{'type': 'remove', 'quantity': 2, 'reference': 'POS-TEST', 'notes': 'test removal'},
			format='json',
		)

		self.assertEqual(response.status_code, 200, response.data)
		self.assertEqual(response.data['stock_quantity'], 3)
		movement = StockMovement.objects.get(reference='POS-TEST')
		self.assertEqual(movement.movement_type, 'out')
		self.assertEqual(movement.quantity, -2)

	def test_owner_can_create_staff_with_compensation_fields(self):
		self.user.role = 'owner'
		self.user.vendor = Vendor.objects.create(
			name='POS Shop',
			email='shop@example.com',
			phone='123456789',
			address='Main road',
		)
		self.user.save()

		response = self.client.post('/api/accounts/staff/', {
			'username': 'new-staff',
			'email': 'new-staff@example.com',
			'first_name': 'New',
			'last_name': 'Staff',
			'role': 'staff',
			'hire_date': '2026-01-15',
			'salary': '250000.00',
			'commission_rate': '2.50',
		}, format='json')

		self.assertEqual(response.status_code, 201, response.data)
		self.assertEqual(response.data['hire_date'], '2026-01-15')
		self.assertEqual(Decimal(response.data['salary']), Decimal('250000.00'))
		self.assertEqual(Decimal(response.data['commission_rate']), Decimal('2.50'))

	def test_profile_hire_date_and_refresh_token_logout_contract(self):
		profile_response = self.client.patch(
			'/api/accounts/users/me/',
			{'hire_date': '2026-02-01'},
			format='json',
		)
		self.assertEqual(profile_response.status_code, 200, profile_response.data)
		self.assertEqual(profile_response.data['hire_date'], '2026-02-01')

		refresh = RefreshToken.for_user(self.user)
		logout_response = self.client.post(
			'/api/auth/logout/',
			{'refresh': str(refresh)},
			format='json',
		)
		self.assertEqual(logout_response.status_code, 200, logout_response.data)

		refresh_response = self.client.post(
			'/api/auth/refresh/',
			{'refresh': str(refresh)},
			format='json',
		)
		self.assertEqual(refresh_response.status_code, 401)
