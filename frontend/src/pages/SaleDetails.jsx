import React, { useMemo, useState } from "react";
import {
  Box,
  Button,
  Card,
  CardContent,
  Grid,
  Typography,
  Divider,
  Paper,
  Chip,
  Avatar,
  useTheme,
  alpha,
  Skeleton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Alert,
  LinearProgress,
} from "@mui/material";
import {
  ArrowBack,
  Edit,
  Delete,
  Download,
  Payment,
  Person,
  Receipt,
  Store,
  AttachMoney,
  Warning,
  CheckCircle,
  Error,
  AccessTime,
  MoreTime,
  TrendingDown,
  Block,
  Today,
  Phone,
  Email,
  ReceiptLong,
} from "@mui/icons-material";
import { useNavigate, useParams } from "react-router-dom";
import { useSale } from "../hooks/useSWR";
import PaymentModal from "../components/Sale/PaymentModal";
import ThermalReceiptDialog from "../components/Sale/ThermalReceiptDialog";
import DeleteConfirmDialog from "../components/Customers/DeleteConfirmDialog";
import CustomSnackbar from "../components/CustomSnackbar";
import { useSalesState } from "../hooks/useSalesState";
import {
  formatCurrency,
  formatDate,
  formatDateTime,
  formatPaymentMethod,
} from "../utils/utilitys";

