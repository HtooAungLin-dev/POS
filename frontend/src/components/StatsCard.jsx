import React from "react";
import { Box, Card, CardContent, Typography, Avatar, useTheme, alpha } from "@mui/material";

const StatsCard = ({ title, value, icon, color = "primary" }) => {
  const theme = useTheme();
  const paletteColor = theme.palette[color]?.main || theme.palette.primary.main;

  return (
    <Card sx={{ height: "100%" }}>
      <CardContent sx={{ p: 2.5 }}>
        <Box display="flex" alignItems="center" justifyContent="space-between" gap={2}>
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="body2" color="text.secondary" fontWeight={500} sx={{ mb: 0.75 }}>
              {title}
            </Typography>
            <Typography
              variant="h5"
              className="tabular-nums"
              fontWeight={700}
              sx={{ color: paletteColor }}
              noWrap
            >
              {value}
            </Typography>
          </Box>
          <Avatar
            variant="rounded"
            sx={{
              bgcolor: alpha(paletteColor, 0.12),
              color: paletteColor,
              width: 46,
              height: 46,
              borderRadius: 2,
              flexShrink: 0,
            }}
          >
            {icon}
          </Avatar>
        </Box>
      </CardContent>
    </Card>
  );
};

export default StatsCard;
