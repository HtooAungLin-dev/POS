import React from 'react';
import {
  Box,
  Paper,
  Typography,
  Skeleton,
  useTheme,
} from '@mui/material';
import { LocalOffer } from '@mui/icons-material';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { formatCompactMMK, formatCurrency } from '../../utils/utilitys';

const CategoryPerformanceChart = ({ data, loading }) => {
  const theme = useTheme();

  if (loading) {
    return <Skeleton variant="rectangular" height={380} sx={{ borderRadius: 2 }} />;
  }

  const chartData = (data?.categories || []).slice(0, 8);

  return (
    <Paper elevation={0} sx={{ p: 3, border: `1px solid ${theme.palette.divider}`, borderRadius: 3 }}>
      <Box display="flex" alignItems="center" gap={1} mb={3}>
        <LocalOffer fontSize="small" color="secondary" />
        <Box>
          <Typography variant="h6" fontWeight={700}>
            Category Performance
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Revenue and profit breakdown by category (MMK)
          </Typography>
        </Box>
      </Box>

      <ResponsiveContainer width="100%" height={340}>
        <BarChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" stroke={theme.palette.divider} />
          <XAxis
            dataKey="category_name"
            stroke={theme.palette.text.secondary}
            angle={-25}
            textAnchor="end"
            height={75}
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
            contentStyle={{
              backgroundColor: theme.palette.background.paper,
              border: `1px solid ${theme.palette.divider}`,
              borderRadius: 8,
            }}
          />
          <Legend />
          <Bar dataKey="revenue" fill="#1D4ED8" name="Revenue" radius={[6, 6, 0, 0]} />
          <Bar dataKey="profit" fill="#059669" name="Profit" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </Paper>
  );
};

export default CategoryPerformanceChart;