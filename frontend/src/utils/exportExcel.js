import * as XLSX from 'xlsx';
import { formatDateTime, formatPaymentMethod } from './utilitys';

function downloadWorkbook(rows, sheetName, filename) {
  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
  XLSX.writeFile(workbook, filename);
}

export function exportProductsToExcel(productsList = []) {
  const rows = productsList.map((p) => ({
    SKU: p.sku || '',
    Barcode: p.barcode || '',
    Name: p.name || '',
    Category: p.category_name || 'Uncategorized',
    'Cost Price (MMK)': Number(p.cost_price || 0),
    'Selling Price (MMK)': Number(p.selling_price || 0),
    'Tax Rate (%)': Number(p.tax_rate || 0),
    'Stock Qty': Number(p.stock_quantity || 0),
    'Min Stock Level': Number(p.min_stock_level || 0),
    Status: p.is_active ? 'Active' : 'Inactive',
  }));
  const dateTag = new Date().toISOString().split('T')[0];
  downloadWorkbook(rows, 'Products', `products-inventory-${dateTag}.xlsx`);
}

export function exportSalesToExcel(salesList = []) {
  const rows = salesList.map((s) => ({
    'Invoice #': s.sale_number || '',
    Date: formatDateTime(s.sale_date),
    Customer: s.customer_name || 'Walk-in Customer',
    Cashier: s.salesperson_name || 'Store Staff',
    Items: Array.isArray(s.items) ? s.items.length : 0,
    'Subtotal (MMK)': Number(s.subtotal || 0),
    'Discount (MMK)': Number(s.discount_amount || 0),
    'Tax (MMK)': Number(s.tax_amount || 0),
    'Total (MMK)': Number(s.total_amount || 0),
    'Paid (MMK)': Number(s.paid_amount || 0),
    'Balance Due (MMK)': Number(s.balance_due || 0),
    'Payment Method': formatPaymentMethod(s.payment_method),
    'Payment Status': (s.payment_status || '').toUpperCase(),
  }));
  const dateTag = new Date().toISOString().split('T')[0];
  downloadWorkbook(rows, 'Sales', `sales-report-${dateTag}.xlsx`);
}

export function exportCustomersToExcel(customersList = []) {
  const rows = customersList.map((c) => ({
    Name: c.name || '',
    Type: (c.customer_type || 'individual').toUpperCase(),
    Email: c.email || '',
    Phone: c.phone || '',
    City: c.city || '',
    'Orders Count': Number(c.orders_count || 0),
    'Total Spent (MMK)': Number(c.total_spent || 0),
    'Credit Limit (MMK)': Number(c.credit_limit || 0),
  }));
  const dateTag = new Date().toISOString().split('T')[0];
  downloadWorkbook(rows, 'Customers', `customers-${dateTag}.xlsx`);
}
