from rest_framework import serializers
from decimal import Decimal
from django.db import transaction
from .models import Sale, SaleItem
from apps.inventory.models import BarcodeMapping, StockMovement
from apps.inventory.serializers import ProductListSerializer
from apps.customers.serializers import CustomerSerializer
from apps.customers.models import Customer


class WalkInCustomerField(serializers.PrimaryKeyRelatedField):
    """Accept the POS sentinel values for a sale without a named customer."""

    def to_internal_value(self, data):
        if data in (0, '0', 'walkin', 'walk-in', None, ''):
            return None
        return super().to_internal_value(data)

class SaleItemSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(read_only=True)
    product_sku = serializers.CharField(read_only=True)
    id = serializers.UUIDField(required=False)  # Make id explicitly writable
    barcode_mapping = serializers.PrimaryKeyRelatedField(
        queryset=BarcodeMapping.objects.all(), required=False, allow_null=True
    )
    
    class Meta:
        model = SaleItem
        fields = [
            'id', 'product', 'product_name', 'product_sku', 'barcode_mapping',
            'barcode_value', 'stock_unit_factor',
            'quantity', 'unit_price', 'discount_percent', 
            'tax_rate', 'line_total'
        ]
        read_only_fields = ['line_total', 'product_name', 'product_sku', 'barcode_value', 'stock_unit_factor']
        extra_kwargs = {
            'id': {'read_only': False, 'required': False}
        }

    def validate(self, attrs):
        mapping = attrs.get('barcode_mapping')
        product = attrs.get('product', getattr(self.instance, 'product', None))
        if mapping and product and mapping.product_id != product.pk:
            raise serializers.ValidationError({'barcode_mapping': 'Barcode does not belong to the selected product.'})
        if mapping and not mapping.is_active:
            sale = getattr(self.root, 'instance', None)
            item_id = attrs.get('id')
            if not sale or not item_id or not sale.items.filter(pk=item_id, barcode_mapping=mapping).exists():
                raise serializers.ValidationError({'barcode_mapping': 'Retired barcodes cannot be used for new sales.'})
        return attrs

class SaleSerializer(serializers.ModelSerializer):
    items = SaleItemSerializer(many=True, read_only=True)
    customer = WalkInCustomerField(queryset=Customer.objects.all(), required=False, allow_null=True)
    customer_details = CustomerSerializer(source='customer', read_only=True)
    salesperson_name = serializers.CharField(source='salesperson.get_full_name', read_only=True)
    balance_due = serializers.DecimalField(
        max_digits=12, 
        decimal_places=2, 
        read_only=True
    )
    
    class Meta:
        model = Sale
        fields = [
            'id', 'sale_number', 'customer_details',
            'customer', 'sale_date', 'due_date', 'items', 'subtotal',
            'tax_amount', 'discount_amount', 'extra_discount', 'total_amount',
            'paid_amount', 'balance_due', 'payment_status',
            'payment_method', 'notes', 'salesperson', 
            'salesperson_name', 'created_at', 'updated_at'
        ]
        read_only_fields = [
            'sale_number', 'subtotal', 'tax_amount', 
            'discount_amount', 'total_amount', 'balance_due'
        ]

