import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  TextField,
  Typography,
  Grid,
  Paper,
  Avatar,
  Chip,
  MenuItem,
  IconButton,
  InputAdornment,
  CircularProgress,
  Divider,
  alpha,
  useTheme,
} from "@mui/material";
import {
  Person as PersonIcon,
  Email as EmailIcon,
  Phone as PhoneIcon,
  Business as BusinessIcon,
  Close as CloseIcon,
  Save as SaveIcon,
  PersonAdd as PersonAddIcon,
  Edit as EditIcon,
  Home as HomeIcon,
} from "@mui/icons-material";
import { customers } from "../../services/api";

const CustomerDialog = ({ open, onClose, editingCustomer, mutate }) => {
  const theme = useTheme();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState({});
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
    customer_type: "individual",
  });

  const customerTypes = [
    { value: "individual", label: "Individual Customer", color: "primary" },
    { value: "business", label: "Business Customer", color: "warning" },
  ];

  useEffect(() => {
    if (editingCustomer) {
      setFormData(editingCustomer);
    } else {
      setFormData({
        name: "",
        email: "",
        phone: "",
        address: "",
        customer_type: "individual",
      });
    }
    setErrors({});
  }, [editingCustomer, open]);

  const validateForm = () => {
    const newErrors = {};
    if (!formData.name.trim()) newErrors.name = "Name is required";
    if (formData.email && !/\S+@\S+\.\S+/.test(formData.email))
      newErrors.email = "Enter a valid email";
    if (!formData.phone.trim()) newErrors.phone = "Phone is required";
    else if (!/^\+?[\d\s\-()]+$/.test(formData.phone))
      newErrors.phone = "Invalid phone number";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;
    setIsSubmitting(true);
    try {
      if (editingCustomer) {
        await customers.update(editingCustomer.id, formData);
      } else {
        await customers.create(formData);
      }
      mutate?.();
      setIsSubmitting(false);
      onClose();
    } catch (err) {
      console.error("Error saving customer:", err);
      setIsSubmitting(false);
    }
  };

  const handleInputChange = (field) => (e) => {
    setFormData({ ...formData, [field]: e.target.value });
    if (errors[field]) setErrors({ ...errors, [field]: "" });
  };

  const getInitials = (name) =>
    name
      ? name
          .split(" ")
          .map((n) => n[0])
          .join("")
          .toUpperCase()
          .slice(0, 2)
      : "";

  if (!open) return null;

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          borderBottom: `1px solid ${theme.palette.divider}`,
          px: 3,
          py: 2,
        }}
      >
        <Box display="flex" alignItems="center" gap={1.75}>
          <Avatar
            sx={{
              bgcolor: alpha(theme.palette.primary.main, 0.12),
              color: "primary.main",
              width: 44,
              height: 44,
            }}
          >
            {editingCustomer ? <EditIcon /> : <PersonAddIcon />}
          </Avatar>
          <Box>
            <Typography variant="h6" fontWeight={700}>
              {editingCustomer ? "Edit Customer" : "Add New Customer"}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {editingCustomer
                ? "Update customer contact & profile details"
                : "Create a customer record for POS billing"}
            </Typography>
          </Box>
        </Box>
        <IconButton onClick={onClose} size="small">
          <CloseIcon fontSize="small" />
        </IconButton>
      </DialogTitle>

      <form onSubmit={handleSubmit}>
        <DialogContent sx={{ p: 3 }}>
          <Paper
            elevation={0}
            sx={{
              p: 2.25,
              mb: 3,
              bgcolor: alpha(theme.palette.primary.main, 0.04),
              borderRadius: 2,
              border: `1px solid ${theme.palette.divider}`,
            }}
          >
            <Box display="flex" alignItems="center" gap={2.5}>
              <Avatar
                sx={{
                  bgcolor: "primary.main",
                  width: 56,
                  height: 56,
                  fontSize: "1.25rem",
                  fontWeight: 700,
                }}
              >
                {formData.name ? (
                  getInitials(formData.name)
                ) : (
                  <PersonIcon />
                )}
              </Avatar>
              <Box flex={1}>
                <Typography variant="subtitle1" fontWeight={700}>
                  {formData.name || "Customer Name"}
                </Typography>
                <Box display="flex" gap={1} mt={0.5}>
                  <Chip
                    label={
                      customerTypes.find(
                        (t) => t.value === formData.customer_type
                      )?.label || "Individual Customer"
                    }
                    color={
                      customerTypes.find(
                        (t) => t.value === formData.customer_type
                      )?.color || "primary"
                    }
                    variant="outlined"
                    size="small"
                  />
                  {formData.company && (
                    <Chip
                      icon={<BusinessIcon fontSize="small" />}
                      label={formData.company}
                      variant="outlined"
                      size="small"
                    />
                  )}
                </Box>
              </Box>
            </Box>
          </Paper>

          <Typography variant="subtitle2" fontWeight={700} gutterBottom>
            Basic Information
          </Typography>
          <Grid container spacing={2.5} mb={3}>
            <Grid size={{ xs: 12, md: 8 }}>
              <TextField
                label="Full Name"
                fullWidth
                value={formData.name}
                onChange={handleInputChange("name")}
                required
                error={!!errors.name}
                helperText={errors.name}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <PersonIcon color="action" fontSize="small" />
                    </InputAdornment>
                  ),
                }}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 4 }}>
              <TextField
                select
                label="Customer Type"
                fullWidth
                value={formData?.customer_type}
                onChange={handleInputChange("customer_type")}
              >
                {customerTypes.map((type) => (
                  <MenuItem key={type.value} value={type.value}>
                    {type.label}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
          </Grid>

          <Divider sx={{ my: 2 }} />

          <Typography variant="subtitle2" fontWeight={700} gutterBottom>
            Contact & Address
          </Typography>
          <Grid container spacing={2.5}>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                label="Email"
                type="email"
                fullWidth
                value={formData.email}
                onChange={handleInputChange("email")}
                error={!!errors.email}
                helperText={errors.email}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <EmailIcon color="action" fontSize="small" />
                    </InputAdornment>
                  ),
                }}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                label="Phone"
                fullWidth
                value={formData.phone}
                onChange={handleInputChange("phone")}
                required
                error={!!errors.phone}
                helperText={errors.phone}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <PhoneIcon color="action" fontSize="small" />
                    </InputAdornment>
                  ),
                }}
              />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <TextField
                label="Address"
                fullWidth
                multiline
                rows={2}
                value={formData.address}
                onChange={handleInputChange("address")}
                InputProps={{
                  startAdornment: (
                    <InputAdornment
                      position="start"
                      sx={{ alignSelf: "flex-start", mt: 1 }}
                    >
                      <HomeIcon color="action" fontSize="small" />
                    </InputAdornment>
                  ),
                }}
              />
            </Grid>
          </Grid>
        </DialogContent>

        <DialogActions
          sx={{
            px: 3,
            py: 2,
            borderTop: `1px solid ${theme.palette.divider}`,
          }}
        >
          <Button onClick={onClose} disabled={isSubmitting} variant="outlined" color="inherit">
            Cancel
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={isSubmitting}
            startIcon={
              isSubmitting ? <CircularProgress size={18} /> : <SaveIcon />
            }
          >
            {isSubmitting
              ? "Saving..."
              : editingCustomer
              ? "Update Customer"
              : "Create Customer"}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
};

export default CustomerDialog;
