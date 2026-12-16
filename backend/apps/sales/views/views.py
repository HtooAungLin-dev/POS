from rest_framework import viewsets, status, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from django_filters.rest_framework import DjangoFilterBackend
from django.utils import timezone
from django.db.models import Sum, Count, F, Q, Avg, Case, When, DecimalField, IntegerField, FloatField, Value
from django.db.models.functions import TruncDay, Coalesce, Cast
from ..models import Sale, SaleItem
from ..serializers import SaleSerializer, CreateSaleSerializer
from datetime import timedelta, datetime
from decimal import Decimal
import logging
from config.pagination import StandardResultsSetPagination
from decimal import Decimal, ROUND_HALF_UP
from django.db import transaction

logger = logging.getLogger(__name__)

class SaleViewSet(viewsets.ModelViewSet):
    queryset = Sale.objects.filter(
        is_active=True, 
        payment_status__in=['pending', 'partial', 'paid', 'refunded']
    ).select_related('customer', 'salesperson').prefetch_related('items__product')
    
    filter_backends = [DjangoFilterBackend, filters.OrderingFilter, filters.SearchFilter]
    filterset_fields = {
        'customer': ['exact'],
        'payment_status': ['exact', 'in'],
        'payment_method': ['exact'],
        'sale_date': ['date', 'date__gte', 'date__lte'],
        'total_amount': ['gte', 'lte'],
    }
    search_fields = ['sale_number', 'customer__name', 'notes']
    ordering_fields = ['sale_date', 'total_amount', 'created_at']
    ordering = ['-created_at']
    pagination_class = StandardResultsSetPagination

    def get_queryset(self):
        """Override to exclude cancelled sales by default, but include for retrieve"""
        base_queryset = Sale.objects.filter(is_active=True).select_related(
            'customer', 'salesperson'
        ).prefetch_related('items__product')

        # For list view, include cancelled only if explicitly requested
        if self.action == 'list':
            include_cancelled = self.request.query_params.get('include_cancelled') == 'true'
            return base_queryset if include_cancelled else base_queryset.exclude(payment_status='cancelled')

        # For retrieve or any other detail view, always include cancelled sales
        return base_queryset
    
    def get_serializer_class(self):
        if self.action in ['create', 'update', 'partial_update']:
            return CreateSaleSerializer
        return SaleSerializer
    
    def perform_update(self, serializer):
        """Ensure user context is available for updates"""
        serializer.save()

    def perform_create(self, serializer):
        serializer.save(salesperson=self.request.user)

    def create(self, request, *args, **kwargs):
        """Return the complete sale representation expected by the receipt UI."""
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        self.perform_create(serializer)
        headers = self.get_success_headers(serializer.data)
        response_serializer = SaleSerializer(
            serializer.instance,
            context=self.get_serializer_context(),
        )
        return Response(response_serializer.data, status=status.HTTP_201_CREATED, headers=headers)

    def list(self, request, *args, **kwargs):
        response = super().list(request, *args, **kwargs)
        if isinstance(response.data, dict) and 'results' in response.data:
            summary_queryset = self.filter_queryset(self.get_queryset())
            totals = summary_queryset.aggregate(
                total_sales_count=Count('id'),
                gross_revenue=Sum('total_amount'),
                total_paid=Sum('paid_amount'),
                total_outstanding=Sum(F('total_amount') - F('paid_amount') - F('refunded_amount')),
            )
            response.data['summary'] = {
                'total_sales_count': totals['total_sales_count'] or 0,
                'revenue_metrics': {
                    'gross_revenue': str(totals['gross_revenue'] or Decimal('0.00')),
                },
                'payment_metrics': {
                    'total_paid': str(totals['total_paid'] or Decimal('0.00')),
                    'total_outstanding': str(totals['total_outstanding'] or Decimal('0.00')),
                },
            }
        return response
    
    def parse_date(self, date_str):
        """Parse date string to date object"""
        if not date_str:
            return None
        try:
            return datetime.strptime(date_str, '%Y-%m-%d').date()
        except ValueError:
            logger.warning(f"Invalid date format: {date_str}")
            return None

    def _date_filtered_sales(self, request):
        queryset = self.filter_queryset(self.get_queryset())
        start_date = self.parse_date(request.query_params.get('start_date'))
        end_date = self.parse_date(request.query_params.get('end_date'))
        if start_date:
            queryset = queryset.filter(sale_date__date__gte=start_date)
        if end_date:
            queryset = queryset.filter(sale_date__date__lte=end_date)
        return queryset

    @action(detail=False, methods=['get'])
    def today_sales(self, request):
        queryset = self.get_queryset().filter(sale_date__date=timezone.localdate())
        return Response(SaleSerializer(queryset, many=True, context=self.get_serializer_context()).data)

    @action(detail=False, methods=['get'])
    def daily_summary(self, request):
        today = timezone.localdate()
        queryset = self.get_queryset().filter(sale_date__date=today).exclude(
            payment_status__in=['cancelled', 'refunded']
        )
        totals = queryset.aggregate(
            sales_count=Count('id'),
            gross_revenue=Sum('total_amount'),
        )
        by_method = {
            method: {'count': 0, 'amount': '0.00'}
            for method, _label in Sale.PAYMENT_METHOD_CHOICES
        }
        method_totals = queryset.values('payment_method').annotate(
            count=Count('id'), amount=Sum('total_amount')
        )
        for item in method_totals:
            by_method[item['payment_method']] = {
                'count': item['count'],
                'amount': str(item['amount'] or Decimal('0.00')),
            }
        return Response({
            'date': today.isoformat(),
            'sales_count': totals['sales_count'] or 0,
            'gross_revenue': str(totals['gross_revenue'] or Decimal('0.00')),
            'by_method': by_method,
        })

    @action(detail=False, methods=['get'])
    def sales_report(self, request):
        queryset = self._date_filtered_sales(request)
        page = self.paginate_queryset(queryset)
        sales = page if page is not None else queryset
        payload = SaleSerializer(sales, many=True, context=self.get_serializer_context()).data
        if page is not None:
            response = self.get_paginated_response(payload)
            response.data['summary'] = self._build_report_summary(queryset)
            return response
        return Response({'results': payload, 'summary': self._build_report_summary(queryset)})

    @action(detail=False, methods=['get'])
    def dashboard(self, request):
        queryset = self._date_filtered_sales(request)
        return Response(self._build_report_summary(queryset))

    def _build_report_summary(self, queryset):
        totals = queryset.aggregate(
            total_sales_count=Count('id'),
            gross_revenue=Sum('total_amount'),
            total_paid=Sum('paid_amount'),
            total_outstanding=Sum(F('total_amount') - F('paid_amount') - F('refunded_amount')),
        )
        return {
            'total_sales_count': totals['total_sales_count'] or 0,
            'revenue_metrics': {
                'gross_revenue': str(totals['gross_revenue'] or Decimal('0.00')),
            },
            'payment_metrics': {
                'total_paid': str(totals['total_paid'] or Decimal('0.00')),
                'total_outstanding': str(totals['total_outstanding'] or Decimal('0.00')),
            },
        }

    def destroy(self, request, *args, **kwargs):
        """Soft delete and restore stock (calls cancel_sale first if needed)"""
        instance = self.get_object()

        # If sale is not already cancelled, cancel it first
        if instance.payment_status != 'cancelled':
            refund_flag = str(request.query_params.get('refund', 'false')).lower() == 'true'
            credit_flag = str(request.query_params.get('credit', 'false')).lower() == 'true'

            success, message = instance.cancel_sale(refund=refund_flag, credit=credit_flag)
            if not success:
                return Response({"error": message}, status=status.HTTP_400_BAD_REQUEST)

        # Then soft delete
        instance.is_active = False
        instance.save(update_fields=["is_active"])

        return Response({"detail": "Sale cancelled and soft-deleted successfully."}, status=status.HTTP_200_OK)
    
    @action(detail=True, methods=['post'])
    @transaction.atomic
    def add_payment(self, request, pk=None):
        """Add payment to sale"""
        sale = self.get_object()
        
        # Prevent payment to cancelled or refunded sales
        if sale.payment_status in ['cancelled', 'refunded']:
            return Response(
                {'error': f'Cannot add payment to a {sale.payment_status} sale'}, 
                status=status.HTTP_400_BAD_REQUEST
            )
        
        amount = request.data.get('amount')
        payment_method = request.data.get('payment_method')

        if not amount:
            return Response(
                {'error': 'Amount is required'}, 
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            amount = Decimal(str(amount)).quantize(
                Decimal('0.01'), rounding=ROUND_HALF_UP
            )
            if amount <= 0:
                raise ValueError("Amount must be positive")
        except (ValueError, Exception) as e:
            return Response(
                {'error': f'Invalid amount: {str(e)}'}, 
                status=status.HTTP_400_BAD_REQUEST
            )

        # Calculate current balance due
        balance_due = sale.balance_due
        
        if amount > balance_due:
            return Response(
                {
                    'error': 'Amount exceeds balance due',
                    'balance_due': str(balance_due),
                    'requested_amount': str(amount)
                }, 
                status=status.HTTP_400_BAD_REQUEST
            )

        # Update paid amount
        sale.paid_amount = (
            Decimal(str(sale.paid_amount)) + amount
        ).quantize(Decimal('0.01'), rounding=ROUND_HALF_UP)
        
        # Update payment method if provided
        if payment_method:
            sale.payment_method = payment_method
        
        # Save will automatically update payment_status via update_payment_status()
        sale.save()
        
        # Optional: Create payment transaction record
        try:
            from apps.payments.models import Payment
            Payment.objects.create(
                sale=sale,
                amount=amount,
                payment_method=payment_method or sale.payment_method,
                user=request.user
            )
        except ImportError:
            pass  # Payment model doesn't exist yet
        
        # Return updated sale data
        serializer = self.get_serializer(sale)
        return Response({
            'message': 'Payment added successfully',
            'payment_amount': str(amount),
            'total_paid': str(sale.paid_amount),
            'balance_due': str(sale.balance_due),
            'payment_status': sale.payment_status,
            'sale': serializer.data
        }, status=status.HTTP_200_OK)

    @action(detail=True, methods=['post'])
    def cancel_sale(self, request, pk=None):
        """
        Cancel a sale and restore stock.
        For partially paid sales you must pass either ?refund=true or ?credit=true.
        """
        sale = self.get_object()

        # Check flags from query params
        refund_flag = str(request.query_params.get('refund', 'false')).lower() == 'true'
        credit_flag = str(request.query_params.get('credit', 'false')).lower() == 'true'
        
        success, message = sale.cancel_sale(refund=refund_flag, credit=credit_flag)
    
        if not success:
            return Response({'error': message}, status=status.HTTP_400_BAD_REQUEST)

        return Response({
            'message': message,
            'sale': self.get_serializer(sale).data
        })