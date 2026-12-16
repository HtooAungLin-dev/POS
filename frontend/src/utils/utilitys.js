export const formatCurrency = (value, options = {}) => {
  const { decimals = 0, showCode = true } = options;
  const num = Number(value ?? 0);
  const safeNum = Number.isFinite(num) ? num : 0;
  const formatted = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(Math.abs(safeNum));

  const prefix = safeNum < 0 ? '-' : '';
  return showCode ? `${prefix}${formatted} MMK` : `${prefix}${formatted}`;
};

export const formatCompactMMK = (value) => {
  const num = Number(value ?? 0);
  if (!Number.isFinite(num)) return '0 MMK';
  const abs = Math.abs(num);
  const sign = num < 0 ? '-' : '';
  if (abs >= 1_000_000) {
    return `${sign}${(abs / 1_000_000).toFixed(1)}M MMK`;
  }
  if (abs >= 1_000) {
    return `${sign}${Math.round(abs / 1_000)}K MMK`;
  }
  return `${sign}${Math.round(abs)} MMK`;
};

export const formatNumber = (value) => {
  const num = Number(value ?? 0);
  return new Intl.NumberFormat('en-US').format(Number.isFinite(num) ? num : 0);
};

export const formatDate = (dateString) => {
  if (!dateString) return '-';
  const d = new Date(dateString);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

export const getShortDate = (dateString) => {
  if (!dateString) return '-';
  const d = new Date(dateString);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
};

export const formatDateTime = (dateString) => {
  if (!dateString) return '-';
  const d = new Date(dateString);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const PAYMENT_METHOD_LABELS = {
  cash: 'Cash',
  mobile_pay: 'KBZPay / Mobile Pay',
  card: 'Card',
  bank_transfer: 'Bank Transfer',
  credit: 'Credit',
  upi: 'Mobile Pay',
  cheque: 'Cheque',
};

export const formatPaymentMethod = (method) => {
  if (!method) return 'Cash';
  return PAYMENT_METHOD_LABELS[method] || method.replace('_', ' ').toUpperCase();
};