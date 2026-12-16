import React, { useState, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Grid,
  Typography,
  IconButton,
  LinearProgress,
  useTheme,
  alpha,
  Button,
  ButtonGroup,
  Tooltip,
  Tabs,
  Tab,
  Paper,
  Stack,
} from '@mui/material';
import {
  TrendingUp,
  AccountBalanceWallet,
  ShoppingCart,
  Refresh,
  Timer,
  ShowChart,
  Inventory,
  Payment,
  PointOfSale,
  Today,
} from '@mui/icons-material';
import useSWR from 'swr';
import {
  useDashboardSummary,
  useSalesTrend,
  useTopProducts,
  useCategoryPerformance,
  useCustomerAnalytics,
  useInventoryInsights,
  usePaymentAnalytics,
} from '../hooks/useSWR';
import { sales as salesApi } from '../services/api';
import { formatCurrency, formatNumber } from '../utils/utilitys';
import StatCard from '../components/Dashboard/StatCard';
import SalesTrendChart from '../components/Dashboard/SalesTrendChart';
import PaymentStatusChart from '../components/Dashboard/PaymentStatusChart';
import TopProductsTable from '../components/Dashboard/TopProductsTable';
import CategoryPerformanceChart from '../components/Dashboard/CategoryPerformanceChart';
import InventoryAlerts from '../components/Dashboard/InventoryAlerts';
import TopCustomers from '../components/Dashboard/TopCustomers';
import PaymentAnalytics from '../components/Dashboard/PaymentAnalytics';
import PaymentMethodsChart from '../components/Dashboard/PaymentMethodsChart';

const PERIOD_OPTIONS = ['day', 'week', 'month', 'year'];

function TabPanel({ children, value, index, ...other }) {
  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`dashboard-tabpanel-${index}`}
      aria-labelledby={`dashboard-tab-${index}`}
      {...other}
    >
      {value === index && <Box sx={{ pt: 3 }}>{children}</Box>}
    </div>
  );
}

