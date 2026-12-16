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
  Avatar,
} from '@mui/material';
import { CreditCard } from '@mui/icons-material';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
} from 'recharts';
import { formatCompactMMK, formatCurrency, formatPaymentMethod } from '../../utils/utilitys';
import { COLORS } from '../../utils/constants';

const PaymentMethodsChart = ({ data, loading }) => {
  const theme = useTheme();

  if (loading) {
    return <Skeleton variant="rectangular" height={300} sx={{ borderRadius: 2 }} />;
  }

  const total = (data || []).reduce((sum, m) => sum + parseFloat(m.amount || 0), 0);

  return (
    <Paper elevation={0} sx={{ p: 3, border: `1px solid ${theme.palette.divider}`, borderRadius: 3 }}>
      <Box display="flex" alignItems="center" gap={1} mb={3}>
        <CreditCard fontSize="small" color="secondary" />
        <Box>
          <Typography variant="h6" fontWeight={700}>
            Payment Methods
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Revenue distribution by tender method (MMK)
          </Typography>
        </Box>
      </Box>

      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 6 }}>
          <ResponsiveContainer width="100%" height={290}>
            <BarChart data={data || []} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke={theme.palette.divider} />
              <XAxis
                type="number"
                stroke={theme.palette.text.secondary}
                tickFormatter={formatCompactMMK}
                style={{ fontSize: 11 }}
              />
              <YAxis
                dataKey="method"
                type="category"
                stroke={theme.palette.text.secondary}
                tickFormatter={(value) => formatPaymentMethod(value)}
                width={110}
                style={{ fontSize: 11 }}
              />
              <RechartsTooltip
                formatter={(value) => formatCurrency(value)}
                contentStyle={{
                  backgroundColor: theme.palette.background.paper,
                  border: `1px solid ${theme.palette.divider}`,
                  borderRadius: 8,
                }}
              />
              <Bar dataKey="amount" fill="#1D4ED8" radius={[0, 6, 6, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Grid>

        <Grid size={{ xs: 12, md: 6 }}>
          <Box>
            {(data || []).map((method, index) => {
              const percentage =
                total > 0 ? ((parseFloat(method.amount || 0) / total) * 100).toFixed(1) : 0;
              const barColor = COLORS[index % COLORS.length];

              return (
                <Box key={method.method} mb={2.25}>
                  <Box display="flex" justifyContent="space-between" alignItems="center" mb={0.75}>
                    <Box display="flex" alignItems="center" gap={1.25}>
                      <Avatar
                        variant="rounded"
                        sx={{
                          width: 32,
                          height: 32,
                          bgcolor: alpha(barColor, 0.14),
                          color: barColor,
                        }}
                      >
                        <CreditCard sx={{ fontSize: 16 }} />
                      </Avatar>
                      <Typography variant="body2" fontWeight={600}>
                        {formatPaymentMethod(method.method)}
                      </Typography>
                    </Box>
                    <Box textAlign="right">
                      <Typography variant="body2" fontWeight={700} className="tabular-nums">
                        {formatCurrency(method.amount)}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" className="tabular-nums">
                        {percentage}% · {method.count} txns
                      </Typography>
                    </Box>
                  </Box>
                  <LinearProgress
                    variant="determinate"
                    value={parseFloat(percentage)}
                    sx={{
                      height: 8,
                      borderRadius: 4,
                      bgcolor: alpha(barColor, 0.12),
                      '& .MuiLinearProgress-bar': {
                        bgcolor: barColor,
                        borderRadius: 4,
                      },
                    }}
                  />
                </Box>
              );
            })}
          </Box>
        </Grid>
      </Grid>
    </Paper>
  );
};

export default PaymentMethodsChart;