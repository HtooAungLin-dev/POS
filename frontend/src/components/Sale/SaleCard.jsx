import React, { useMemo, useState } from "react";
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  IconButton,
  Stack,
  Typography,
  Avatar,
  Divider,
  Tooltip,
  LinearProgress,
  Alert,
  Collapse,
  alpha,
  useTheme,
} from "@mui/material";
import {
  ReceiptLong,
  Download as DownloadIcon,
  Person,
  CalendarToday,
  Payment,
  Visibility,
  Cancel,
  Delete,
  AccessTime,
  CheckCircle,
  Error,
  TrendingDown,
  MoreTime,
  Block,
  ExpandMore,
  ExpandLess,
  StickyNote2,
} from "@mui/icons-material";
import generateInvoicePDF from "../../utils/invoice";
import {
  formatCurrency,
  formatDate,
  formatDateTime,
  formatPaymentMethod,
} from "../../utils/utilitys";

const SaleCard = ({
  sale,
  companyInfo,
  navigate,
  onAddPayment,
  onCancelSale,
  onDeleteSale,
  onOpenReceipt,
}) => {
  const theme = useTheme();
  const [showAmountBreakdown, setShowAmountBreakdown] = useState(false);
  const [showNotes, setShowNotes] = useState(false);

  const balanceDue = useMemo(() => {
    return parseFloat(sale.total_amount || 0) - parseFloat(sale.paid_amount || 0);
  }, [sale.total_amount, sale.paid_amount]);

  const paymentPercentage = useMemo(() => {
    const total = parseFloat(sale.total_amount || 0);
    if (total <= 0) return 100;
    return Math.min(100, (parseFloat(sale.paid_amount || 0) / total) * 100);
  }, [sale.paid_amount, sale.total_amount]);

  const isOverdue = useMemo(() => {
    if (
      !sale.due_date ||
      sale.payment_status === "paid" ||
      sale.payment_status === "cancelled"
    ) {
      return false;
    }
    return new Date(sale.due_date) < new Date();
  }, [sale.due_date, sale.payment_status]);

  const hasAmountBreakdown = useMemo(() => {
    return sale.discount_amount > 0 || sale.tax_amount > 0;
  }, [sale.discount_amount, sale.tax_amount]);

  const getStatusConfig = (status) => {
    const configs = {
      pending: {
        color: "warning",
        icon: <AccessTime fontSize="small" />,
        label: "Pending",
        textColor: theme.palette.warning.main,
      },
      partial: {
        color: "info",
        icon: <MoreTime fontSize="small" />,
        label: "Partial",
        textColor: theme.palette.info.main,
      },
      paid: {
        color: "success",
        icon: <CheckCircle fontSize="small" />,
        label: "Paid",
        textColor: theme.palette.success.main,
      },
      refunded: {
        color: "error",
        icon: <TrendingDown fontSize="small" />,
        label: "Refunded",
        textColor: theme.palette.error.main,
      },
      cancelled: {
        color: "error",
        icon: <Block fontSize="small" />,
        label: "Cancelled",
        textColor: theme.palette.error.main,
      },
    };
    return configs[status] || configs.pending;
  };

  const getPaymentMethodColor = (method) => {
    const colors = {
      mobile_pay: "#0D9488",
      upi: "#0D9488",
      cash: "#1D4ED8",
      card: "#0284C7",
      bank_transfer: "#475569",
      credit: "#D97706",
    };
    return colors[String(method || "").toLowerCase()] || "#475569";
  };

  const handleDownloadPDF = async () => {
    await generateInvoicePDF(sale, companyInfo);
  };

  const statusConfig = getStatusConfig(sale.payment_status);
  const showPaymentSection = sale.payment_status !== "cancelled";
  const canAddPayment =
    balanceDue > 0 && ["pending", "partial"].includes(sale.payment_status);
  const canCancel = !["paid", "refunded", "cancelled"].includes(
    sale.payment_status
  );

  return (
    <Card
      sx={{
        borderRadius: 2.5,
        border: `1px solid ${theme.palette.divider}`,
        height: "100%",
        display: "flex",
        flexDirection: "column",
        transition: "border-color 0.2s ease",
        "&:hover": {
          borderColor: alpha(theme.palette.primary.main, 0.45),
        },
      }}
    >
      <CardContent
        sx={{ p: 2.5, flex: 1, display: "flex", flexDirection: "column" }}
      >
        <Stack spacing={1.75} sx={{ flex: 1 }}>
          {isOverdue && sale.payment_status !== "paid" && (
            <Alert severity="error" icon={<Error fontSize="small" />}>
              <Typography variant="caption" fontWeight={700}>
                Overdue by{" "}
                {Math.floor(
                  (new Date() - new Date(sale.due_date)) / (1000 * 60 * 60 * 24)
                )}{" "}
                days
              </Typography>
            </Alert>
          )}

          {/* Header */}
          <Stack
            direction="row"
            justifyContent="space-between"
            alignItems="flex-start"
          >
            <Stack direction="row" alignItems="center" spacing={1.5} flex={1}>
              <Avatar
                sx={{
                  width: 38,
                  height: 38,
                  bgcolor: alpha(statusConfig.textColor, 0.12),
                  color: statusConfig.textColor,
                }}
              >
                {statusConfig.icon}
              </Avatar>
              <Box sx={{ minWidth: 0 }}>
                <Stack direction="row" alignItems="center" spacing={1} flexWrap="wrap">
                  <Typography
                    variant="subtitle2"
                    fontWeight={800}
                    color="primary.main"
                    className="font-mono"
                  >
                    {sale.sale_number}
                  </Typography>
                  <Chip
                    label={statusConfig.label}
                    size="small"
                    color={statusConfig.color}
                    sx={{ fontWeight: 700, height: 22 }}
                  />
                </Stack>
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ display: "flex", alignItems: "center", gap: 0.5, mt: 0.25 }}
                >
                  <CalendarToday sx={{ fontSize: 12 }} />
                  {formatDateTime(sale.sale_date)}
                </Typography>
              </Box>
            </Stack>
            <Tooltip title="Delete Sale">
              <IconButton
                onClick={() => onDeleteSale(sale?.id)}
                size="small"
                color="error"
              >
                <Delete fontSize="small" />
              </IconButton>
            </Tooltip>
          </Stack>

          {/* Customer & Cashier */}
          <Box
            sx={{
              p: 1.5,
              borderRadius: 2,
              bgcolor: alpha(theme.palette.primary.main, 0.03),
              border: `1px solid ${theme.palette.divider}`,
            }}
          >
            <Typography variant="subtitle1" fontWeight={700} noWrap>
              {sale.customer_name || "Walk-in Customer"}
            </Typography>
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ display: "flex", alignItems: "center", gap: 0.5, mt: 0.25 }}
            >
              <Person sx={{ fontSize: 13 }} />
              Cashier: {sale.salesperson_name || "Store Staff"}
            </Typography>
            {sale.due_date && (
              <Typography
                variant="caption"
                color="text.secondary"
                sx={{ display: "flex", alignItems: "center", gap: 0.5, mt: 0.25 }}
              >
                <CalendarToday sx={{ fontSize: 12 }} />
                Due: {formatDate(sale.due_date)}
              </Typography>
            )}
          </Box>

          {/* Total & Breakdown */}
          <Box>
            <Stack
              direction="row"
              justifyContent="space-between"
              alignItems="center"
              sx={{ cursor: hasAmountBreakdown ? "pointer" : "default" }}
              onClick={() =>
                hasAmountBreakdown && setShowAmountBreakdown(!showAmountBreakdown)
              }
            >
              <Stack direction="row" alignItems="center" spacing={0.5}>
                <Typography variant="body2" fontWeight={700} color="text.secondary">
                  Total
                </Typography>
                {hasAmountBreakdown && (
                  <IconButton size="small" sx={{ p: 0 }}>
                    {showAmountBreakdown ? (
                      <ExpandLess fontSize="small" />
                    ) : (
                      <ExpandMore fontSize="small" />
                    )}
                  </IconButton>
                )}
              </Stack>
              <Typography
                variant="h6"
                fontWeight={800}
                color="primary.main"
                sx={{ fontVariantNumeric: "tabular-nums" }}
              >
                {formatCurrency(sale.total_amount)}
              </Typography>
            </Stack>

            <Collapse in={showAmountBreakdown} timeout="auto">
              <Stack
                spacing={0.75}
                sx={{
                  mt: 1.25,
                  pt: 1.25,
                  borderTop: `1px dashed ${theme.palette.divider}`,
                }}
              >
                <Stack direction="row" justifyContent="space-between">
                  <Typography variant="caption" color="text.secondary">
                    Subtotal
                  </Typography>
                  <Typography
                    variant="caption"
                    fontWeight={600}
                    sx={{ fontVariantNumeric: "tabular-nums" }}
                  >
                    {formatCurrency(sale.subtotal)}
                  </Typography>
                </Stack>
                {sale.discount_amount > 0 && (
                  <Stack direction="row" justifyContent="space-between">
                    <Typography variant="caption" color="text.secondary">
                      Discount
                    </Typography>
                    <Typography
                      variant="caption"
                      fontWeight={600}
                      color="success.main"
                      sx={{ fontVariantNumeric: "tabular-nums" }}
                    >
                      -{formatCurrency(sale.discount_amount)}
                    </Typography>
                  </Stack>
                )}
                {sale.tax_amount > 0 && (
                  <Stack direction="row" justifyContent="space-between">
                    <Typography variant="caption" color="text.secondary">
                      Tax
                    </Typography>
                    <Typography
                      variant="caption"
                      fontWeight={600}
                      sx={{ fontVariantNumeric: "tabular-nums" }}
                    >
                      {formatCurrency(sale.tax_amount)}
                    </Typography>
                  </Stack>
                )}
              </Stack>
            </Collapse>
          </Box>

          {/* Payment Progress */}
          {showPaymentSection && (
            <Box>
              <Stack
                direction="row"
                justifyContent="space-between"
                alignItems="center"
              >
                <Box>
                  <Typography variant="caption" color="text.secondary" fontWeight={600}>
                    PAID
                  </Typography>
                  <Typography
                    variant="body2"
                    fontWeight={700}
                    color="success.main"
                    sx={{ fontVariantNumeric: "tabular-nums" }}
                  >
                    {formatCurrency(sale.paid_amount)}
                  </Typography>
                </Box>
                {balanceDue > 0 && (
                  <Box textAlign="right">
                    <Typography variant="caption" color="text.secondary" fontWeight={600}>
                      BALANCE DUE
                    </Typography>
                    <Typography
                      variant="body2"
                      fontWeight={700}
                      color="error.main"
                      sx={{ fontVariantNumeric: "tabular-nums" }}
                    >
                      {formatCurrency(balanceDue)}
                    </Typography>
                  </Box>
                )}
              </Stack>

              {balanceDue > 0 && (
                <Box sx={{ mt: 1 }}>
                  <LinearProgress
                    variant="determinate"
                    value={paymentPercentage}
                    sx={{ height: 6, borderRadius: 3 }}
                  />
                </Box>
              )}
            </Box>
          )}

          {sale.refunded_amount > 0 && (
            <Box
              sx={{
                p: 1,
                borderRadius: 1.5,
                border: `1px solid ${alpha(theme.palette.error.main, 0.35)}`,
              }}
            >
              <Stack direction="row" justifyContent="space-between">
                <Typography variant="caption" color="error.main" fontWeight={700}>
                  Refunded
                </Typography>
                <Typography
                  variant="caption"
                  color="error.main"
                  fontWeight={700}
                  sx={{ fontVariantNumeric: "tabular-nums" }}
                >
                  {formatCurrency(sale.refunded_amount)}
                </Typography>
              </Stack>
            </Box>
          )}

          {/* Method & Notes */}
          <Stack
            direction="row"
            spacing={1}
            alignItems="center"
            justifyContent="space-between"
          >
            <Chip
              label={formatPaymentMethod(sale.payment_method)}
              size="small"
              sx={{
                bgcolor: alpha(getPaymentMethodColor(sale.payment_method), 0.12),
                color: getPaymentMethodColor(sale.payment_method),
                fontWeight: 700,
              }}
            />
            <Stack direction="row" spacing={0.5} alignItems="center">
              {sale.credit_issued && (
                <Chip
                  label="Credit Issued"
                  size="small"
                  color="primary"
                  variant="outlined"
                />
              )}
              {sale.notes && (
                <Tooltip title={showNotes ? "Hide notes" : "Show notes"}>
                  <IconButton
                    size="small"
                    onClick={() => setShowNotes(!showNotes)}
                  >
                    <StickyNote2 fontSize="small" />
                  </IconButton>
                </Tooltip>
              )}
            </Stack>
          </Stack>

          {sale.notes && (
            <Collapse in={showNotes} timeout="auto">
              <Box
                sx={{
                  p: 1.25,
                  borderRadius: 1.5,
                  border: `1px solid ${theme.palette.divider}`,
                }}
              >
                <Typography variant="caption" color="text.secondary" fontWeight={700}>
                  Notes
                </Typography>
                <Typography variant="body2">{sale.notes}</Typography>
              </Box>
            </Collapse>
          )}

          <Box sx={{ flexGrow: 1 }} />

          <Divider />

          {/* Actions */}
          <Stack spacing={1}>
            <Stack direction="row" spacing={1}>
              <Button
                variant="contained"
                startIcon={<ReceiptLong />}
                onClick={() => onOpenReceipt?.(sale)}
                size="small"
                fullWidth
              >
                Receipt
              </Button>
              <Button
                variant="outlined"
                startIcon={<DownloadIcon />}
                onClick={handleDownloadPDF}
                size="small"
                fullWidth
              >
                PDF
              </Button>
              <Button
                variant="outlined"
                color="secondary"
                startIcon={<Visibility />}
                onClick={() => navigate(`/sales/${sale.id}`)}
                size="small"
                fullWidth
              >
                View
              </Button>
            </Stack>

            {(canAddPayment || canCancel) && (
              <Stack direction="row" spacing={1}>
                {canAddPayment && (
                  <Button
                    variant="contained"
                    color="success"
                    startIcon={<Payment />}
                    onClick={() => onAddPayment(sale)}
                    size="small"
                    fullWidth
                  >
                    Add Payment
                  </Button>
                )}
                {canCancel && (
                  <Button
                    variant="outlined"
                    color="warning"
                    startIcon={<Cancel />}
                    onClick={() => onCancelSale(sale)}
                    size="small"
                    sx={{ minWidth: canAddPayment ? 105 : "100%" }}
                  >
                    Cancel
                  </Button>
                )}
              </Stack>
            )}
          </Stack>
        </Stack>
      </CardContent>
    </Card>
  );
};

export default SaleCard;