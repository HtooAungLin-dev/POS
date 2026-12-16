import React from "react";
import {
  Card,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
  Chip,
  Avatar,
  IconButton,
  Box,
  Tooltip,
  CircularProgress,
  useTheme,
  useMediaQuery,
  alpha,
} from "@mui/material";
import {
  Edit as EditIcon,
  Delete as DeleteIcon,
  Email as EmailIcon,
  Phone as PhoneIcon,
} from "@mui/icons-material";
import { formatCurrency, formatNumber } from "../../utils/utilitys";

const CustomerTable = ({ customers, isLoading, onEdit, onDelete }) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));
  const isTablet = useMediaQuery(theme.breakpoints.down("lg"));

  const getCustomerTypeColor = (type) => {
    switch (type?.toLowerCase()) {
      case "business":
        return "warning";
      case "individual":
        return "primary";
      default:
        return "default";
    }
  };

  const getInitials = (name) => {
    if (!name) return "?";
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  if (isLoading) {
    return (
      <Card sx={{ borderRadius: 2.5, p: 4, textAlign: "center" }}>
        <CircularProgress />
        <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
          Loading customers...
        </Typography>
      </Card>
    );
  }

  if (!customers || customers.length === 0) {
    return (
      <Card sx={{ borderRadius: 2.5, p: 4, textAlign: "center" }}>
        <Typography variant="h6" color="text.secondary">
          No customers found
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          Try adjusting your search or filter criteria
        </Typography>
      </Card>
    );
  }

  return (
    <Card sx={{ borderRadius: 2.5 }}>
      <TableContainer>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell sx={{ fontWeight: 700 }}>Customer</TableCell>
              {!isMobile && <TableCell sx={{ fontWeight: 700 }}>Contact</TableCell>}
              <TableCell sx={{ fontWeight: 700 }}>Type</TableCell>
              {!isTablet && <TableCell sx={{ fontWeight: 700 }}>Location</TableCell>}
              {!isMobile && (
                <TableCell align="right" sx={{ fontWeight: 700 }}>
                  Orders
                </TableCell>
              )}
              {!isMobile && (
                <TableCell align="right" sx={{ fontWeight: 700 }}>
                  Total Spent
                </TableCell>
              )}
              <TableCell align="center" sx={{ fontWeight: 700 }}>
                Actions
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {customers.map((customer) => (
              <TableRow key={customer.id} hover>
                <TableCell>
                  <Box display="flex" alignItems="center" gap={1.5}>
                    <Avatar
                      sx={{
                        bgcolor: alpha(theme.palette.primary.main, 0.12),
                        color: "primary.main",
                        fontWeight: 700,
                      }}
                    >
                      {getInitials(customer.name)}
                    </Avatar>
                    <Box>
                      <Typography variant="subtitle2" fontWeight={700}>
                        {customer.name}
                      </Typography>
                      {isMobile && (
                        <Typography variant="caption" color="text.secondary">
                          {customer.phone || customer.email}
                        </Typography>
                      )}
                    </Box>
                  </Box>
                </TableCell>
                {!isMobile && (
                  <TableCell>
                    <Box>
                      {customer.email && (
                        <Typography
                          variant="body2"
                          display="flex"
                          alignItems="center"
                          gap={0.75}
                        >
                          <EmailIcon sx={{ fontSize: 15 }} color="action" />
                          {customer.email}
                        </Typography>
                      )}
                      {customer.phone && (
                        <Typography
                          variant="body2"
                          display="flex"
                          alignItems="center"
                          gap={0.75}
                          color="text.secondary"
                        >
                          <PhoneIcon sx={{ fontSize: 15 }} color="action" />
                          {customer.phone}
                        </Typography>
                      )}
                    </Box>
                  </TableCell>
                )}
                <TableCell>
                  <Chip
                    label={customer.customer_type}
                    size="small"
                    color={getCustomerTypeColor(customer.customer_type)}
                    variant="outlined"
                    sx={{ textTransform: "capitalize", fontWeight: 600 }}
                  />
                </TableCell>
                {!isTablet && (
                  <TableCell>
                    <Typography variant="body2">{customer.address}</Typography>
                    <Typography variant="caption" color="text.secondary">
                      {[customer.city, customer.state, customer.postal_code]
                        .filter(Boolean)
                        .join(", ")}
                    </Typography>
                  </TableCell>
                )}
                {!isMobile && (
                  <TableCell align="right">
                    <Typography
                      variant="subtitle2"
                      fontWeight={700}
                      sx={{ fontVariantNumeric: "tabular-nums" }}
                    >
                      {formatNumber(customer?.orders_count || 0)}
                    </Typography>
                  </TableCell>
                )}
                {!isMobile && (
                  <TableCell align="right">
                    <Typography
                      variant="subtitle2"
                      fontWeight={800}
                      color="success.main"
                      sx={{ fontVariantNumeric: "tabular-nums" }}
                    >
                      {formatCurrency(customer?.total_spent || 0)}
                    </Typography>
                  </TableCell>
                )}
                <TableCell align="center">
                  <Box display="flex" justifyContent="center" gap={0.5}>
                    <Tooltip title="Edit">
                      <IconButton
                        size="small"
                        color="primary"
                        onClick={() => onEdit(customer)}
                      >
                        <EditIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Delete">
                      <IconButton
                        size="small"
                        color="error"
                        onClick={() => onDelete(customer.id)}
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </Box>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Card>
  );
};

export default CustomerTable;