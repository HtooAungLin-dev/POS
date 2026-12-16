import React from "react";
import {
  Paper,
  Stack,
  TextField,
  InputAdornment,
  MenuItem,
  ToggleButtonGroup,
  ToggleButton,
  useTheme,
} from "@mui/material";
import { Search, GridView, ViewList } from "@mui/icons-material";

const SalesFilters = ({
  searchTerm,
  onSearchChange,
  paymentStatus = "all",
  onPaymentStatusChange,
  viewMode,
  onViewModeChange,
}) => {
  const theme = useTheme();

  return (
    <Paper
      elevation={0}
      sx={{
        p: 2.25,
        mb: 3,
        borderRadius: 2.5,
        border: `1px solid ${theme.palette.divider}`,
      }}
    >
      <Stack
        direction={{ xs: "column", md: "row" }}
        spacing={2}
        alignItems={{ xs: "stretch", md: "center" }}
        justifyContent="space-between"
      >
        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={1.5}
          sx={{ flex: 1 }}
        >
          <TextField
            size="small"
            placeholder="Search by customer name or invoice number..."
            value={searchTerm}
            onChange={onSearchChange}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Search color="action" fontSize="small" />
                </InputAdornment>
              ),
            }}
            sx={{ minWidth: { xs: "100%", sm: 320 }, flex: 1 }}
          />

          <TextField
            select
            size="small"
            label="Payment Status"
            value={paymentStatus}
            onChange={(e) => onPaymentStatusChange?.(e.target.value)}
            sx={{ minWidth: { xs: "100%", sm: 190 } }}
          >
            <MenuItem value="all">All Statuses</MenuItem>
            <MenuItem value="paid">Paid</MenuItem>
            <MenuItem value="partial">Partially Paid</MenuItem>
            <MenuItem value="pending">Pending</MenuItem>
            <MenuItem value="cancelled">Cancelled</MenuItem>
            <MenuItem value="refunded">Refunded</MenuItem>
          </TextField>
        </Stack>

        <ToggleButtonGroup
          value={viewMode}
          exclusive
          onChange={(_, newView) => {
            if (newView !== null) {
              onViewModeChange(newView);
            }
          }}
          size="small"
          sx={{
            height: 40,
            alignSelf: { xs: "flex-end", md: "auto" },
          }}
        >
          <ToggleButton sx={{ width: 48 }} value="grid" aria-label="Grid View">
            <GridView fontSize="small" />
          </ToggleButton>
          <ToggleButton sx={{ width: 48 }} value="table" aria-label="List View">
            <ViewList fontSize="small" />
          </ToggleButton>
        </ToggleButtonGroup>
      </Stack>
    </Paper>
  );
};

export default SalesFilters;
