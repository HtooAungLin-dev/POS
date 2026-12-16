import React from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Chip,
  Skeleton,
  useTheme,
  alpha,
  Avatar,
} from '@mui/material';
import { TrendingUp, TrendingDown } from '@mui/icons-material';

const StatCard = ({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  trendValue,
  color = 'primary',
  loading,
}) => {
  const theme = useTheme();
  const accent = theme.palette[color]?.main || theme.palette.primary.main;

  if (loading) {
    return (
      <Card elevation={0} sx={{ height: '100%' }}>
        <CardContent sx={{ p: 2.5 }}>
          <Skeleton variant="text" width="55%" />
          <Skeleton variant="text" width="75%" height={38} sx={{ my: 1 }} />
          <Skeleton variant="text" width="45%" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card
      elevation={0}
      sx={{
        height: '100%',
        '&:hover': {
          borderColor: alpha(accent, 0.45),
        },
      }}
    >
      <CardContent sx={{ p: 2.5 }}>
        <Box display="flex" justifyContent="space-between" alignItems="flex-start" mb={1.5}>
          <Typography variant="body2" color="text.secondary" fontWeight={600}>
            {title}
          </Typography>
          <Avatar
            variant="rounded"
            sx={{
              bgcolor: alpha(accent, 0.1),
              color: accent,
              width: 40,
              height: 40,
              borderRadius: 2,
            }}
          >
            <Icon fontSize="small" />
          </Avatar>
        </Box>

        <Typography
          variant="h4"
          className="tabular-nums"
          fontWeight={700}
          sx={{
            fontSize: { xs: '1.35rem', md: '1.55rem' },
            lineHeight: 1.25,
            mb: 0.75,
          }}
          noWrap
        >
          {value}
        </Typography>

        <Box display="flex" alignItems="center" justifyContent="space-between" gap={1} flexWrap="wrap">
          {subtitle && (
            <Typography variant="caption" color="text.secondary" fontWeight={500}>
              {subtitle}
            </Typography>
          )}

          {trend && (
            <Chip
              icon={
                trend === 'up' ? (
                  <TrendingUp sx={{ fontSize: 14 }} />
                ) : (
                  <TrendingDown sx={{ fontSize: 14 }} />
                )
              }
              label={trendValue}
              size="small"
              sx={{
                height: 22,
                fontSize: '0.72rem',
                bgcolor: alpha(
                  theme.palette[trend === 'up' ? 'success' : 'error'].main,
                  0.1
                ),
                color: theme.palette[trend === 'up' ? 'success' : 'error'].main,
                fontWeight: 700,
                '& .MuiChip-icon': { color: 'inherit' },
              }}
            />
          )}
        </Box>
      </CardContent>
    </Card>
  );
};

export default StatCard;
