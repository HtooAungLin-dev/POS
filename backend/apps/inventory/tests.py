from django.test import TestCase
from django.core.exceptions import ValidationError
from rest_framework.test import APITestCase
from rest_framework import status
import uuid
from apps.accounts.models import User
from apps.inventory.models import BarcodeMapping, Category, Product, is_valid_gtin, normalize_barcode


def make_product(name="Test beverage", stock=30):
	category = Category.objects.create(name=f"Test category {uuid.uuid4().hex[:8]}")
	return Product.objects.create(
		name=name,
		category=category,
		cost_price="1.00",
		selling_price="2.00",
		stock_quantity=stock,
		min_stock_level=1,
		max_stock_level=1000,
	)


class BarcodeModelTests(TestCase):
	def test_valid_gtin_aliases_share_canonical_lookup_key(self):
		upc = "036000291452"
		ean = "0036000291452"
		self.assertTrue(is_valid_gtin(upc))
		self.assertTrue(is_valid_gtin(ean))
		self.assertEqual(normalize_barcode(upc), normalize_barcode(ean))

	def test_same_normalized_barcode_cannot_be_assigned_to_two_products(self):
		first = make_product("First")
		second = make_product("Second")
		BarcodeMapping.objects.create(
			product=first,
			printed_value="036000291452",
			symbology="UPC_A",
			source="manufacturer",
		)
		with self.assertRaises(ValidationError):
			BarcodeMapping.objects.create(
				product=second,
				printed_value="0036000291452",
				symbology="EAN_13",
				source="manufacturer",
			)


class BarcodeApiTests(APITestCase):
	def setUp(self):
		self.user = User.objects.create_user(
			username="barcode-cashier", email="barcode@example.com", password="test-password"
		)
		self.client.force_authenticate(self.user)
		self.product = make_product()

	def test_internal_generation_is_namespaced_and_idempotent(self):
		url = f"/api/products/{self.product.pk}/generate_barcode/"
		first = self.client.post(url, {"pack_quantity": 1}, format="json")
		second = self.client.post(url, {"pack_quantity": 1}, format="json")
		self.assertEqual(first.status_code, status.HTTP_200_OK)
		self.assertEqual(first.data["barcode"], second.data["barcode"])
		self.assertTrue(first.data["barcode"].startswith("INT-"))
		self.assertEqual(first.data["barcode_mapping"]["symbology"], "CODE_128")

	def test_product_list_includes_barcode_mapping_without_server_error(self):
		response = self.client.get("/api/products/")
		self.assertEqual(response.status_code, status.HTTP_200_OK)
		self.assertIn("barcode_mappings", response.data["results"][0])

	def test_missing_vendor_is_a_normal_empty_setup_state(self):
		response = self.client.get("/api/vendors/")
		self.assertEqual(response.status_code, status.HTTP_200_OK)
		self.assertIsNone(response.data)

	def test_scan_stock_converts_pack_quantity(self):
		mapping = BarcodeMapping.objects.create(
			product=self.product,
			printed_value="CASE6-001",
			symbology="CODE_128",
			source="manufacturer",
			role="pack",
			pack_quantity=6,
		)
		response = self.client.post(
			"/api/products/scan-stock/",
			{"barcode": mapping.printed_value, "quantity": 2, "movement_type": "in"},
			format="json",
		)
		self.assertEqual(response.status_code, status.HTTP_200_OK)
		self.product.refresh_from_db()
		self.assertEqual(self.product.stock_quantity, 42)
		self.assertEqual(response.data["stock_units_changed"], 12)

	def test_scoped_stock_scan_rejects_a_different_product(self):
		other = make_product("Different beverage", stock=20)
		mapping = BarcodeMapping.objects.create(
			product=other,
			printed_value="OTHER-001",
			symbology="CODE_128",
			source="manufacturer",
		)
		response = self.client.post(
			"/api/products/scan-stock/",
			{
				"barcode": mapping.printed_value,
				"quantity": 1,
				"movement_type": "in",
				"expected_product_id": str(self.product.pk),
			},
			format="json",
		)
		self.assertEqual(response.status_code, status.HTTP_409_CONFLICT)
		self.product.refresh_from_db()
		other.refresh_from_db()
		self.assertEqual(self.product.stock_quantity, 30)
		self.assertEqual(other.stock_quantity, 20)

	def test_lookup_normalizes_upc_and_ean_and_retirement_disables_scans(self):
		mapping = BarcodeMapping.objects.create(
			product=self.product,
			printed_value="036000291452",
			symbology="UPC_A",
			source="manufacturer",
		)
		lookup = self.client.get(
			"/api/products/search_by_barcode/",
			{"barcode": "0036000291452"},
		)
		self.assertEqual(lookup.status_code, status.HTTP_200_OK)
		self.assertEqual(lookup.data["resolved_barcode"]["id"], str(mapping.pk))

		retired = self.client.post(
			f"/api/products/{self.product.pk}/barcodes/{mapping.pk}/retire/",
			{"reason": "Label damaged"},
			format="json",
		)
		self.assertEqual(retired.status_code, status.HTTP_200_OK)
		self.assertIsNotNone(retired.data["retired_at"])
		missing = self.client.get(
			"/api/products/search_by_barcode/",
			{"barcode": "036000291452"},
		)
		self.assertEqual(missing.status_code, status.HTTP_404_NOT_FOUND)

	def test_pos_sale_deducts_pack_stock_units(self):
		mapping = BarcodeMapping.objects.create(
			product=self.product,
			printed_value="CASE6-002",
			symbology="CODE_128",
			source="manufacturer",
			role="pack",
			pack_quantity=6,
			selling_price="10.00",
		)
		response = self.client.post(
			"/api/sales/",
			{
				"payment_method": "cash",
				"items": [{
					"product": str(self.product.pk),
					"barcode_mapping": str(mapping.pk),
					"quantity": 2,
					"unit_price": "10.00",
					"discount_percent": "0",
					"tax_rate": "0",
				}],
			},
			format="json",
		)
		self.assertEqual(response.status_code, status.HTTP_201_CREATED, response.data)
		self.product.refresh_from_db()
		self.assertEqual(self.product.stock_quantity, 18)
		self.assertEqual(response.data["items"][0]["stock_unit_factor"], 6)
		self.assertEqual(response.data["items"][0]["barcode_value"], "CASE6-002")

		retired = self.client.post(
			f"/api/products/{self.product.pk}/barcodes/{mapping.pk}/retire/",
			{"reason": "Pack label replaced"},
			format="json",
		)
		self.assertEqual(retired.status_code, status.HTTP_200_OK)
		cancelled = self.client.post(
			f"/api/sales/{response.data['id']}/cancel_sale/",
			format="json",
		)
		self.assertEqual(cancelled.status_code, status.HTTP_200_OK)
		self.product.refresh_from_db()
		self.assertEqual(self.product.stock_quantity, 30)

# Create your tests here.
