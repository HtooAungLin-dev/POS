import React from "react";
import { Grid } from "@mui/material";
import {
  TrendingUp,
  Analytics,
  Payment,
  ReceiptLong,
} from "@mui/icons-material";
import StatsCard from "../../components/StatsCard";
import { formatCurrency, formatNumber } from "../../utils/utilitys";

const SalesStats = ({ summary }) => {
  const statsData = [
    {
      title: "Total Sales",
      value: formatNumber(summary?.total_sales_count || 0),
      icon: <TrendingUp />,
      color: "primary",
    },
    {
      title: "Gross Revenue",
      value: formatCurrency(summary?.revenue_metrics?.gross_revenue || 0),
      icon: <Analytics />,
      color: "success",
    },
    {
      title: "Paid Amount",
      value: formatCurrency(summary?.payment_metrics?.total_paid || 0),
      icon: <Payment />,
      color: "warning",
    },
    {
      title: "Pending Payments",
      value: formatCurrency(summary?.payment_metrics?.total_outstanding || 0),
      icon: <ReceiptLong />,
      color: "error",
    },
  ];

  return (
    <Grid container spacing={2.5} sx={{ mb: 3 }}>
      {statsData.map((stat, index) => (
        <Grid size={{ xs: 12, sm: 6, md: 3 }} key={index}>
          <StatsCard
            title={stat.title}
            value={stat.value}
            icon={stat.icon}
            color={stat.color}
          />
        </Grid>
      ))}
    </Grid>
  );
};

export default SalesStats;
