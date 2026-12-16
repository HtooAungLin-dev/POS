import React from "react";
import { Paper, Box, Avatar, Typography, useTheme, alpha } from "@mui/material";

const HeaderCard = ({ icon, title, subtitle, body1, actionButton }) => {
  const theme = useTheme();

  return (
    <Paper
      elevation={0}
      sx={{
        p: { xs: 2, sm: 3 },
        mb: 3,
        bgcolor: "background.paper",
        color: "text.primary",
        borderRadius: 3,
        border: `1px solid ${theme.palette.divider}`,
      }}
    >
      <Box
        display="flex"
        alignItems="center"
        justifyContent="space-between"
        flexWrap="wrap"
        gap={2}
      >
        <Box display="flex" alignItems="center" gap={2}>
          <Avatar
            variant="rounded"
            sx={{
              bgcolor: alpha(theme.palette.primary.main, 0.1),
              color: theme.palette.primary.main,
              width: 48,
              height: 48,
              borderRadius: 2,
            }}
          >
            {icon}
          </Avatar>
          <Box>
            <Typography variant="h4" component="h1" fontWeight={700}>
              {title}
            </Typography>
            {subtitle && (
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
                {subtitle}
              </Typography>
            )}
            {body1 && (
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
                {body1}
              </Typography>
            )}
          </Box>
        </Box>

        {actionButton && <Box>{actionButton}</Box>}
      </Box>
    </Paper>
  );
};

export default HeaderCard;
