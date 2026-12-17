# backend/apps/inventory/serializers.py
from rest_framework import serializers
from django.db import IntegrityError, transaction
from django.core.exceptions import ValidationError as DjangoValidationError
from .models import (
    BarcodeMapping, Category, Product, StockMovement, ProductImage,
    generate_barcode, is_valid_gtin, normalize_barcode,
)


def create_product_barcode(product, value, *, source=None, role="primary", pack_quantity=1, symbology=None):
    value = str(value or "").strip()
    if not value:
        return None
    normalized = normalize_barcode(value)
    existing = BarcodeMapping.objects.filter(normalized_value=normalized).first()
    if existing:
        if existing.product_id != product.pk:
            raise serializers.ValidationError({"barcode": "This barcode is already assigned to another product or pack."})
        if existing.is_active:
            existing.role = role
            existing.pack_quantity = pack_quantity
            if symbology:
                existing.symbology = symbology
            existing.save()
            return existing
        raise serializers.ValidationError({"barcode": "This barcode has been retired and cannot be reused."})

    if not symbology:
        valid_gtin = value.isdigit() and is_valid_gtin(value)
        symbology = {8: "EAN_8", 12: "UPC_A", 13: "EAN_13", 14: "GTIN_14"}.get(len(value)) if valid_gtin else "CODE_128"
    if source is None:
        source = "internal" if value.startswith("INT-") else "manufacturer"
    try:
        with transaction.atomic():
            return BarcodeMapping.objects.create(
                product=product, printed_value=value, symbology=symbology,
                source=source, role=role, pack_quantity=pack_quantity,
            )
    except (IntegrityError, DjangoValidationError) as exc:
        raise serializers.ValidationError({"barcode": "This barcode was assigned concurrently; refresh and try again."}) from exc


class BarcodeMappingSerializer(serializers.ModelSerializer):
    class Meta:
        model = BarcodeMapping
        fields = [
            "id", "printed_value", "symbology", "source", "role", "pack_quantity",
            "selling_price", "is_active", "created_at", "retired_at", "retired_reason",
        ]
        read_only_fields = ["id", "is_active", "created_at", "retired_at", "retired_reason"]

    def validate(self, attrs):
        printed_value = str(attrs.get("printed_value", getattr(self.instance, "printed_value", ""))).strip()
        if not printed_value:
            raise serializers.ValidationError({"printed_value": "Barcode cannot be empty."})
        normalized = normalize_barcode(printed_value)
        matches = BarcodeMapping.objects.filter(normalized_value=normalized)
        if self.instance:
            matches = matches.exclude(pk=self.instance.pk)
        if matches.exists():
            raise serializers.ValidationError({"printed_value": "This barcode has already been assigned and cannot be reused."})
        attrs["printed_value"] = printed_value
        valid_gtin = printed_value.isdigit() and is_valid_gtin(printed_value)
        if attrs.get("symbology", "CODE_128") == "CODE_128" and valid_gtin:
            attrs["symbology"] = {8: "EAN_8", 12: "UPC_A", 13: "EAN_13", 14: "GTIN_14"}[len(printed_value)]
        if printed_value.startswith("INT-") and attrs.get("source", "manufacturer") == "manufacturer":
            attrs["source"] = "internal"
        return attrs

class CategorySerializer(serializers.ModelSerializer):
    children = serializers.SerializerMethodField()
    
    class Meta:
        model = Category
        fields = '__all__'
    
    def get_children(self, obj):
        if obj.category_set.exists():
            return CategorySerializer(obj.category_set.all(), many=True).data
        return []
    
class ProductImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductImage
        fields = '__all__'

class ProductSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source='category.name', read_only=True)
    is_low_stock = serializers.ReadOnlyField()
    profit_margin = serializers.ReadOnlyField()
    
    # Add support for multiple images
    images = ProductImageSerializer(many=True, read_only=True)
    new_images = serializers.ListField(
        child=serializers.ImageField(),
        write_only=True,
        required=False,
        help_text="List of images to upload for this product"
    )
    barcode_mappings = BarcodeMappingSerializer(many=True, read_only=True)
    generate_internal_barcode = serializers.BooleanField(write_only=True, required=False, default=False)

    def validate(self, data):
        min_level = data.get('min_stock_level', getattr(self.instance, 'min_stock_level', None))
        max_level = data.get('max_stock_level', getattr(self.instance, 'max_stock_level', None))

        if min_level is not None and max_level is not None and min_level >= max_level:
            raise serializers.ValidationError({
                "min_stock_level": "Minimum stock level must be less than maximum stock level."
            })
        return data

    @transaction.atomic
    def create(self, validated_data):
        # Extract images separately before creating the product
        new_images = validated_data.pop('new_images', [])
        generate_internal = validated_data.pop('generate_internal_barcode', False)
        submitted_barcode = validated_data.get('barcode')
        validated_data['is_active'] = True
        product = super().create(validated_data)

        if submitted_barcode:
            create_product_barcode(product, submitted_barcode)
        elif generate_internal:
            mapping = self._generate_internal_mapping(product)
            product.barcode = mapping.printed_value
            product.save(update_fields=['barcode', 'updated_at'])

        # Create ProductImage entries
        for image in new_images:
            ProductImage.objects.create(product=product, image=image)

        return product

    @transaction.atomic
    def update(self, instance, validated_data):
        # Handle new images upload
        new_images = validated_data.pop('new_images', [])
        generate_internal = validated_data.pop('generate_internal_barcode', False)
        old_barcode = instance.barcode
        instance = super().update(instance, validated_data)

        if instance.barcode and instance.barcode != old_barcode:
            create_product_barcode(instance, instance.barcode)
        elif generate_internal and not instance.barcode:
            mapping = self._generate_internal_mapping(instance)
            instance.barcode = mapping.printed_value
            instance.save(update_fields=['barcode', 'updated_at'])

        for image in new_images:
            ProductImage.objects.create(product=instance, image=image)

        return instance

    @staticmethod
    def _generate_internal_mapping(product):
        for _attempt in range(5):
            code = generate_barcode()
            try:
                with transaction.atomic():
                    return BarcodeMapping.objects.create(
                        product=product, printed_value=code, symbology="CODE_128",
                        source="internal", role="primary", pack_quantity=1,
                    )
            except (IntegrityError, DjangoValidationError):
                continue
        raise serializers.ValidationError({"barcode": "Could not allocate a unique internal barcode. Retry the request."})

    class Meta:
        model = Product
        fields = '__all__'  # includes images, barcode mappings, and computed fields.
        extra_fields = ['images', 'new_images']  # DRF ignores but helps readability


class ProductListSerializer(serializers.ModelSerializer):
    """Lightweight serializer for product lists."""
    category_name = serializers.CharField(source='category.name', read_only=True)
    is_low_stock = serializers.ReadOnlyField()
    images = ProductImageSerializer(many=True, read_only=True)
    barcode_mappings = BarcodeMappingSerializer(many=True, read_only=True)

    def get_thumbnail(self, obj):
        first_image = obj.images.first()
        return first_image.image.url if first_image and first_image.image else None

    class Meta:
        model = Product
        fields = [
            'id', 'name', 'sku', 'barcode', 'selling_price', 'stock_quantity',
            'category', 'category_name', 'tax_rate', 'is_active', 'is_low_stock', 'images',
            'cost_price', 'min_stock_level', 'max_stock_level', 'barcode_mappings'
        ]
        
class StockMovementSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source='product.name', read_only=True)
    user_name = serializers.CharField(source='user.get_full_name', read_only=True)
    
    class Meta:
        model = StockMovement
        fields = '__all__'

