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
  Tooltip,
  Avatar,
  Typography,
  Chip,
  Box,
  Stack,
  LinearProgress,
  useTheme,
  alpha,
} from "@mui/material";
import {
  Inventory2,
  Visibility,
  Edit,
  Delete,
  ContentCopy,
  Warning,
  CheckCircle,
} from "@mui/icons-material";
import { useNavigate } from "react-router-dom";
import EllipsisTooltipTypography from "../EllipsisTooltipTypography";
import { formatCurrency } from "../../utils/utilitys";

const ProductsTable = ({ products, handleDeleteClick }) => {
  const navigate = useNavigate();
  const theme = useTheme();

  const getStockStatus = (product) => {
    if (product.stock_quantity === 0) {
      return { label: "Out of Stock", color: "error", severity: "critical" };
    }
    if (product.is_low_stock) {
      return { label: "Low Stock", color: "warning", severity: "warning" };
    }
    if (product.max_stock_level > 0 && product.stock_quantity >= product.max_stock_level * 0.8) {
      return { label: "Optimal", color: "success", severity: "info" };
    }
    return { label: "In Stock", color: "success", severity: "low" };
  };

  const getProfitMargin = (product) => {
    const sell = parseFloat(product.selling_price || 0);
    if (sell <= 0) return "0.0";
    return (((sell - parseFloat(product.cost_price || 0)) / sell) * 100).toFixed(1);
  };

  const getStockUtilization = (product) => {
    if (!product.max_stock_level) return 0;
    return Math.min(100, Math.round((product.stock_quantity / product.max_stock_level) * 100));
  };

  const handleCopySKU = async (sku) => {
    try {
      await navigator.clipboard.writeText(sku);
    } catch (err) {
      console.error("Failed to copy SKU:", err);
    }
  };

  const getFirstImage = (product) => {
    if (product.images && Array.isArray(product.images) && product.images.length > 0) {
      return product.images[0].image || product.images[0];
    }
    return product.image;
  };

  return (
    <TableContainer
      component={Paper}
      elevation={0}
      sx={{
        borderRadius: 3,
        border: `1px solid ${theme.palette.divider}`,
        overflow: "auto",
      }}
    >
      <Table sx={{ minWidth: 1100 }}>
        <TableHead>
          <TableRow>
            <TableCell sx={{ minWidth: 250 }}>Product</TableCell>
            <TableCell sx={{ minWidth: 150 }}>SKU &amp; Barcode</TableCell>
            <TableCell sx={{ minWidth: 120 }}>Category</TableCell>
            <TableCell align="right" sx={{ minWidth: 150 }}>Selling / Cost (MMK)</TableCell>
            <TableCell align="center" sx={{ minWidth: 90 }}>Margin</TableCell>
            <TableCell align="center" sx={{ minWidth: 140 }}>Stock Level</TableCell>
            <TableCell align="center" sx={{ minWidth: 120 }}>Status</TableCell>
            <TableCell
              align="center"
              sx={{
                minWidth: 130,
                position: "sticky",
                right: 0,
                zIndex: 2,
                borderLeft: `1px solid ${theme.palette.divider}`,
              }}
            >
              Actions
            </TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {products.map((product) => {
            const stockStatus = getStockStatus(product);
            const profitMargin = getProfitMargin(product);
            const stockUtilization = getStockUtilization(product);
            const firstImage = getFirstImage(product);

            return (
              <TableRow key={product.id} hover>
                <TableCell>
                  <Box display="flex" alignItems="center" gap={1.5}>
                    <Avatar
                      src={firstImage}
                      alt={product.name}
                      variant="rounded"
                      sx={{ width: 44, height: 44 }}
                    >
                      <Inventory2 fontSize="small" />
                    </Avatar>
                    <Box>
                      <EllipsisTooltipTypography
                        variant="body2"
                        fontWeight={600}
                        sx={{ maxWidth: 200 }}
                      >
                        {product.name}
                      </EllipsisTooltipTypography>
                      <Typography variant="caption" color="text.secondary">
                        Tax: {product.tax_rate || 0}%
                      </Typography>
                    </Box>
                  </Box>
                </TableCell>

                <TableCell>
                  <Stack spacing={0.25}>
                    <Stack direction="row" spacing={0.5} alignItems="center">
                      <Typography variant="caption" className="font-mono" fontWeight={600}>
                        {product.sku}
                      </Typography>
                      <Tooltip title="Copy SKU">
                        <IconButton size="small" onClick={() => handleCopySKU(product.sku)}>
                          <ContentCopy sx={{ fontSize: 13 }} />
                        </IconButton>
                      </Tooltip>
                    </Stack>
                    {product.barcode && (
                      <Typography variant="caption" color="text.secondary" className="font-mono" sx={{ fontSize: "0.7rem" }}>
                        {product.barcode}
                      </Typography>
                    )}
                  </Stack>
                </TableCell>

                <TableCell>
                  <Typography variant="body2">{product.category_name || "-"}</Typography>
                </TableCell>

                <TableCell align="right">
                  <Typography variant="body2" fontWeight={700} color="primary.main" className="tabular-nums">
                    {formatCurrency(product.selling_price)}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" className="tabular-nums">
                    Cost: {formatCurrency(product.cost_price)}
                  </Typography>
                </TableCell>

                <TableCell align="center">
                  <Chip
                    label={`${profitMargin}%`}
                    size="small"
                    color={
                      parseFloat(profitMargin) >= 30
                        ? "success"
                        : parseFloat(profitMargin) >= 15
                          ? "primary"
                          : "warning"
                    }
                    variant="outlined"
                    sx={{ fontWeight: 700, height: 24 }}
                  />
                </TableCell>

                <TableCell align="center">
                  <Box sx={{ minWidth: 110 }}>
                    <Stack direction="row" justifyContent="space-between" sx={{ mb: 0.5 }}>
                      <Typography
                        variant="caption"
                        fontWeight={700}
                        color={`${stockStatus.color}.main`}
                      >
                        {product.stock_quantity}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        / {product.max_stock_level || "—"}
                      </Typography>
                    </Stack>
                    <LinearProgress
                      variant="determinate"
                      value={stockUtilization}
                      color={
                        stockStatus.severity === "critical"
                          ? "error"
                          : stockStatus.severity === "warning"
                            ? "warning"
                            : "success"
                      }
                      sx={{ height: 6, borderRadius: 3 }}
                    />
                  </Box>
                </TableCell>

                <TableCell align="center">
                  <Chip
                    label={stockStatus.label}
                    size="small"
                    color={stockStatus.color}
                    icon={
                      stockStatus.severity === "critical" ? (
                        <Warning sx={{ fontSize: 14 }} />
                      ) : stockStatus.severity === "info" ? (
                        <CheckCircle sx={{ fontSize: 14 }} />
                      ) : undefined
                    }
                    sx={{ fontWeight: 700, height: 24 }}
                  />
                </TableCell>

                <TableCell
                  align="center"
                  sx={{
                    position: "sticky",
                    right: 0,
                    bgcolor: "background.paper",
                    zIndex: 1,
                    borderLeft: `1px solid ${theme.palette.divider}`,
                  }}
                >
                  <Stack direction="row" spacing={0.5} justifyContent="center">
                    <Tooltip title="View Details & Barcodes">
                      <IconButton
                        size="small"
                        color="primary"
                        onClick={() => navigate(`/products/${product.id}`)}
                        sx={{ "&:hover": { bgcolor: alpha(theme.palette.primary.main, 0.1) } }}
                      >
                        <Visibility fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Edit Product">
                      <IconButton
                        size="small"
                        color="primary"
                        onClick={() => navigate(`/products/${product.id}/edit`)}
                        sx={{ "&:hover": { bgcolor: alpha(theme.palette.primary.main, 0.1) } }}
                      >
                        <Edit fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Delete Product">
                      <IconButton
                        size="small"
                        color="error"
                        onClick={(e) => handleDeleteClick(e, product)}
                        sx={{ "&:hover": { bgcolor: alpha(theme.palette.error.main, 0.1) } }}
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

export default ProductsTable;
