import React from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  IconButton,
  Chip,
  Stack,
  Typography,
  Avatar,
  Tooltip,
  LinearProgress,
  Box,
  Skeleton,
  alpha,
  useTheme,
} from "@mui/material";
import {
  Download as DownloadIcon,
  Visibility,
  Payment,
  Cancel,
  Delete,
  AccessTime,
  CheckCircle,
  MoreTime,
  TrendingDown,
  Block,
  Person,
  CalendarToday,
  ReceiptLong,
} from "@mui/icons-material";
import generateInvoicePDF from "../../utils/invoice";
import {
  formatCurrency,
  formatDate,
  formatPaymentMethod,
} from "../../utils/utilitys";

const SalesTable = ({
  sales,
  loading,
  itemsPerPage,
  companyInfo,
  navigate,
  onAddPayment,
  onCancelSale,
  onDeleteSale,
  onOpenReceipt,
}) => {
  const theme = useTheme();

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

  const handleDownloadPDF = async (sale) => {
    await generateInvoicePDF(sale, companyInfo);
  };

  const isOverdue = (sale) => {
    if (
      !sale.due_date ||
      sale.payment_status === "paid" ||
      sale.payment_status === "cancelled"
    ) {
      return false;
    }
    return new Date(sale.due_date) < new Date();
  };

  if (loading) {
    return (
      <TableContainer
        component={Paper}
        sx={{
          borderRadius: 2.5,
          mb: 4,
          border: `1px solid ${theme.palette.divider}`,
        }}
      >
        <Table>
          <TableHead>
            <TableRow>
              {[...Array(8)].map((_, index) => (
                <TableCell key={index}>
                  <Skeleton variant="text" />
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {[...Array(itemsPerPage)].map((_, index) => (
              <TableRow key={index}>
                {[...Array(8)].map((_, cellIndex) => (
                  <TableCell key={cellIndex}>
                    <Skeleton variant="text" />
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    );
  }

  return (
    <TableContainer
      component={Paper}
      sx={{
        borderRadius: 2.5,
        mb: 4,
        border: `1px solid ${theme.palette.divider}`,
      }}
    >
      <Table sx={{ minWidth: 1080 }}>
        <TableHead>
          <TableRow>
            <TableCell sx={{ fontWeight: 700 }}>Invoice</TableCell>
            <TableCell sx={{ fontWeight: 700 }}>Customer</TableCell>
            <TableCell sx={{ fontWeight: 700 }}>Date</TableCell>
            <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
            <TableCell sx={{ fontWeight: 700 }} align="right">
              Total Amount
            </TableCell>
            <TableCell sx={{ fontWeight: 700 }} align="right">
              Payment
            </TableCell>
            <TableCell sx={{ fontWeight: 700 }}>Method</TableCell>
            <TableCell sx={{ fontWeight: 700 }} align="center">
              Actions
            </TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {sales.map((sale) => {
            const statusConfig = getStatusConfig(sale.payment_status);
            const totalAmt = parseFloat(sale.total_amount || 0);
            const paidAmt = parseFloat(sale.paid_amount || 0);
            const balanceDue = Math.max(0, totalAmt - paidAmt);
            const paymentPercentage =
              totalAmt > 0 ? Math.min(100, (paidAmt / totalAmt) * 100) : 100;
            const canAddPayment =
              balanceDue > 0 &&
              ["pending", "partial"].includes(sale.payment_status);
            const canCancel = !["paid", "refunded", "cancelled"].includes(
              sale.payment_status
            );
            const overdueStatus = isOverdue(sale);

            return (
              <TableRow
                key={sale.id}
                hover
                sx={{
                  borderLeft: overdueStatus
                    ? `3px solid ${theme.palette.error.main}`
                    : "3px solid transparent",
                }}
              >
                <TableCell>
                  <Stack direction="row" alignItems="center" spacing={1.5}>
                    <Avatar
                      sx={{
                        width: 34,
                        height: 34,
                        bgcolor: alpha(statusConfig.textColor, 0.12),
                        color: statusConfig.textColor,
                      }}
                    >
                      {statusConfig.icon}
                    </Avatar>
                    <Box>
                      <Typography
                        variant="body2"
                        fontWeight={700}
                        color="primary.main"
                        className="font-mono"
                      >
                        {sale.sale_number}
                      </Typography>
                      {overdueStatus && (
                        <Typography variant="caption" color="error.main" fontWeight={700}>
                          Overdue
                        </Typography>
                      )}
                    </Box>
                  </Stack>
                </TableCell>

                <TableCell>
                  <Typography variant="body2" fontWeight={600}>
                    {sale.customer_name || "Walk-in Customer"}
                  </Typography>
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{ display: "flex", alignItems: "center", gap: 0.5 }}
                  >
                    <Person sx={{ fontSize: 12 }} />
                    {sale.salesperson_name || "Store Staff"}
                  </Typography>
                </TableCell>

                <TableCell>
                  <Typography variant="body2">
                    {formatDate(sale.sale_date)}
                  </Typography>
                  {sale.due_date && (
                    <Typography
                      variant="caption"
                      color="text.secondary"
                      sx={{ display: "flex", alignItems: "center", gap: 0.5 }}
                    >
                      <CalendarToday sx={{ fontSize: 11 }} />
                      Due: {formatDate(sale.due_date)}
                    </Typography>
                  )}
                </TableCell>

                <TableCell>
                  <Chip
                    label={statusConfig.label}
                    size="small"
                    color={statusConfig.color}
                    sx={{ fontWeight: 700, height: 24 }}
                  />
                </TableCell>

                <TableCell align="right">
                  <Typography
                    variant="body2"
                    fontWeight={800}
                    color="primary.main"
                    sx={{ fontVariantNumeric: "tabular-nums" }}
                  >
                    {formatCurrency(totalAmt)}
                  </Typography>
                  {sale.refunded_amount > 0 && (
                    <Typography
                      variant="caption"
                      color="error.main"
                      fontWeight={600}
                      sx={{ fontVariantNumeric: "tabular-nums" }}
                    >
                      Refunded: {formatCurrency(sale.refunded_amount)}
                    </Typography>
                  )}
                </TableCell>

                <TableCell align="right">
                  {sale.payment_status !== "cancelled" ? (
                    <Box sx={{ minWidth: 130 }}>
                      <Stack
                        direction="row"
                        justifyContent="flex-end"
                        spacing={0.75}
                        alignItems="center"
                      >
                        <Typography variant="caption" color="text.secondary">
                          Paid:
                        </Typography>
                        <Typography
                          variant="body2"
                          fontWeight={700}
                          color="success.main"
                          sx={{ fontVariantNumeric: "tabular-nums" }}
                        >
                          {formatCurrency(paidAmt)}
                        </Typography>
                      </Stack>
                      {balanceDue > 0 && (
                        <>
                          <Stack
                            direction="row"
                            justifyContent="flex-end"
                            spacing={0.75}
                            alignItems="center"
                            sx={{ mb: 0.5 }}
                          >
                            <Typography variant="caption" color="text.secondary">
                              Due:
                            </Typography>
                            <Typography
                              variant="caption"
                              fontWeight={700}
                              color="error.main"
                              sx={{ fontVariantNumeric: "tabular-nums" }}
                            >
                              {formatCurrency(balanceDue)}
                            </Typography>
                          </Stack>
                          <LinearProgress
                            variant="determinate"
                            value={paymentPercentage}
                            sx={{ height: 4, borderRadius: 2 }}
                          />
                        </>
                      )}
                    </Box>
                  ) : (
                    <Typography variant="body2" color="text.secondary">
                      -
                    </Typography>
                  )}
                </TableCell>

                <TableCell>
                  <Stack spacing={0.5} alignItems="flex-start">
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
                        height: 24,
                      }}
                    />
                    {sale.credit_issued && (
                      <Chip
                        label="Credit"
                        size="small"
                        color="primary"
                        variant="outlined"
                        sx={{ height: 20, fontSize: "0.7rem" }}
                      />
                    )}
                  </Stack>
                </TableCell>

                <TableCell>
                  <Stack direction="row" spacing={0.5} justifyContent="center">
                    <Tooltip title="80mm Thermal Receipt">
                      <IconButton
                        size="small"
                        color="primary"
                        onClick={() => onOpenReceipt?.(sale)}
                      >
                        <ReceiptLong fontSize="small" />
                      </IconButton>
                    </Tooltip>

                    <Tooltip title="Download A4 Invoice PDF">
                      <IconButton
                        size="small"
                        onClick={() => handleDownloadPDF(sale)}
                      >
                        <DownloadIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>

                    <Tooltip title="View Details">
                      <IconButton
                        size="small"
                        color="secondary"
                        onClick={() => navigate(`/sales/${sale.id}`)}
                      >
                        <Visibility fontSize="small" />
                      </IconButton>
                    </Tooltip>

                    {canAddPayment && (
                      <Tooltip title="Add Payment">
                        <IconButton
                          size="small"
                          color="success"
                          onClick={() => onAddPayment(sale)}
                        >
                          <Payment fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    )}

                    {canCancel && (
                      <Tooltip title="Cancel Sale">
                        <IconButton
                          size="small"
                          color="warning"
                          onClick={() => onCancelSale(sale)}
                        >
                          <Cancel fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    )}

                    <Tooltip title="Delete Sale">
                      <IconButton
                        size="small"
                        color="error"
                        onClick={() => onDeleteSale(sale.id)}
                      >
                        <Delete fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </Stack>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </TableContainer>
  );
};

export default SalesTable;