class CreateSaleSerializer(serializers.ModelSerializer):
    items = SaleItemSerializer(many=True)
    customer = WalkInCustomerField(queryset=Customer.objects.all(), required=False, allow_null=True)
    paid_amount = serializers.DecimalField(max_digits=12, decimal_places=2, required=False, min_value=Decimal('0'))
    extra_discount = serializers.DecimalField(max_digits=12, decimal_places=2, required=False, min_value=Decimal('0'))
    amount_tendered = serializers.DecimalField(
        max_digits=12, decimal_places=2, required=False, min_value=Decimal('0'), write_only=True
    )
    
    class Meta:
        model = Sale
        fields = [
            'customer', 'payment_method', 'notes', 'items', 'due_date',
            'extra_discount', 'paid_amount', 'amount_tendered',
        ]

    def validate(self, attrs):
        items = attrs.get('items', [])
        extra_discount = attrs.get('extra_discount', Decimal('0'))
        paid_amount = attrs.get('paid_amount', Decimal('0'))

        if items:
            gross_total = Decimal('0')
            for item in items:
                subtotal = Decimal(item['quantity']) * item['unit_price']
                line_discount = (subtotal * item.get('discount_percent', Decimal('0')) / Decimal('100'))
                taxable = subtotal - line_discount
                tax = taxable * item.get('tax_rate', Decimal('0')) / Decimal('100')
                gross_total += (taxable + tax).quantize(Decimal('0.01'))

            if extra_discount > gross_total:
                raise serializers.ValidationError({
                    'extra_discount': 'Extra discount cannot exceed the sale total.'
                })

            if paid_amount > gross_total - extra_discount:
                raise serializers.ValidationError({
                    'paid_amount': 'Paid amount cannot exceed the sale total.'
                })
        return attrs
    
    @transaction.atomic
    def create(self, validated_data):
        items_data = validated_data.pop('items')
        validated_data.pop('amount_tendered', None)
        validated_data['salesperson'] = self.context['request'].user
        sale = Sale.objects.create(**validated_data)
        
        for item_data in items_data:
            product = item_data['product']
            product = type(product).objects.select_for_update().get(pk=product.pk)
            quantity = item_data['quantity']
            mapping = item_data.get('barcode_mapping')
            stock_factor = mapping.pack_quantity if mapping else 1
            base_quantity = quantity * stock_factor
            
            # Check stock availability
            if product.stock_quantity < base_quantity:
                raise serializers.ValidationError(
                    f"Insufficient stock for {product.name}. Available: {product.stock_quantity}"
                )
            
            # Create sale item
            SaleItem.objects.create(sale=sale, **{**item_data, 'product': product})
            
            # Update product stock
            product.stock_quantity -= base_quantity
            product.save()
            
            # Create stock movement record
            StockMovement.objects.create(
                product=product,
                movement_type='sale',
                quantity=-base_quantity,
                reference=sale.sale_number,
                user=self.context['request'].user
            )
        
        sale.save()
        return sale

    @transaction.atomic
    def update(self, instance, validated_data):
        """Handle sale updates with proper stock management"""
        # Prevent update if sale is cancelled or refunded
        if instance.payment_status in ['cancelled', 'refunded']:
            raise serializers.ValidationError(
                f"Cannot update a {instance.payment_status} sale"
            )
        
        items_data = validated_data.pop('items', None)
        # Payments are recorded through the add_payment endpoint, not sale edits.
        validated_data.pop('paid_amount', None)
        validated_data.pop('amount_tendered', None)
        
        # Update sale basic fields
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        
        if items_data is not None:
            self._update_sale_items(instance, items_data)
        
        instance.save()
        return instance
    
    def _update_sale_items(self, sale, items_data):
        """Update sale items with stock restoration and adjustment"""
        # Get existing item IDs from the request
        incoming_item_ids = {item.get('id') for item in items_data if item.get('id')}
        existing_items = {item.id: item for item in sale.items.all()}
        
        # Delete items not in the incoming data (restore their stock)
        for item_id, existing_item in existing_items.items():
            if item_id not in incoming_item_ids:
                # Restore stock for deleted item
                product = existing_item.product
                base_quantity = existing_item.quantity * existing_item.stock_unit_factor
                product.stock_quantity += base_quantity
                product.save()
                
                # Create stock movement record
                StockMovement.objects.create(
                    product=product,
                    movement_type='sale_update',
                    quantity=base_quantity,
                    reference=f"Update-{sale.sale_number}",
                    user=self.context['request'].user,
                    notes=f"Item removed from sale"
                )
                
                existing_item.delete()
        
        # Process incoming items
        for item_data in items_data:
            item_id = item_data.get('id')
            product = item_data['product']
            product = type(product).objects.select_for_update().get(pk=product.pk)
            new_quantity = item_data['quantity']
            new_mapping = item_data.get('barcode_mapping')
            new_factor = new_mapping.pack_quantity if new_mapping else 1
            new_base_quantity = new_quantity * new_factor
            
            if item_id and item_id in existing_items:
                # Update existing item
                existing_item = existing_items[item_id]
                old_quantity = existing_item.quantity
                old_product = existing_item.product
                old_base_quantity = old_quantity * existing_item.stock_unit_factor
                
                # Handle product change
                if old_product.id != product.id:
                    # Restore stock for old product
                    old_product.stock_quantity += old_base_quantity
                    old_product.save()
                    
                    StockMovement.objects.create(
                        product=old_product,
                        movement_type='sale_update',
                        quantity=old_base_quantity,
                        reference=f"Update-{sale.sale_number}",
                        user=self.context['request'].user,
                        notes="Product changed in sale"
                    )
                    
                    # Check stock for new product (only the new quantity needed)
                    if product.stock_quantity < new_base_quantity:
                        raise serializers.ValidationError(
                            f"Insufficient stock for {product.name}. Available: {product.stock_quantity}"
                        )
                    
                    # Deduct stock for new product
                    product.stock_quantity -= new_base_quantity
                    product.save()
                    
                    StockMovement.objects.create(
                        product=product,
                        movement_type='sale_update',
                        quantity=-new_base_quantity,
                        reference=f"Update-{sale.sale_number}",
                        user=self.context['request'].user,
                        notes="Product changed in sale"
                    )
                    
                elif new_base_quantity != old_base_quantity or new_mapping != existing_item.barcode_mapping:
                    # Pack size or quantity changed; reconcile the base-unit delta.
                    quantity_diff = new_base_quantity - old_base_quantity
                    
                    # Only check stock availability if quantity is INCREASING
                    if quantity_diff > 0:
                        if product.stock_quantity < quantity_diff:
                            raise serializers.ValidationError(
                                f"Insufficient stock for {product.name}. "
                                f"Available: {product.stock_quantity}, Need additional: {quantity_diff}"
                            )
                    
                    # Update stock by the difference (positive or negative)
                    product.stock_quantity -= quantity_diff
                    product.save()
                    
                    # Create stock movement
                    StockMovement.objects.create(
                        product=product,
                        movement_type='sale_update',
                        quantity=-quantity_diff,
                        reference=f"Update-{sale.sale_number}",
                        user=self.context['request'].user,
                        notes=f"Base stock changed by {quantity_diff} units"
                    )
                
                # Update item fields
                for attr, value in item_data.items():
                    if attr != 'id':
                        setattr(existing_item, attr, value)
                existing_item.stock_unit_factor = new_factor
                existing_item.barcode_value = new_mapping.printed_value if new_mapping else ''
                existing_item.save()
                
            else:
                # New item being added
                if product.stock_quantity < new_base_quantity:
                    raise serializers.ValidationError(
                        f"Insufficient stock for {product.name}. Available: {product.stock_quantity}"
                    )
                
                # Create new item
                SaleItem.objects.create(sale=sale, **{**item_data, 'product': product})
                
                # Update stock
                product.stock_quantity -= new_base_quantity
                product.save()
                
                # Create stock movement
                StockMovement.objects.create(
                    product=product,
                    movement_type='sale_update',
                    quantity=-new_base_quantity,
                    reference=f"Update-{sale.sale_number}",
                    user=self.context['request'].user,
                    notes="New item added to sale"
                )

    def validate_items(self, items):
        if not items:
            raise serializers.ValidationError("At least one item is required")
        
        # Check for duplicate products in the same sale
        seen_lines = {}
        
        for idx, item in enumerate(items):
            product_id = item['product'].id
            mapping = item.get('barcode_mapping')
            line_key = (product_id, mapping.id if mapping else None)
            
            if line_key in seen_lines:
                raise serializers.ValidationError({
                    'items': f"Product '{item['product'].name}' appears multiple times in the sale. "
                    f"Please update the quantity of the existing item (item #{seen_lines[line_key] + 1}) "
                    f"instead of adding it again."
                })
            
            seen_lines[line_key] = idx
        
        return items