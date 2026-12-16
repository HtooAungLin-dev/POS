import React from 'react';
import {
  Box,
  Grid,
  Paper,
  Typography,
  LinearProgress,
  Skeleton,
  useTheme,
  alpha,
} from '@mui/material';
import { Receipt } from '@mui/icons-material';
import { formatCurrency } from '../../utils/utilitys';

const PaymentAnalytics = ({ data, loading }) => {
  const theme = useTheme();

  if (loading) {
    return <Skeleton variant="rectangular" height={200} sx={{ borderRadius: 2 }} />;
  }

  const collectionRate = data?.collection_rate || 0;

  return (
    <Paper elevation={0} sx={{ p: 3, border: `1px solid ${theme.palette.divider}`, borderRadius: 3 }}>
      <Box display="flex" alignItems="center" gap={1} mb={2.5}>
        <Receipt fontSize="small" color="primary" />
        <Box>
          <Typography variant="h6" fontWeight={700}>
            Payment Collection Summary
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Collected, outstanding, and overdue balances in MMK
          </Typography>
        </Box>
      </Box>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Box
            textAlign="center"
            p={2}
            bgcolor={alpha(theme.palette.primary.main, 0.06)}
            borderRadius={2}
            border={`1px solid ${alpha(theme.palette.primary.main, 0.2)}`}
          >
            <Typography variant="h4" fontWeight={700} color="primary.main" className="tabular-nums">
              {collectionRate.toFixed(1)}%
            </Typography>
            <Typography variant="body2" color="text.secondary" mt={0.5} fontWeight={600}>
              Collection Rate
            </Typography>
            <LinearProgress
              variant="determinate"
              value={Math.min(100, collectionRate)}
              sx={{
                mt: 1.5,
                height: 6,
                borderRadius: 3,
                bgcolor: alpha(theme.palette.primary.main, 0.16),
              }}
            />
          </Box>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Box
            textAlign="center"
            p={2}
            bgcolor={alpha(theme.palette.success.main, 0.06)}
            borderRadius={2}
            border={`1px solid ${alpha(theme.palette.success.main, 0.2)}`}
          >
            <Typography variant="h6" fontWeight={700} color="success.main" className="tabular-nums">
              {formatCurrency(data?.total_collected || 0)}
            </Typography>
            <Typography variant="body2" color="text.secondary" mt={0.5} fontWeight={600}>
              Collected
            </Typography>
            <Typography variant="caption" color="text.secondary" className="tabular-nums">
              of {formatCurrency(data?.total_billed || 0)}
            </Typography>
          </Box>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Box
            textAlign="center"
            p={2}
            bgcolor={alpha(theme.palette.warning.main, 0.06)}
            borderRadius={2}
            border={`1px solid ${alpha(theme.palette.warning.main, 0.2)}`}
          >
            <Typography variant="h6" fontWeight={700} color="warning.main" className="tabular-nums">
              {formatCurrency(data?.outstanding?.amount || 0)}
            </Typography>
            <Typography variant="body2" color="text.secondary" mt={0.5} fontWeight={600}>
              Outstanding
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {data?.outstanding?.count || 0} invoices
            </Typography>
          </Box>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Box
            textAlign="center"
            p={2}
            bgcolor={alpha(theme.palette.error.main, 0.06)}
            borderRadius={2}
            border={`1px solid ${alpha(theme.palette.error.main, 0.2)}`}
          >
            <Typography variant="h6" fontWeight={700} color="error.main" className="tabular-nums">
              {formatCurrency(data?.overdue?.amount || 0)}
            </Typography>
            <Typography variant="body2" color="text.secondary" mt={0.5} fontWeight={600}>
              Overdue
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {data?.overdue?.count || 0} invoices
            </Typography>
          </Box>
        </Grid>
      </Grid>
    </Paper>
  );
};

export default PaymentAnalytics;