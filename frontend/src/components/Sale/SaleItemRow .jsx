import React from "react";
import {
  Box,
  Grid,
  TextField,
  Typography,
  MenuItem,
  Paper,
  Chip,
  IconButton,
  InputAdornment,
  Stack,
  Tooltip,
  useTheme,
  alpha,
} from "@mui/material";
import { DeleteOutline, Add, Remove } from "@mui/icons-material";
import { formatCurrency } from "../../utils/utilitys";

const SaleItemRow = ({
  item,
  index,
  products,
  onUpdate,
  onRemove,
  disableRemove,
}) => {
  const theme = useTheme();
  const productList = products?.results || [];
  const selectedProduct = productList.find(
    (p) => Number(p.id) === Number(item.product)
  );
  const maxStock = selectedProduct?.stock_quantity ?? 99999;

  const calculateLineTotal = () => {
    const quantity = parseInt(item.quantity, 10) || 0;
    const unitPrice = parseFloat(item.unit_price) || 0;
    const discount = parseFloat(item.discount_percent) || 0;
    const tax = parseFloat(item.tax_rate) || 0;

    const subtotal = quantity * unitPrice;
    const discountAmount = subtotal * (discount / 100);
    const afterDiscount = subtotal - discountAmount;
    const taxAmount = afterDiscount * (tax / 100);

    return Math.round(afterDiscount + taxAmount);
  };

  const handleQtyDelta = (delta) => {
    const current = parseInt(item.quantity, 10) || 1;
    const next = Math.max(1, Math.min(maxStock || 1, current + delta));
    onUpdate(index, "quantity", next);
  };

  return (
    <Paper
      elevation={0}
      sx={{
        p: 2,
        mb: 1.5,
        borderRadius: 2.5,
        border: `1px solid ${theme.palette.divider}`,
        bgcolor: theme.palette.background.paper,
        transition: "border-color 0.2s ease",
        "&:hover": {
          borderColor: alpha(theme.palette.primary.main, 0.45),
        },
      }}
    >
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          mb: 1.5,
          gap: 1,
        }}
      >
        <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
          <Chip
            label={`#${index + 1}`}
            size="small"
            color="primary"
            variant="outlined"
            sx={{ fontWeight: 700, borderRadius: 1.5 }}
          />
          {selectedProduct && (
            <Typography
              variant="caption"
              color={
                selectedProduct.stock_quantity <= selectedProduct.min_stock_level
                  ? "warning.main"
                  : "text.secondary"
              }
              sx={{ fontWeight: 600 }}
            >
              SKU: {selectedProduct.sku} · In stock:{" "}
              {selectedProduct.stock_quantity}
            </Typography>
          )}
        </Stack>

        <Tooltip title="Remove line item">
          <span>
            <IconButton
              color="error"
              onClick={() => onRemove(index)}
              disabled={disableRemove}
              size="small"
            >
              <DeleteOutline fontSize="small" />
            </IconButton>
          </span>
        </Tooltip>
      </Box>

      <Grid container spacing={1.5} alignItems="center">
        <Grid size={{ xs: 12, md: 4 }}>
          <TextField
            select
            size="small"
            label="Product"
            fullWidth
            value={item.product}
            onChange={(e) => onUpdate(index, "product", e.target.value)}
            required
          >
            {productList.map((product) => (
              <MenuItem
                key={product.id}
                value={product.id}
                disabled={product.stock_quantity <= 0}
              >
                <Box
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    width: "100%",
                    gap: 1.5,
                  }}
                >
                  <Box sx={{ minWidth: 0 }}>
                    <Typography variant="body2" fontWeight={600} noWrap>
                      {product.name}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {product.sku} · Stock: {product.stock_quantity}
                    </Typography>
                  </Box>
                  <Typography
                    variant="caption"
                    fontWeight={700}
                    color="primary.main"
                    sx={{ fontVariantNumeric: "tabular-nums", flexShrink: 0 }}
                  >
                    {formatCurrency(product.selling_price)}
                  </Typography>
                </Box>
              </MenuItem>
            ))}
          </TextField>
        </Grid>

        <Grid size={{ xs: 6, sm: 4, md: 2 }}>
          <Stack direction="row" spacing={0.5} alignItems="center">
            <IconButton
              size="small"
              onClick={() => handleQtyDelta(-1)}
              disabled={(parseInt(item.quantity, 10) || 1) <= 1}
              sx={{ border: `1px solid ${theme.palette.divider}`, borderRadius: 1.5 }}
            >
              <Remove sx={{ fontSize: 16 }} />
            </IconButton>
            <TextField
              size="small"
              type="number"
              label="Qty"
              value={item.quantity}
              onChange={(e) => onUpdate(index, "quantity", e.target.value)}
              inputProps={{ min: 1, max: maxStock || undefined }}
              fullWidth
              sx={{ "& input": { textAlign: "center", fontVariantNumeric: "tabular-nums" } }}
            />
            <IconButton
              size="small"
              onClick={() => handleQtyDelta(1)}
              disabled={selectedProduct ? (parseInt(item.quantity, 10) || 0) >= maxStock : false}
              sx={{ border: `1px solid ${theme.palette.divider}`, borderRadius: 1.5 }}
            >
              <Add sx={{ fontSize: 16 }} />
            </IconButton>
          </Stack>
        </Grid>

        <Grid size={{ xs: 6, sm: 4, md: 2 }}>
          <TextField
            size="small"
            type="number"
            label="Unit Price"
            value={item.unit_price}
            onChange={(e) => onUpdate(index, "unit_price", e.target.value)}
            inputProps={{ min: 0, step: "100" }}
            fullWidth
            InputProps={{
              endAdornment: (
                <InputAdornment position="end">
                  <Typography variant="caption" color="text.secondary" fontWeight={600}>
                    MMK
                  </Typography>
                </InputAdornment>
              ),
            }}
          />
        </Grid>

        <Grid size={{ xs: 6, sm: 2, md: 1.25 }}>
          <TextField
            size="small"
            type="number"
            label="Disc %"
            value={item.discount_percent}
            onChange={(e) =>
              onUpdate(index, "discount_percent", e.target.value)
            }
            inputProps={{ min: 0, max: 100, step: "1" }}
            fullWidth
          />
        </Grid>

        <Grid size={{ xs: 6, sm: 2, md: 1.25 }}>
          <TextField
            size="small"
            type="number"
            label="Tax %"
            value={item.tax_rate}
            onChange={(e) => onUpdate(index, "tax_rate", e.target.value)}
            inputProps={{ min: 0, max: 100, step: "1" }}
            fullWidth
          />
        </Grid>

        <Grid size={{ xs: 12, md: 1.5 }}>
          <Box
            sx={{
              p: 1,
              borderRadius: 1.5,
              bgcolor: alpha(theme.palette.primary.main, 0.06),
              border: `1px solid ${alpha(theme.palette.primary.main, 0.16)}`,
              textAlign: "right",
            }}
          >
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ display: "block", lineHeight: 1.1 }}
            >
              Line Total
            </Typography>
            <Typography
              variant="body2"
              fontWeight={800}
              color="primary.main"
              sx={{ fontVariantNumeric: "tabular-nums" }}
            >
              {formatCurrency(calculateLineTotal())}
            </Typography>
          </Box>
        </Grid>
      </Grid>
    </Paper>
  );
};

export default SaleItemRow;
