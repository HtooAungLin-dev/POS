import React, { useState } from 'react';
import ReactDOM from 'react-dom';
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  Stack,
  Typography,
} from '@mui/material';
import { Close, PictureAsPdf, Print, ReceiptLong } from '@mui/icons-material';
import { BarcodeSvg } from '../Barcode/BarcodeDisplay';
import { formatCurrency, formatDateTime, formatPaymentMethod } from '../../utils/utilitys';
import { generateInvoicePDF } from '../../utils/invoice';

const ReceiptPaper = ({ sale, business }) => {
  if (!sale) return null;
  const shopName = business?.name || 'POS Master Retail';
  const shopAddress = business?.address || 'Bahan Township, Yangon, Myanmar';
  const shopPhone = business?.phone || '+95 9 4210 88765';
  const items = sale.items || [];

  return (
    <Box
      sx={{
        width: '100%',
        maxWidth: 320,
        mx: 'auto',
        p: 2,
        bgcolor: '#FFFFFF',
        color: '#0F172A',
        fontFamily: "'JetBrains Mono', monospace",
        border: '1px solid #E2E8F0',
        borderRadius: 1.5,
      }}
    >
      <Box sx={{ textAlign: 'center', mb: 1.5 }}>
        <Typography sx={{ fontWeight: 800, fontSize: '1rem', color: '#0F172A' }}>
          {shopName}
        </Typography>
        <Typography sx={{ fontSize: '0.7rem', color: '#475569', whiteSpace: 'pre-line' }}>
          {shopAddress}
        </Typography>
        <Typography sx={{ fontSize: '0.7rem', color: '#475569' }}>
          Tel: {shopPhone}
        </Typography>
        {business?.gstin && (
          <Typography sx={{ fontSize: '0.68rem', color: '#475569' }}>
            Tax ID: {business.gstin}
          </Typography>
        )}
      </Box>

      <Divider sx={{ borderStyle: 'dashed', borderColor: '#94A3B8', my: 1 }} />

      <Stack spacing={0.4} sx={{ fontSize: '0.72rem' }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
          <span>Receipt:</span>
          <strong>{sale.sale_number}</strong>
        </Box>
        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
          <span>Date:</span>
          <span>{formatDateTime(sale.sale_date)}</span>
        </Box>
        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
          <span>Customer:</span>
          <span>{sale.customer_name || 'Walk-in Customer'}</span>
        </Box>
        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
          <span>Cashier:</span>
          <span>{sale.salesperson_name || 'Staff'}</span>
        </Box>
      </Stack>

      <Divider sx={{ borderStyle: 'dashed', borderColor: '#94A3B8', my: 1 }} />

      <Stack spacing={0.8}>
        {items.map((item, idx) => (
          <Box key={item.id || idx} sx={{ fontSize: '0.74rem' }}>
            <Typography sx={{ fontWeight: 700, fontSize: '0.74rem', color: '#0F172A' }}>
              {item.product_name}
            </Typography>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', color: '#334155' }}>
              <span>
                {item.quantity} × {formatCurrency(item.unit_price)}
                {Number(item.discount_percent) > 0 ? ` (-${item.discount_percent}%)` : ''}
              </span>
              <strong>{formatCurrency(item.line_total)}</strong>
            </Box>
          </Box>
        ))}
      </Stack>

      <Divider sx={{ borderStyle: 'dashed', borderColor: '#94A3B8', my: 1 }} />

      <Stack spacing={0.4} sx={{ fontSize: '0.74rem' }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
          <span>Subtotal</span>
          <span>{formatCurrency(sale.subtotal)}</span>
        </Box>
        {Number(sale.discount_amount) > 0 && (
          <Box sx={{ display: 'flex', justifyContent: 'space-between', color: '#059669' }}>
            <span>Discount</span>
            <span>-{formatCurrency(sale.discount_amount)}</span>
          </Box>
        )}
        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
          <span>Commercial Tax</span>
          <span>{formatCurrency(sale.tax_amount)}</span>
        </Box>
        <Divider sx={{ my: 0.5, borderColor: '#CBD5E1' }} />
        <Box sx={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', fontWeight: 800 }}>
          <span>TOTAL</span>
          <span>{formatCurrency(sale.total_amount)}</span>
        </Box>
        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
          <span>Payment ({formatPaymentMethod(sale.payment_method)})</span>
          <span>{formatCurrency(sale.amount_tendered ?? sale.paid_amount)}</span>
        </Box>
        {Number(sale.change_due) > 0 && (
          <Box sx={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
            <span>Change Due</span>
            <span>{formatCurrency(sale.change_due)}</span>
          </Box>
        )}
        {Number(sale.balance_due) > 0 && (
          <Box sx={{ display: 'flex', justifyContent: 'space-between', color: '#DC2626', fontWeight: 700 }}>
            <span>Balance Due</span>
            <span>{formatCurrency(sale.balance_due)}</span>
          </Box>
        )}
      </Stack>

      <Divider sx={{ borderStyle: 'dashed', borderColor: '#94A3B8', my: 1.5 }} />

      <Box sx={{ display: 'flex', justifyContent: 'center', mb: 1 }}>
        <BarcodeSvg value={sale.sale_number} height={34} barWidth={1.2} fontSize={10} />
      </Box>

      <Typography
        sx={{
          textAlign: 'center',
          fontSize: '0.68rem',
          color: '#475569',
        }}
      >
        Thank you for shopping with us!
      </Typography>
    </Box>
  );
};

const ThermalReceiptDialog = ({ open, onClose, sale, business }) => {
  const [printingActive, setPrintingActive] = useState(false);

  const handlePrint = () => {
    setPrintingActive(true);
    document.body.classList.add('pos-printing');
    const cleanup = () => {
      document.body.classList.remove('pos-printing');
      setPrintingActive(false);
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    setTimeout(() => {
      window.print();
      setTimeout(cleanup, 1000);
    }, 80);
  };

  const handleDownloadPdf = async () => {
    if (!sale) return;
    await generateInvoicePDF(sale, business);
  };

  const printPortalRoot =
    typeof document !== 'undefined' ? document.getElementById('pos-print-root') : null;

  return (
    <>
      <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
        <DialogTitle
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <Stack direction="row" spacing={1} alignItems="center">
            <ReceiptLong color="primary" />
            <Typography variant="h6" fontWeight={700}>
              80mm Thermal Receipt
            </Typography>
          </Stack>
          <IconButton size="small" onClick={onClose}>
            <Close fontSize="small" />
          </IconButton>
        </DialogTitle>

        <DialogContent sx={{ bgcolor: 'background.default', py: 2.5 }}>
          <ReceiptPaper sale={sale} business={business} />
        </DialogContent>

        <DialogActions sx={{ px: 3, py: 2, justifyContent: 'space-between' }}>
          <Button
            variant="outlined"
            startIcon={<PictureAsPdf />}
            onClick={handleDownloadPdf}
          >
            A4 PDF
          </Button>
          <Stack direction="row" spacing={1}>
            <Button onClick={onClose} color="inherit">
              Close
            </Button>
            <Button variant="contained" startIcon={<Print />} onClick={handlePrint}>
              Print Receipt
            </Button>
          </Stack>
        </DialogActions>
      </Dialog>

      {printingActive &&
        printPortalRoot &&
        ReactDOM.createPortal(
          <div style={{ width: '80mm', margin: '0 auto', background: '#FFFFFF' }}>
            <ReceiptPaper sale={sale} business={business} />
          </div>,
          printPortalRoot
        )}
    </>
  );
};

export default ThermalReceiptDialog;