const SaleDetails = () => {
  const theme = useTheme();
  const navigate = useNavigate();
  const { id } = useParams();
  const { data: sale, isLoading: loading, error, mutate } = useSale(id);
  const [receiptOpen, setReceiptOpen] = useState(false);

  const salesState = useSalesState({
    onDeleted: () => navigate("/sales"),
  });

  const balanceDue = useMemo(() => {
    if (!sale) return 0;
    return Math.max(
      0,
      parseFloat(sale.total_amount || 0) - parseFloat(sale.paid_amount || 0)
    );
  }, [sale]);

  const paymentPercentage = useMemo(() => {
    if (!sale || parseFloat(sale.total_amount) === 0) return 100;
    return Math.min(
      100,
      (parseFloat(sale.paid_amount || 0) / parseFloat(sale.total_amount)) * 100
    );
  }, [sale]);

  const isOverdue = useMemo(() => {
    if (!sale || !sale.due_date) return false;
    if (["paid", "cancelled"].includes(sale.payment_status)) return false;
    return new Date(sale.due_date) < new Date();
  }, [sale]);

  const daysOverdue = useMemo(() => {
    if (!isOverdue) return 0;
    return Math.floor(
      (new Date() - new Date(sale.due_date)) / (1000 * 60 * 60 * 24)
    );
  }, [isOverdue, sale]);

  const getStatusConfig = (status) => {
    const configs = {
      pending: {
        color: "warning",
        icon: <AccessTime fontSize="small" />,
        label: "Pending",
      },
      partial: {
        color: "info",
        icon: <MoreTime fontSize="small" />,
        label: "Partially Paid",
      },
      paid: {
        color: "success",
        icon: <CheckCircle fontSize="small" />,
        label: "Fully Paid",
      },
      refunded: {
        color: "error",
        icon: <TrendingDown fontSize="small" />,
        label: "Refunded",
      },
      cancelled: {
        color: "error",
        icon: <Block fontSize="small" />,
        label: "Cancelled",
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

  const statusConfig = sale ? getStatusConfig(sale.payment_status) : null;
  const canAddPayment =
    sale && balanceDue > 0 && ["pending", "partial"].includes(sale.payment_status);
  const canEdit =
    sale && !["paid", "refunded", "cancelled"].includes(sale.payment_status);

  if (loading) {
    return (
      <Box>
        <Skeleton variant="text" width={200} height={40} sx={{ mb: 2 }} />
        <Skeleton variant="text" width="55%" height={56} sx={{ mb: 3 }} />
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, md: 8 }}>
            <Skeleton variant="rectangular" height={400} sx={{ borderRadius: 2.5 }} />
          </Grid>
          <Grid size={{ xs: 12, md: 4 }}>
            <Skeleton variant="rectangular" height={400} sx={{ borderRadius: 2.5 }} />
          </Grid>
        </Grid>
      </Box>
    );
  }

  if (error || !sale) {
    return (
      <Box>
        <Button
          startIcon={<ArrowBack />}
          onClick={() => navigate("/sales")}
          sx={{ mb: 2 }}
        >
          Back to Sales
        </Button>
        <Paper
          elevation={0}
          sx={{
            p: 4,
            textAlign: "center",
            border: `1px solid ${theme.palette.divider}`,
          }}
        >
          <Error color="error" sx={{ fontSize: 48, mb: 1.5 }} />
          <Typography variant="h6" color="error" gutterBottom>
            Error Loading Sale
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {typeof error === "string"
              ? error
              : "The requested sale invoice could not be found."}
          </Typography>
        </Paper>
      </Box>
    );
  }

  const handlePaymentSuccess = async () => {
    await salesState.handlePaymentSubmit();
    mutate();
  };

  return (
    <Box>
      <CustomSnackbar
        open={salesState.snackbar.open}
        severity={salesState.snackbar.severity}
        message={salesState.snackbar.message}
        onClose={() =>
          salesState.setSnackbar({ ...salesState.snackbar, open: false })
        }
      />

      {/* Header */}
      <Box sx={{ mb: 3 }}>
        <Button
          startIcon={<ArrowBack />}
          onClick={() => navigate("/sales")}
          sx={{ mb: 1.5, px: 0 }}
        >
          Back to Sales
        </Button>

        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            flexWrap: "wrap",
            gap: 2,
          }}
        >
          <Box>
            <Typography
              variant="h4"
              fontWeight={800}
              className="font-mono"
              gutterBottom
            >
              {sale.sale_number}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {formatDateTime(sale.sale_date)}
            </Typography>
          </Box>
          <Chip
            label={statusConfig?.label}
            color={statusConfig?.color}
            icon={statusConfig?.icon}
            sx={{ fontWeight: 700, height: 32 }}
          />
        </Box>
      </Box>

      {isOverdue && (
        <Alert severity="error" icon={<Warning />} sx={{ mb: 3 }}>
          <Typography variant="body2" fontWeight={600}>
            Overdue by {daysOverdue} day{daysOverdue !== 1 ? "s" : ""} — Payment follow-up required
          </Typography>
        </Alert>
      )}

      <Grid container spacing={3}>
        {/* Main Content */}
        <Grid size={{ xs: 12, md: 8 }}>
          {/* Customer Information */}
          <Card sx={{ mb: 3 }}>
            <CardContent sx={{ p: 3 }}>
              <Box sx={{ display: "flex", alignItems: "center", mb: 2 }}>
                <Avatar
                  sx={{
                    bgcolor: alpha(theme.palette.primary.main, 0.12),
                    color: "primary.main",
                    mr: 1.75,
                  }}
                >
                  <Person />
                </Avatar>
                <Typography variant="h6" fontWeight={700}>
                  Customer & Cashier
                </Typography>
              </Box>
              <Divider sx={{ mb: 2.5 }} />

              <Grid container spacing={2.5}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    fontWeight={700}
                  >
                    CUSTOMER NAME
                  </Typography>
                  <Typography variant="body1" fontWeight={600} sx={{ mt: 0.5 }}>
                    {sale.customer_details?.name ||
                      sale.customer_name ||
                      "Walk-in Customer"}
                  </Typography>
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    fontWeight={700}
                  >
                    CASHIER / SALESPERSON
                  </Typography>
                  <Typography variant="body1" fontWeight={600} sx={{ mt: 0.5 }}>
                    {sale.salesperson_name || "Store Staff"}
                  </Typography>
                </Grid>
                {sale.customer_details?.phone && (
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <Stack direction="row" alignItems="center" spacing={1}>
                      <Phone sx={{ fontSize: 18, color: "primary.main" }} />
                      <Box>
                        <Typography
                          variant="caption"
                          color="text.secondary"
                          fontWeight={700}
                        >
                          PHONE
                        </Typography>
                        <Typography variant="body2" fontWeight={600}>
                          {sale.customer_details.phone}
                        </Typography>
                      </Box>
                    </Stack>
                  </Grid>
                )}
                {sale.customer_details?.email && (
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <Stack direction="row" alignItems="center" spacing={1}>
                      <Email sx={{ fontSize: 18, color: "primary.main" }} />
                      <Box>
                        <Typography
                          variant="caption"
                          color="text.secondary"
                          fontWeight={700}
                        >
                          EMAIL
                        </Typography>
                        <Typography variant="body2" fontWeight={600}>
                          {sale.customer_details.email}
                        </Typography>
                      </Box>
                    </Stack>
                  </Grid>
                )}
              </Grid>
            </CardContent>
          </Card>

          {/* Sale Items */}
          <Card sx={{ overflow: "hidden" }}>
            <CardContent sx={{ p: 3 }}>
              <Box sx={{ display: "flex", alignItems: "center", mb: 2 }}>
                <Avatar
                  sx={{
                    bgcolor: alpha(theme.palette.secondary.main, 0.12),
                    color: "secondary.main",
                    mr: 1.75,
                  }}
                >
                  <Store />
                </Avatar>
                <Typography variant="h6" fontWeight={700}>
                  Sale Items ({sale.items?.length || 0})
                </Typography>
              </Box>
              <Divider sx={{ mb: 2 }} />

              {sale.items?.length ? (
                <TableContainer>
                  <Table>
                    <TableHead>
                      <TableRow>
                        <TableCell sx={{ fontWeight: 700 }}>Product</TableCell>
                        <TableCell align="center" sx={{ fontWeight: 700 }}>
                          Qty
                        </TableCell>
                        <TableCell align="right" sx={{ fontWeight: 700 }}>
                          Unit Price
                        </TableCell>
                        <TableCell align="right" sx={{ fontWeight: 700 }}>
                          Discount
                        </TableCell>
                        <TableCell align="right" sx={{ fontWeight: 700 }}>
                          Tax
                        </TableCell>
                        <TableCell align="right" sx={{ fontWeight: 700 }}>
                          Total
                        </TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {sale.items.map((item, index) => (
                        <TableRow key={index}>
                          <TableCell>
                            <Typography variant="body2" fontWeight={600}>
                              {item.product_name}
                            </Typography>
                            {item.product_sku && (
                              <Typography
                                variant="caption"
                                color="text.secondary"
                                className="font-mono"
                              >
                                SKU: {item.product_sku}
                              </Typography>
                            )}
                          </TableCell>
                          <TableCell
                            align="center"
                            sx={{ fontVariantNumeric: "tabular-nums" }}
                          >
                            {item.quantity}
                          </TableCell>
                          <TableCell
                            align="right"
                            sx={{ fontVariantNumeric: "tabular-nums" }}
                          >
                            {formatCurrency(item.unit_price)}
                          </TableCell>
                          <TableCell align="right">
                            {item.discount_percent ? `${item.discount_percent}%` : "-"}
                          </TableCell>
                          <TableCell align="right">
                            {item.tax_rate ? `${item.tax_rate}%` : "-"}
                          </TableCell>
                          <TableCell
                            align="right"
                            sx={{ fontWeight: 700, fontVariantNumeric: "tabular-nums" }}
                          >
                            {formatCurrency(item.line_total)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              ) : (
                <Typography
                  color="text.secondary"
                  sx={{ textAlign: "center", py: 2 }}
                >
                  No items in this sale
                </Typography>
              )}
            </CardContent>
          </Card>

          {sale.notes && (
            <Card sx={{ mt: 3 }}>
              <CardContent sx={{ p: 3 }}>
                <Typography variant="h6" fontWeight={700} gutterBottom>
                  Notes
                </Typography>
                <Divider sx={{ mb: 2 }} />
                <Typography variant="body2">{sale.notes}</Typography>
              </CardContent>
            </Card>
          )}
        </Grid>

        {/* Sidebar */}
        <Grid size={{ xs: 12, md: 4 }}>
          {/* Payment Summary */}
          <Card sx={{ mb: 3 }}>
            <CardContent sx={{ p: 3 }}>
              <Box sx={{ display: "flex", alignItems: "center", mb: 2 }}>
                <Avatar
                  sx={{
                    bgcolor: alpha(theme.palette.success.main, 0.12),
                    color: "success.main",
                    mr: 1.75,
                  }}
                >
                  <AttachMoney />
                </Avatar>
                <Typography variant="h6" fontWeight={700}>
                  Payment Summary
                </Typography>
              </Box>
              <Divider sx={{ mb: 2.5 }} />

              <Stack spacing={1.5}>
                <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                  <Typography variant="body2" color="text.secondary">
                    Subtotal
                  </Typography>
                  <Typography
                    variant="body2"
                    fontWeight={600}
                    sx={{ fontVariantNumeric: "tabular-nums" }}
                  >
                    {formatCurrency(sale.subtotal)}
                  </Typography>
                </Box>

                {Number(sale.discount_amount) > 0 && (
                  <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                    <Typography variant="body2" color="text.secondary">
                      Discount
                    </Typography>
                    <Typography
                      variant="body2"
                      fontWeight={600}
                      color="success.main"
                      sx={{ fontVariantNumeric: "tabular-nums" }}
                    >
                      -{formatCurrency(sale.discount_amount)}
                    </Typography>
                  </Box>
                )}

                <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                  <Typography variant="body2" color="text.secondary">
                    Commercial Tax
                  </Typography>
                  <Typography
                    variant="body2"
                    fontWeight={600}
                    sx={{ fontVariantNumeric: "tabular-nums" }}
                  >
                    {formatCurrency(sale.tax_amount)}
                  </Typography>
                </Box>

                <Divider />

                <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                  <Typography variant="body2" fontWeight={700}>
                    Total Amount
                  </Typography>
                  <Typography
                    variant="body1"
                    fontWeight={800}
                    color="primary.main"
                    sx={{ fontVariantNumeric: "tabular-nums" }}
                  >
                    {formatCurrency(sale.total_amount)}
                  </Typography>
                </Box>

                <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                  <Typography variant="body2" color="text.secondary">
                    Paid Amount
                  </Typography>
                  <Typography
                    variant="body1"
                    fontWeight={700}
                    color="success.main"
                    sx={{ fontVariantNumeric: "tabular-nums" }}
                  >
                    {formatCurrency(sale.paid_amount)}
                  </Typography>
                </Box>

                {sale.amount_tendered !== undefined &&
                  Number(sale.amount_tendered) > 0 && (
                    <Box
                      sx={{ display: "flex", justifyContent: "space-between" }}
                    >
                      <Typography variant="body2" color="text.secondary">
                        Amount Tendered
                      </Typography>
                      <Typography
                        variant="body2"
                        fontWeight={600}
                        sx={{ fontVariantNumeric: "tabular-nums" }}
                      >
                        {formatCurrency(sale.amount_tendered)}
                      </Typography>
                    </Box>
                  )}

                {Number(sale.change_due) > 0 && (
                  <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                    <Typography variant="body2" color="text.secondary">
                      Change Due
                    </Typography>
                    <Typography
                      variant="body2"
                      fontWeight={700}
                      color="info.main"
                      sx={{ fontVariantNumeric: "tabular-nums" }}
                    >
                      {formatCurrency(sale.change_due)}
                    </Typography>
                  </Box>
                )}

                {balanceDue > 0 && (
                  <>
                    <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                      <Typography variant="body2" color="text.secondary">
                        Balance Due
                      </Typography>
                      <Typography
                        variant="body1"
                        fontWeight={700}
                        color="error.main"
                        sx={{ fontVariantNumeric: "tabular-nums" }}
                      >
                        {formatCurrency(balanceDue)}
                      </Typography>
                    </Box>
                    <LinearProgress
                      variant="determinate"
                      value={paymentPercentage}
                      sx={{ height: 6, borderRadius: 3 }}
                    />
                    <Typography
                      variant="caption"
                      color="text.secondary"
                      align="center"
                    >
                      {paymentPercentage.toFixed(0)}% paid
                    </Typography>
                  </>
                )}

                <Divider />

                <Box
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <Typography variant="body2" color="text.secondary">
                    Payment Method
                  </Typography>
                  <Chip
                    label={formatPaymentMethod(sale.payment_method)}
                    size="small"
                    sx={{
                      bgcolor: alpha(
                        getPaymentMethodColor(sale.payment_method),
                        0.12
                      ),
                      color: getPaymentMethodColor(sale.payment_method),
                      fontWeight: 700,
                    }}
                  />
                </Box>

                {sale.due_date && (
                  <Box
                    sx={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <Stack direction="row" alignItems="center" spacing={0.5}>
                      <Today sx={{ fontSize: 16 }} />
                      <Typography variant="body2" color="text.secondary">
                        Due Date
                      </Typography>
                    </Stack>
                    <Typography variant="body2" fontWeight={600}>
                      {formatDate(sale.due_date)}
                    </Typography>
                  </Box>
                )}
              </Stack>
            </CardContent>
          </Card>

          {sale.refunded_amount > 0 && (
            <Card
              sx={{
                mb: 3,
                border: `1px solid ${alpha(theme.palette.error.main, 0.4)}`,
                bgcolor: alpha(theme.palette.error.main, 0.04),
              }}
            >
              <CardContent sx={{ p: 2.5 }}>
                <Typography
                  variant="caption"
                  color="text.secondary"
                  fontWeight={700}
                >
                  REFUNDED AMOUNT
                </Typography>
                <Typography
                  variant="h6"
                  fontWeight={800}
                  color="error.main"
                  sx={{ mt: 0.5, fontVariantNumeric: "tabular-nums" }}
                >
                  {formatCurrency(sale.refunded_amount)}
                </Typography>
              </CardContent>
            </Card>
          )}

          {/* Actions */}
          <Card sx={{ mb: 3 }}>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="h6" fontWeight={700} gutterBottom>
                Quick Actions
              </Typography>
              <Divider sx={{ mb: 2.5 }} />

              <Stack spacing={1.5}>
                <Button
                  variant="contained"
                  startIcon={<ReceiptLong />}
                  onClick={() => setReceiptOpen(true)}
                  fullWidth
                >
                  Print 80mm Receipt
                </Button>

                <Button
                  variant="outlined"
                  startIcon={<Download />}
                  onClick={() => salesState.handleDownloadPDF(sale)}
                  fullWidth
                >
                  Download A4 Invoice PDF
                </Button>

                {canAddPayment && (
                  <Button
                    variant="contained"
                    color="success"
                    startIcon={<Payment />}
                    onClick={() => salesState.handleAddPayment(sale)}
                    fullWidth
                  >
                    Record Payment
                  </Button>
                )}

                {canEdit && (
                  <Button
                    variant="outlined"
                    color="primary"
                    startIcon={<Edit />}
                    onClick={() => salesState.handleEdit(sale.id)}
                    fullWidth
                  >
                    Edit Sale
                  </Button>
                )}

                <Button
                  variant="outlined"
                  color="error"
                  onClick={() => salesState.requestDeleteSale(sale.id)}
                  startIcon={<Delete />}
                  fullWidth
                >
                  Delete Sale
                </Button>
              </Stack>
            </CardContent>
          </Card>

          {/* Sale Metadata */}
          <Card>
            <CardContent sx={{ p: 3 }}>
              <Box sx={{ display: "flex", alignItems: "center", mb: 2 }}>
                <Avatar
                  sx={{
                    bgcolor: alpha(theme.palette.info.main, 0.12),
                    color: "info.main",
                    mr: 1.75,
                  }}
                >
                  <Receipt />
                </Avatar>
                <Typography variant="h6" fontWeight={700}>
                  Sale Metadata
                </Typography>
              </Box>
              <Divider sx={{ mb: 2.5 }} />

              <Stack spacing={1.5}>
                <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                  <Typography variant="body2" color="text.secondary">
                    Sale Date
                  </Typography>
                  <Typography variant="body2" fontWeight={600}>
                    {formatDate(sale.sale_date)}
                  </Typography>
                </Box>
                <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                  <Typography variant="body2" color="text.secondary">
                    Due Date
                  </Typography>
                  <Typography variant="body2" fontWeight={600}>
                    {sale.due_date ? formatDate(sale.due_date) : "N/A"}
                  </Typography>
                </Box>
                <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                  <Typography variant="body2" color="text.secondary">
                    Line Items
                  </Typography>
                  <Typography variant="body2" fontWeight={600}>
                    {sale.items?.length || 0} item
                    {sale.items?.length !== 1 ? "s" : ""}
                  </Typography>
                </Box>
                <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                  <Typography variant="body2" color="text.secondary">
                    Total Units
                  </Typography>
                  <Typography variant="body2" fontWeight={600}>
                    {sale.items?.reduce(
                      (sum, item) => sum + (item.quantity || 0),
                      0
                    ) || 0}
                  </Typography>
                </Box>
                <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                  <Typography variant="body2" color="text.secondary">
                    Status
                  </Typography>
                  <Chip
                    label={statusConfig?.label}
                    size="small"
                    color={statusConfig?.color}
                    sx={{ fontWeight: 700 }}
                  />
                </Box>
              </Stack>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <PaymentModal
        open={salesState.paymentModalOpen}
        selectedSale={sale}
        paymentOption={salesState.paymentOption}
        customAmount={salesState.customAmount}
        onClose={salesState.handleClosePaymentModal}
        onPaymentOptionChange={salesState.setPaymentOption}
        onCustomAmountChange={salesState.setCustomAmount}
        onSubmit={handlePaymentSuccess}
      />

      <ThermalReceiptDialog
        open={receiptOpen}
        onClose={() => setReceiptOpen(false)}
        sale={sale}
        business={salesState.companyInfo}
      />

      <DeleteConfirmDialog
        open={salesState.deleteDialogOpen}
        onClose={salesState.closeDeleteDialog}
        onConfirm={salesState.confirmDeleteSale}
        title="Delete Sale"
        message="Are you sure you want to delete this sale permanently?"
      />
    </Box>
  );
};

export default SaleDetails;