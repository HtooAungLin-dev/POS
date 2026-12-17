# backend/apps/inventory/views.py
from rest_framework import viewsets, filters, status
from django.db.models import Sum, Count, F, Q, DecimalField, Value
from django.db.models.functions import Coalesce, Cast
from rest_framework.decorators import action
from rest_framework.response import Response
from django.core.exceptions import ValidationError as DjangoValidationError
from django_filters.rest_framework import DjangoFilterBackend
from .models import BarcodeMapping, Category, Product, StockMovement, ProductImage, generate_barcode, normalize_barcode
from .serializers import (
    BarcodeMappingSerializer, CategorySerializer, ProductSerializer, ProductListSerializer,
    StockMovementSerializer, ProductImageSerializer
)
from rest_framework.filters import OrderingFilter
from django_filters import rest_framework as fieldfilters
from django_filters.rest_framework import DjangoFilterBackend
from django.db import transaction
from django.db import IntegrityError
from django.shortcuts import get_object_or_404
from rest_framework.exceptions import ValidationError
from django.utils import timezone
from decimal import Decimal, InvalidOperation
from config.pagination import StandardResultsSetPagination
from rest_framework.permissions import IsAuthenticated

class CategoryViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated]
    queryset = Category.objects.filter(is_active=True)
    serializer_class = CategorySerializer
    filter_backends = [filters.SearchFilter]
    search_fields = ['name', 'description']
    pagination_class = StandardResultsSetPagination

    def perform_destroy(self, instance):
        """Soft delete instead of hard delete"""
        instance.is_active = False
        instance.save()

class ProductViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated]
    queryset = Product.objects.select_related('category').filter(is_active=True)
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['category']
    search_fields = ['name', 'description', 'sku', 'barcode', 'barcode_mappings__printed_value']
    ordering_fields = ['name', 'created_at', 'selling_price', 'stock_quantity']
    ordering = ['-created_at']
    pagination_class = StandardResultsSetPagination

    def get_serializer_class(self):
        if self.action == 'list':
            return ProductListSerializer
        return ProductSerializer

    def create(self, request, *args, **kwargs):
        """Override create to handle multiple images on product creation."""
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        product = serializer.save()
        
        # Handle multiple images
        images = request.FILES.getlist('images')
        if images:
            for image in images:
                ProductImage.objects.create(product=product, image=image)
        
        headers = self.get_success_headers(serializer.data)
        return Response(serializer.data, status=status.HTTP_201_CREATED, headers=headers)

    def update(self, request, *args, **kwargs):
        """Override update to handle multiple images on product update."""
        partial = kwargs.pop('partial', False)
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        self.perform_update(serializer)

        # Handle multiple images
        images = request.FILES.getlist('images')
        if images:
            for image in images:
                ProductImage.objects.create(product=instance, image=image)

        if getattr(instance, '_prefetched_objects_cache', None):
            instance._prefetched_objects_cache = {}

        return Response(serializer.data)

    def perform_destroy(self, instance):
        """Soft delete instead of hard delete."""
        instance.is_active = False
        instance.save()

    @action(detail=False, methods=['get'])
    def low_stock(self, request):
        """Get products with low stock."""
        low_stock_products = self.get_queryset().filter(
            stock_quantity__lte=F('min_stock_level')
        )
        serializer = ProductListSerializer(low_stock_products, many=True)
        return Response(serializer.data)

    @action(detail=False, methods=['get'])
    def out_of_stock(self, request):
        """Get products that are out of stock."""
        out_of_stock_products = self.get_queryset().filter(stock_quantity=0)
        serializer = ProductListSerializer(out_of_stock_products, many=True)
        return Response(serializer.data)

    @action(detail=True, methods=['post'])
    def generate_barcode(self, request, pk=None):
        """Idempotently allocate a namespaced internal Code 128 barcode."""
        product = self.get_object()
        try:
            pack_quantity = int(request.data.get('pack_quantity', 1))
            if pack_quantity < 1:
                raise ValueError
        except (TypeError, ValueError):
            raise ValidationError({'pack_quantity': 'Pack quantity must be a positive integer.'})
        raw_price = request.data.get('selling_price')
        selling_price = None
        if raw_price not in (None, ''):
            try:
                selling_price = Decimal(str(raw_price))
            except (InvalidOperation, TypeError, ValueError):
                raise ValidationError({'selling_price': 'Enter a valid non-negative price.'})
            if selling_price < 0 or selling_price.as_tuple().exponent < -2 or selling_price >= Decimal('10000000000'):
                raise ValidationError({'selling_price': 'Price must be non-negative with at most two decimal places.'})
        mapping = product.barcode_mappings.filter(
            is_active=True, source='internal', pack_quantity=pack_quantity,
        ).first()
        if not mapping:
            role = 'secondary' if product.barcode_mappings.filter(is_active=True, role='primary').exists() else 'primary'
            for _attempt in range(5):
                try:
                    with transaction.atomic():
                        mapping = BarcodeMapping.objects.create(
                            product=product, printed_value=generate_barcode(), symbology='CODE_128',
                            source='internal', role='pack' if pack_quantity > 1 else role,
                            pack_quantity=pack_quantity,
                            selling_price=selling_price,
                        )
                    break
                except (DjangoValidationError, IntegrityError) as exc:
                    # A unique-key race is safe to retry; surface non-collision failures.
                    if _attempt == 4:
                        raise ValidationError({'barcode': 'Could not allocate a unique barcode. Retry the request.'}) from exc
            if mapping is None:
                raise ValidationError({'barcode': 'Could not allocate a unique barcode. Retry the request.'})
            if mapping.role == 'primary':
                product.barcode = mapping.printed_value
                product.save(update_fields=['barcode', 'updated_at'])

        return Response({
            'success': True,
            'product_id': product.id,
            'product_name': product.name,
            'barcode': mapping.printed_value,
            'barcode_mapping': BarcodeMappingSerializer(mapping).data,
        })

    @action(detail=True, methods=['get', 'post'], url_path='barcodes')
    def barcodes(self, request, pk=None):
        product = self.get_object()
        if request.method == 'GET':
            mappings = product.barcode_mappings.all()
            return Response(BarcodeMappingSerializer(mappings, many=True).data)

        serializer = BarcodeMappingSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        mapping = serializer.save(product=product)
        if mapping.role == 'primary' and mapping.is_active:
            product.barcode = mapping.printed_value
            product.save(update_fields=['barcode', 'updated_at'])
        return Response(BarcodeMappingSerializer(mapping).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'], url_path=r'barcodes/(?P<barcode_id>[^/.]+)/retire')
    def retire_barcode(self, request, pk=None, barcode_id=None):
        product = self.get_object()
        mapping = get_object_or_404(product.barcode_mappings, pk=barcode_id, is_active=True)
        mapping.is_active = False
        mapping.retired_at = timezone.now()
        mapping.retired_reason = str(request.data.get('reason', '')).strip()[:255]
        mapping.save(update_fields=['is_active', 'retired_at', 'retired_reason', 'updated_at'])
        if product.barcode == mapping.printed_value:
            replacement = product.barcode_mappings.filter(is_active=True, role='secondary').first()
            product.barcode = replacement.printed_value if replacement else None
            product.save(update_fields=['barcode', 'updated_at'])
        return Response(BarcodeMappingSerializer(mapping).data)

    @action(detail=False, methods=['get'])
    def search_by_barcode(self, request):
        barcode = str(request.query_params.get('barcode', '')).strip()

        if not barcode:
            return Response(
                {'error': 'Barcode is required'},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            lookup_key = normalize_barcode(barcode)
        except DjangoValidationError:
            lookup_key = barcode
        mapping = BarcodeMapping.objects.select_related('product').filter(
            normalized_value=lookup_key, is_active=True, product__is_active=True,
        ).first()

        if not mapping:
            return Response(
                {'error': 'Product not found', 'barcode': barcode},
                status=status.HTTP_404_NOT_FOUND
            )

        payload = ProductSerializer(mapping.product, context={'request': request}).data
        payload['resolved_barcode'] = {
            'id': str(mapping.id),
            'value': mapping.printed_value,
            'symbology': mapping.symbology,
            'source': mapping.source,
            'role': mapping.role,
            'pack_quantity': mapping.pack_quantity,
            'selling_price': str(mapping.selling_price if mapping.selling_price is not None else mapping.product.selling_price),
        }
        return Response(payload)

    @action(detail=False, methods=['post'], url_path='scan-stock')
    def scan_stock(self, request):
        barcode = str(request.data.get('barcode', '')).strip()
        quantity = request.data.get('quantity', 1)
        movement_type = request.data.get('movement_type', 'in')

        if not barcode:
            return Response(
                {'error': 'Barcode is required'},
                status=status.HTTP_400_BAD_REQUEST
            )

        if movement_type not in ['in', 'out']:
            return Response(
                {'error': 'Movement type must be in or out'},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            quantity = int(quantity)
            if quantity <= 0:
                raise ValueError()
        except (ValueError, TypeError):
            return Response(
                {'error': 'Quantity must be a positive integer'},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            with transaction.atomic():
                try:
                    lookup_key = normalize_barcode(barcode)
                except DjangoValidationError:
                    lookup_key = barcode
                mapping = BarcodeMapping.objects.select_for_update().select_related('product').filter(
                    normalized_value=lookup_key, is_active=True, product__is_active=True,
                ).first()
                if not mapping:
                    raise Product.DoesNotExist
                expected_product_id = request.data.get('expected_product_id')
                if expected_product_id and str(expected_product_id) != str(mapping.product_id):
                    return Response(
                        {'error': 'Scanned barcode belongs to a different product.'},
                        status=status.HTTP_409_CONFLICT,
                    )
                product = Product.objects.select_for_update().get(pk=mapping.product_id, is_active=True)
                stock_quantity = quantity * mapping.pack_quantity

                if movement_type == 'out':
                    if product.stock_quantity < stock_quantity:
                        return Response(
                            {'error': 'Insufficient stock'},
                            status=status.HTTP_400_BAD_REQUEST
                        )
                    product.stock_quantity -= stock_quantity
                else:
                    product.stock_quantity += stock_quantity

                product.save(update_fields=[
                    'stock_quantity',
                    'updated_at'
                ])

                movement = StockMovement.objects.create(
                    product=product,
                    movement_type=movement_type,
                    quantity=stock_quantity if movement_type == 'in' else -stock_quantity,
                    reference=str(request.data.get('reference') or f'BARCODE-SCAN-{barcode}').strip()[:100],
                    notes=str(request.data.get('notes') or 'Inventory updated using barcode scanner').strip(),
                    user=request.user
                )

            return Response({
                'success': True,
                'product': product.name,
                'barcode': product.barcode,
                'scanned_barcode': mapping.printed_value,
                'pack_quantity': mapping.pack_quantity,
                'quantity_changed': quantity,
                'stock_units_changed': stock_quantity,
                'movement_type': movement.movement_type,
                'remaining_stock': product.stock_quantity
            })

        except Product.DoesNotExist:
            return Response(
                {'error': 'Product not found'},
                status=status.HTTP_404_NOT_FOUND
            )

    @action(detail=True, methods=['post'])
    def adjust_stock(self, request, pk=None):
        """Apply the add/remove stock adjustment submitted by the product detail UI."""
        adjustment_type = request.data.get('type')
        if adjustment_type not in ['add', 'remove']:
            return Response(
                {'error': 'Type must be add or remove'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            quantity = int(request.data.get('quantity'))
            if quantity <= 0:
                raise ValueError
        except (TypeError, ValueError):
            return Response(
                {'error': 'Quantity must be a positive integer'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        with transaction.atomic():
            product = get_object_or_404(
                self.get_queryset().select_for_update(),
                pk=pk,
            )
            delta = quantity if adjustment_type == 'add' else -quantity
            if product.stock_quantity + delta < 0:
                return Response(
                    {'error': 'Cannot remove more stock than is currently available'},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            product.stock_quantity += delta
            product.save(update_fields=['stock_quantity', 'updated_at'])
            StockMovement.objects.create(
                product=product,
                movement_type='in' if delta > 0 else 'out',
                quantity=delta,
                reference=str(request.data.get('reference', '')).strip(),
                notes=str(request.data.get('notes', '')).strip(),
                user=request.user,
            )

        return Response(ProductSerializer(product, context={'request': request}).data)

    @action(detail=True, methods=['get'])
    def images(self, request, pk=None):
        """Get all images for a specific product."""
        product = self.get_object()
        images = product.images.all()
        serializer = ProductImageSerializer(images, many=True, context={'request': request})
        return Response(serializer.data)

    @action(detail=True, methods=['post'])
    def upload_images(self, request, pk=None):
        """
        Upload one or more images for the product.
        Example:
        POST /api/products/{id}/upload_images/
        Body: { images: [file1, file2, file3] }
        """
        product = self.get_object()
        images = request.FILES.getlist('images')

        if not images:
            return Response({'error': 'No images provided.'}, status=status.HTTP_400_BAD_REQUEST)

        uploaded = []
        for image in images:
            img_obj = ProductImage.objects.create(product=product, image=image)
            uploaded.append(ProductImageSerializer(img_obj, context={'request': request}).data)

        return Response(
            {'message': f'{len(uploaded)} image(s) uploaded successfully.', 'images': uploaded},
            status=status.HTTP_201_CREATED
        )

    @action(detail=True, methods=['delete'], url_path='images/(?P<image_id>[^/.]+)')
    def delete_image(self, request, pk=None, image_id=None):
        """
        Delete a specific image from a product.
        Example:
        DELETE /api/products/{id}/images/{image_id}/
        """
        product = self.get_object()
        try:
            image = product.images.get(id=image_id)
            image.delete()
            return Response({'message': 'Image deleted successfully.'}, status=status.HTTP_204_NO_CONTENT)
        except ProductImage.DoesNotExist:
            return Response({'error': 'Image not found for this product.'},
                            status=status.HTTP_404_NOT_FOUND)

class StockMovementFilter(fieldfilters.FilterSet):
    class Meta:
        model = StockMovement
        fields = ['product', 'movement_type']

# Then in views.py:
class StockMovementViewSet(viewsets.ReadOnlyModelViewSet):
    permission_classes = [IsAuthenticated]
    queryset = StockMovement.objects.select_related('product', 'user')
    serializer_class = StockMovementSerializer
    filter_backends = [DjangoFilterBackend, OrderingFilter]  # mix of django-filter + DRF ordering
    filterset_class = StockMovementFilter
    ordering = ['-created_at']
    pagination_class = StandardResultsSetPagination