import React from "react";
import {
  Box,
  Grid,
  Paper,
  Typography,
  Chip,
  Skeleton,
  useTheme,
  alpha,
  Divider,
} from "@mui/material";
import { Inventory, Warning } from "@mui/icons-material";
import { formatCompactMMK } from "../../utils/utilitys";
import EllipsisTooltipTypography from "../EllipsisTooltipTypography";

const InventoryAlerts = ({ data, loading }) => {
  const theme = useTheme();

  if (loading) {
    return (
      <Skeleton variant="rectangular" height={400} sx={{ borderRadius: 2 }} />
    );
  }

  return (
    <Paper
      elevation={0}
      sx={{
        p: 3,
        border: `1px solid ${theme.palette.divider}`,
        borderRadius: 3,
      }}
    >
      <Box display="flex" alignItems="center" gap={1} mb={2.5}>
        <Inventory fontSize="small" color="warning" />
        <Box>
          <Typography variant="h6" fontWeight={700}>
            Inventory Alerts
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Stock status and retail valuation
          </Typography>
        </Box>
      </Box>

      <Grid container spacing={1.5} mb={2.5}>
        <Grid size={{ xs: 4 }}>
          <Box
            textAlign="center"
            p={1.5}
            bgcolor={alpha(theme.palette.error.main, 0.08)}
            borderRadius={2}
            border={`1px solid ${alpha(theme.palette.error.main, 0.2)}`}
          >
            <Typography variant="h4" fontWeight={700} color="error.main" className="tabular-nums">
              {data?.out_of_stock_count || 0}
            </Typography>
            <Typography variant="caption" color="text.secondary" fontWeight={600}>
              Out of Stock
            </Typography>
          </Box>
        </Grid>
        <Grid size={{ xs: 4 }}>
          <Box
            textAlign="center"
            p={1.5}
            bgcolor={alpha(theme.palette.warning.main, 0.08)}
            borderRadius={2}
            border={`1px solid ${alpha(theme.palette.warning.main, 0.2)}`}
          >
            <Typography variant="h4" fontWeight={700} color="warning.main" className="tabular-nums">
              {data?.low_stock_products?.length || 0}
            </Typography>
            <Typography variant="caption" color="text.secondary" fontWeight={600}>
              Low Stock
            </Typography>
          </Box>
        </Grid>
        <Grid size={{ xs: 4 }}>
          <Box
            textAlign="center"
            p={1.5}
            bgcolor={alpha(theme.palette.success.main, 0.08)}
            borderRadius={2}
            border={`1px solid ${alpha(theme.palette.success.main, 0.2)}`}
          >
            <Typography
              variant="h5"
              fontWeight={700}
              color="success.main"
              className="tabular-nums"
              sx={{ lineHeight: 1.4 }}
              noWrap
            >
              {formatCompactMMK(data?.inventory_value?.retail_value || 0)}
            </Typography>
            <Typography variant="caption" color="text.secondary" fontWeight={600}>
              Retail Value
            </Typography>
          </Box>
        </Grid>
      </Grid>

      <Divider sx={{ my: 2 }} />

      <Typography
        variant="subtitle2"
        fontWeight={700}
        gutterBottom
        color="warning.main"
      >
        Low Stock Items
      </Typography>
      <Box sx={{ maxHeight: 220, overflow: "auto" }}>
        {(data?.low_stock_products || []).slice(0, 6).map((product) => (
          <Box
            key={product.id}
            display="flex"
            justifyContent="space-between"
            alignItems="center"
            py={1.25}
            px={1.5}
            mb={1}
            borderRadius={1.5}
            sx={{
              bgcolor: alpha(theme.palette.warning.main, 0.06),
              border: `1px solid ${alpha(theme.palette.warning.main, 0.2)}`,
            }}
          >
            <Box sx={{ minWidth: 0, pr: 1 }}>
              <EllipsisTooltipTypography
                variant="body2"
                fontWeight={600}
                sx={{ maxWidth: 320 }}
              >
                {product.name}
              </EllipsisTooltipTypography>
              <Typography variant="caption" color="text.secondary" className="font-mono">
                SKU: {product.sku}
              </Typography>
            </Box>
            <Chip
              label={`${product.stock_quantity} left`}
              size="small"
              color="warning"
              icon={<Warning fontSize="small" />}
              sx={{ fontWeight: 700 }}
            />
          </Box>
        ))}
        {(!data?.low_stock_products || data.low_stock_products.length === 0) && (
          <Typography variant="body2" color="text.secondary" sx={{ py: 2 }}>
            All active products are above minimum stock levels.
          </Typography>
        )}
      </Box>
    </Paper>
  );
};

export default InventoryAlerts;
