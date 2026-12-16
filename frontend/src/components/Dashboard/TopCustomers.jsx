import React from 'react';
import {
  Box,
  Grid,
  Paper,
  Typography,
  Chip,
  Skeleton,
  useTheme,
  alpha,
  Avatar,
  Divider,
} from '@mui/material';
import { People } from '@mui/icons-material';
import { formatCurrency } from '../../utils/utilitys';
import { COLORS } from '../../utils/constants';

const TopCustomers = ({ data, loading }) => {
  const theme = useTheme();

  if (loading) {
    return <Skeleton variant="rectangular" height={400} sx={{ borderRadius: 2 }} />;
  }

  return (
    <Paper elevation={0} sx={{ p: 3, border: `1px solid ${theme.palette.divider}`, borderRadius: 3 }}>
      <Box display="flex" alignItems="center" gap={1} mb={2.5}>
        <People fontSize="small" color="primary" />
        <Box>
          <Typography variant="h6" fontWeight={700}>
            Top Customers
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Highest spending accounts
          </Typography>
        </Box>
      </Box>

      <Grid container spacing={1.5} mb={2.5}>
        <Grid size={{ xs: 6 }}>
          <Box
            textAlign="center"
            p={1.5}
            bgcolor={alpha(theme.palette.primary.main, 0.08)}
            borderRadius={2}
            border={`1px solid ${alpha(theme.palette.primary.main, 0.2)}`}
          >
            <Typography variant="h4" fontWeight={700} color="primary.main" className="tabular-nums">
              {data?.customer_segments?.total_customers || 0}
            </Typography>
            <Typography variant="caption" color="text.secondary" fontWeight={600}>
              Total Customers
            </Typography>
          </Box>
        </Grid>
        <Grid size={{ xs: 6 }}>
          <Box
            textAlign="center"
            p={1.5}
            bgcolor={alpha(theme.palette.success.main, 0.08)}
            borderRadius={2}
            border={`1px solid ${alpha(theme.palette.success.main, 0.2)}`}
          >
            <Typography variant="h4" fontWeight={700} color="success.main" className="tabular-nums">
              {data?.customer_segments?.high_value || 0}
            </Typography>
            <Typography variant="caption" color="text.secondary" fontWeight={600}>
              High Value (500K+ MMK)
            </Typography>
          </Box>
        </Grid>
      </Grid>

      <Divider sx={{ my: 2 }} />

      <Typography variant="subtitle2" fontWeight={700} gutterBottom>
        Top Spenders
      </Typography>
      <Box sx={{ maxHeight: 220, overflow: 'auto' }}>
        {(data?.top_customers || []).slice(0, 5).map((customer, index) => (
          <Box
            key={customer.customer_id}
            display="flex"
            justifyContent="space-between"
            alignItems="center"
            py={1.25}
            px={1}
            borderRadius={1.5}
            sx={{
              '&:hover': {
                bgcolor: alpha(theme.palette.primary.main, 0.04),
              },
            }}
          >
            <Box display="flex" alignItems="center" gap={1.5}>
              <Avatar
                sx={{
                  width: 34,
                  height: 34,
                  bgcolor: COLORS[index % COLORS.length],
                  fontWeight: 700,
                  fontSize: '0.85rem',
                }}
              >
                {customer.customer_name.charAt(0)}
              </Avatar>
              <Box>
                <Typography variant="body2" fontWeight={600}>
                  {customer.customer_name}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {customer.total_purchases} purchases
                </Typography>
              </Box>
            </Box>
            <Box textAlign="right">
              <Typography variant="body2" fontWeight={700} className="tabular-nums">
                {formatCurrency(customer.total_spent)}
              </Typography>
              {parseFloat(customer.total_due) > 0 && (
                <Chip
                  label={`Due: ${formatCurrency(customer.total_due)}`}
                  size="small"
                  color="warning"
                  sx={{ height: 18, fontSize: 10, mt: 0.25 }}
                />
              )}
            </Box>
          </Box>
        ))}
      </Box>
    </Paper>
  );
};

export default TopCustomers;