const Dashboard = () => {
  const theme = useTheme();
  const navigate = useNavigate();
  const [period, setPeriod] = useState('month');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState(0);

  const { data: dashboardData, isLoading: loadingDashboard, mutate: refetchDashboard } = useDashboardSummary({ period });
  const { data: trendData, isLoading: loadingTrend, mutate: refetchTrend } = useSalesTrend({ period, group_by: 'day' });
  const { data: topProducts, isLoading: loadingProducts, mutate: refetchProducts } = useTopProducts({ period, limit: 10 });
  const { data: categoryData, isLoading: loadingCategory, mutate: refetchCategory } = useCategoryPerformance({ period });
  const { data: customerData, isLoading: loadingCustomers, mutate: refetchCustomers } = useCustomerAnalytics({ period, limit: 10 });
  const { data: inventoryData, isLoading: loadingInventory, mutate: refetchInventory } = useInventoryInsights();
  const { data: paymentData, isLoading: loadingPayments, mutate: refetchPayments } = usePaymentAnalytics({ period });
  const { data: dailySummary, mutate: refetchDailySummary } = useSWR(
    'sales-daily-summary',
    () => salesApi.getDailySummary().then((r) => r.data)
  );

  const isLoading =
    loadingDashboard ||
    loadingTrend ||
    loadingProducts ||
    loadingCategory ||
    loadingCustomers ||
    loadingInventory ||
    loadingPayments;

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await Promise.all([
        refetchDashboard(),
        refetchTrend(),
        refetchProducts(),
        refetchCategory(),
        refetchCustomers(),
        refetchInventory(),
        refetchPayments(),
        refetchDailySummary(),
      ]);
    } finally {
      setTimeout(() => setIsRefreshing(false), 600);
    }
  }, [
    refetchDashboard,
    refetchTrend,
    refetchProducts,
    refetchCategory,
    refetchCustomers,
    refetchInventory,
    refetchPayments,
    refetchDailySummary,
  ]);

  const summary = useMemo(() => dashboardData?.summary || {}, [dashboardData]);
  const trend = useMemo(
    () => ((summary.revenue_change_percent ?? 0) >= 0 ? 'up' : 'down'),
    [summary.revenue_change_percent]
  );

  return (
    <Box>
      {/* Header */}
      <Box
        display="flex"
        justifyContent="space-between"
        alignItems="center"
        mb={3}
        flexWrap="wrap"
        gap={2}
      >
        <Box>
          <Typography variant="h4" fontWeight={700} color="text.primary">
            Operations &amp; Analytics
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
            Real-time MMK sales performance, margin tracking, and stock health
          </Typography>
        </Box>

        <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap" useFlexGap>
          <ButtonGroup variant="outlined" size="small">
            {PERIOD_OPTIONS.map((p) => (
              <Button
                key={p}
                onClick={() => setPeriod(p)}
                variant={period === p ? 'contained' : 'outlined'}
                sx={{ textTransform: 'capitalize', minWidth: 64 }}
              >
                {p}
              </Button>
            ))}
          </ButtonGroup>

          <Button
            variant="contained"
            size="small"
            startIcon={<PointOfSale />}
            onClick={() => navigate('/sales/create')}
          >
            Open POS
          </Button>

          <Tooltip title="Refresh Dashboard">
            <IconButton
              onClick={handleRefresh}
              disabled={isRefreshing}
              size="small"
              sx={{
                bgcolor: 'background.paper',
                border: `1px solid ${theme.palette.divider}`,
              }}
            >
              <Refresh fontSize="small" className={isRefreshing ? 'spin' : ''} />
            </IconButton>
          </Tooltip>
        </Stack>
      </Box>

      {isLoading && (
        <Box mb={2}>
          <LinearProgress sx={{ borderRadius: 1 }} />
        </Box>
      )}

      {/* Today's Register Bar */}
      {dailySummary && (
        <Paper
          elevation={0}
          sx={{
            p: 2,
            mb: 3,
            borderRadius: 2.5,
            border: `1px solid ${theme.palette.divider}`,
            bgcolor: alpha(theme.palette.primary.main, 0.04),
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 2,
          }}
        >
          <Stack direction="row" spacing={1.5} alignItems="center">
            <Today color="primary" fontSize="small" />
            <Box>
              <Typography variant="subtitle2" fontWeight={700}>
                Today&apos;s Register ({dailySummary.date})
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {formatNumber(dailySummary.sales_count)} completed checkouts today
              </Typography>
            </Box>
          </Stack>

          <Stack direction="row" spacing={3} flexWrap="wrap" useFlexGap>
            <Box>
              <Typography variant="caption" color="text.secondary" display="block">
                Today Gross
              </Typography>
              <Typography variant="subtitle2" fontWeight={700} className="tabular-nums">
                {formatCurrency(dailySummary.gross_revenue)}
              </Typography>
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary" display="block">
                Cash Collected
              </Typography>
              <Typography variant="subtitle2" fontWeight={700} color="success.main" className="tabular-nums">
                {formatCurrency(dailySummary.by_method?.cash?.amount || 0)}
              </Typography>
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary" display="block">
                KBZPay / Mobile
              </Typography>
              <Typography variant="subtitle2" fontWeight={700} color="primary.main" className="tabular-nums">
                {formatCurrency(dailySummary.by_method?.mobile_pay?.amount || 0)}
              </Typography>
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary" display="block">
                Card &amp; Transfer
              </Typography>
              <Typography variant="subtitle2" fontWeight={700} className="tabular-nums">
                {formatCurrency(
                  (dailySummary.by_method?.card?.amount || 0) +
                    (dailySummary.by_method?.bank_transfer?.amount || 0)
                )}
              </Typography>
            </Box>
          </Stack>
        </Paper>
      )}

      {/* Key Metrics */}
      <Grid container spacing={2.5} mb={3}>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <StatCard
            title="Total Revenue"
            value={formatCurrency(summary.total_revenue)}
            subtitle={`${formatNumber(summary.total_sales)} invoices`}
            icon={AccountBalanceWallet}
            trend={trend}
            trendValue={`${Math.abs(summary.revenue_change_percent || 0)}%`}
            color="primary"
            loading={loadingDashboard}
          />
        </Grid>

        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <StatCard
            title="Gross Profit"
            value={formatCurrency(summary.total_profit)}
            subtitle={`${summary.profit_margin || 0}% margin`}
            icon={TrendingUp}
            color="success"
            loading={loadingDashboard}
          />
        </Grid>

        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <StatCard
            title="Outstanding Due"
            value={formatCurrency(summary.total_due)}
            subtitle={`${paymentData?.outstanding?.count || 0} pending invoices`}
            icon={Timer}
            color="warning"
            loading={loadingDashboard}
          />
        </Grid>

        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <StatCard
            title="Average Ticket"
            value={formatCurrency(summary.average_order_value)}
            subtitle="Per transaction"
            icon={ShoppingCart}
            color="secondary"
            loading={loadingDashboard}
          />
        </Grid>
      </Grid>

      {/* Tabs Navigation */}
      <Paper
        elevation={0}
        sx={{
          border: `1px solid ${theme.palette.divider}`,
          borderRadius: 2.5,
          overflow: 'hidden',
        }}
      >
        <Tabs
          value={activeTab}
          onChange={(_, newValue) => setActiveTab(newValue)}
          variant="scrollable"
          scrollButtons="auto"
          sx={{
            borderBottom: `1px solid ${theme.palette.divider}`,
            px: 1,
            '& .MuiTab-root': {
              minHeight: 54,
              fontWeight: 600,
              fontSize: '0.9rem',
            },
          }}
        >
          <Tab icon={<ShowChart fontSize="small" />} label="Sales & Trends" iconPosition="start" />
          <Tab icon={<Inventory fontSize="small" />} label="Products & Inventory" iconPosition="start" />
          <Tab icon={<Payment fontSize="small" />} label="Payments & Customers" iconPosition="start" />
        </Tabs>
      </Paper>

      <TabPanel value={activeTab} index={0}>
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, lg: 8 }}>
            <SalesTrendChart data={trendData?.data} loading={loadingTrend} period={period} />
          </Grid>
          <Grid size={{ xs: 12, lg: 4 }}>
            <PaymentStatusChart data={dashboardData?.payment_status} loading={loadingDashboard} />
          </Grid>
          <Grid size={{ xs: 12 }}>
            <CategoryPerformanceChart data={categoryData} loading={loadingCategory} />
          </Grid>
        </Grid>
      </TabPanel>

      <TabPanel value={activeTab} index={1}>
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, lg: 6 }}>
            <TopProductsTable products={topProducts} loading={loadingProducts} />
          </Grid>
          <Grid size={{ xs: 12, lg: 6 }}>
            <InventoryAlerts data={inventoryData} loading={loadingInventory} />
          </Grid>
        </Grid>
      </TabPanel>

      <TabPanel value={activeTab} index={2}>
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, lg: 4 }}>
            <TopCustomers data={customerData} loading={loadingCustomers} />
          </Grid>
          <Grid size={{ xs: 12, lg: 8 }}>
            <PaymentMethodsChart data={dashboardData?.payment_methods} loading={loadingDashboard} />
          </Grid>
          <Grid size={{ xs: 12 }}>
            <PaymentAnalytics data={paymentData} loading={loadingPayments} />
          </Grid>
        </Grid>
      </TabPanel>

      <style>{`
        .spin {
          animation: spin 0.9s linear infinite;
        }
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </Box>
  );
};

export default Dashboard;