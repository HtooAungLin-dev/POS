import React from 'react';
import {
  Box,
  Paper,
  Typography,
  Chip,
  Skeleton,
  useTheme,
} from '@mui/material';
import {
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Legend,
  ResponsiveContainer,
  Area,
  AreaChart,
} from 'recharts';
import { formatCompactMMK, formatCurrency, formatDate, getShortDate } from '../../utils/utilitys';

const SalesTrendChart = ({ data, loading, period }) => {
  const theme = useTheme();

  if (loading) {
    return <Skeleton variant="rectangular" height={350} sx={{ borderRadius: 2 }} />;
  }

  return (
    <Paper elevation={0} sx={{ p: 3, border: `1px solid ${theme.palette.divider}`, borderRadius: 3 }}>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Box>
          <Typography variant="h6" fontWeight={700}>
            Sales &amp; Profit Trend
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Revenue and estimated gross profit in MMK
          </Typography>
        </Box>
        <Chip label={period.toUpperCase()} size="small" color="primary" variant="outlined" />
      </Box>

      <ResponsiveContainer width="100%" height={340}>
        <AreaChart data={data || []}>
          <defs>
            <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#1D4ED8" stopOpacity={0.22} />
              <stop offset="95%" stopColor="#1D4ED8" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="colorProfit" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#059669" stopOpacity={0.22} />
              <stop offset="95%" stopColor="#059669" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke={theme.palette.divider} />
          <XAxis
            dataKey="period"
            tickFormatter={getShortDate}
            stroke={theme.palette.text.secondary}
            style={{ fontSize: 12 }}
          />
          <YAxis
            stroke={theme.palette.text.secondary}
            style={{ fontSize: 12 }}
            width={78}
            tickFormatter={formatCompactMMK}
          />
          <RechartsTooltip
            formatter={(value) => formatCurrency(value)}
            labelFormatter={formatDate}
            contentStyle={{
              backgroundColor: theme.palette.background.paper,
              border: `1px solid ${theme.palette.divider}`,
              borderRadius: 8,
            }}
          />
          <Legend />
          <Area
            type="monotone"
            dataKey="revenue"
            stroke="#1D4ED8"
            fillOpacity={1}
            fill="url(#colorRevenue)"
            name="Revenue"
            strokeWidth={2.5}
          />
          <Area
            type="monotone"
            dataKey="profit"
            stroke="#059669"
            fillOpacity={1}
            fill="url(#colorProfit)"
            name="Profit"
            strokeWidth={2.5}
          />
        </AreaChart>
      </ResponsiveContainer>
    </Paper>
  );
};

export default SalesTrendChart;