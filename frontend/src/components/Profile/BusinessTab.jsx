import React, { useState, useEffect } from "react";
import {
  Box,
  Typography,
  TextField,
  Button,
  Grid,
  Card,
  CardContent,
  Alert,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  InputAdornment,
  useTheme,
  alpha,
  Stack,
  Avatar,
} from "@mui/material";
import { Edit, Save, Cancel, Upload } from "@mui/icons-material";

function BusinessTab({ vendorDetails, onUpdate, canManageVendor, loading }) {
  const [vendorForm, setVendorForm] = useState({
    name: "",
    tagline: "",
    business_type: "retail",
    contact_person: "",
    email: "",
    phone: "",
    address: "",
    city: "Yangon",
    state: "Yangon Region",
    postal_code: "",
    country: "Myanmar",
    gstin: "",
    pan_number: "",
    payment_terms: "Due on Receipt",
    credit_limit: "0",
    currency: "MMK",
    tax_rate: "5.0",
    website: "",
    logo: null,
  });
  const [isEditing, setIsEditing] = useState(false);
  const [logoPreview, setLogoPreview] = useState(null);
  const theme = useTheme();

  const isCreationMode = !vendorDetails?.id;

  useEffect(() => {
    if (vendorDetails && vendorDetails.id) {
      setVendorForm(vendorDetails);
      setLogoPreview(vendorDetails.logo || null);
      setIsEditing(false);
    } else {
      setIsEditing(true);
    }
  }, [vendorDetails]);

  const handleLogoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setVendorForm({ ...vendorForm, logo: file });
      setLogoPreview(URL.createObjectURL(file));
    }
  };

  const handleSave = async () => {
    await onUpdate(vendorForm);
  };

  const handleCancel = () => {
    if (isCreationMode) {
      setVendorForm({
        name: "",
        tagline: "",
        business_type: "retail",
        contact_person: "",
        email: "",
        phone: "",
        address: "",
        city: "Yangon",
        state: "Yangon Region",
        postal_code: "",
        country: "Myanmar",
        gstin: "",
        pan_number: "",
        payment_terms: "Due on Receipt",
        credit_limit: "0",
        currency: "MMK",
        tax_rate: "5.0",
        website: "",
        logo: null,
      });
      setLogoPreview(null);
    } else {
      setVendorForm(vendorDetails);
      setLogoPreview(vendorDetails.logo || null);
      setIsEditing(false);
    }
  };

  if (!canManageVendor && !isCreationMode) {
    return (
      <Alert severity="warning">
        You don't have permission to manage business details.
      </Alert>
    );
  }

  return (
    <Card elevation={0}>
      <CardContent sx={{ p: { xs: 2.5, md: 3.5 } }}>
        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 2,
            mb: 3.5,
          }}
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
            <Avatar
              src={logoPreview}
              alt="Business Logo"
              sx={{
                width: 60,
                height: 60,
                borderRadius: 2,
                border: `1px solid ${theme.palette.divider}`,
                backgroundColor: alpha(theme.palette.primary.main, 0.08),
              }}
            />
            <Box>
              <Typography variant="h5" fontWeight={700}>
                {isCreationMode ? "Create Your Business" : "Business Information"}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {isCreationMode
                  ? "Set up your Myanmar store profile for MMK receipts and invoices"
                  : "Manage your store details, MMK currency, and tax configuration"}
              </Typography>
            </Box>
          </Box>

          {!isCreationMode && (
            <>
              {!isEditing ? (
                <Button
                  variant="contained"
                  startIcon={<Edit />}
                  onClick={() => setIsEditing(true)}
                >
                  Edit Business
                </Button>
              ) : (
                <Stack direction="row" spacing={1}>
                  <Button
                    variant="outlined"
                    startIcon={<Cancel />}
                    onClick={handleCancel}
                  >
                    Cancel
                  </Button>
                  <Button
                    variant="contained"
                    startIcon={<Save />}
                    onClick={handleSave}
                    disabled={loading}
                  >
                    Save Changes
                  </Button>
                </Stack>
              )}
            </>
          )}
        </Box>

        {(isEditing || isCreationMode) && (
          <Box sx={{ mb: 3 }}>
            <Button
              variant="outlined"
              component="label"
              startIcon={<Upload />}
            >
              {logoPreview ? "Change Logo" : "Upload Logo"}
              <input
                type="file"
                hidden
                accept="image/*"
                onChange={handleLogoChange}
              />
            </Button>
          </Box>
        )}

        <Grid container spacing={2.5}>
          <Grid size={{ xs: 12, md: 6 }}>
            <TextField
              fullWidth
              label="Business Name"
              required
              value={vendorForm.name || ""}
              onChange={(e) =>
                setVendorForm({ ...vendorForm, name: e.target.value })
              }
              disabled={!isEditing && !isCreationMode}
              variant={isEditing || isCreationMode ? "outlined" : "filled"}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <FormControl
              fullWidth
              disabled={!isEditing && !isCreationMode}
              variant={isEditing || isCreationMode ? "outlined" : "filled"}
            >
              <InputLabel>Business Type</InputLabel>
              <Select
                label="Business Type"
                value={vendorForm.business_type || "retail"}
                onChange={(e) =>
                  setVendorForm({
                    ...vendorForm,
                    business_type: e.target.value,
                  })
                }
              >
                <MenuItem value="retail">Retail Store</MenuItem>
                <MenuItem value="restaurant">Restaurant / Cafe</MenuItem>
                <MenuItem value="service">Service Provider</MenuItem>
                <MenuItem value="wholesale">Wholesale</MenuItem>
                <MenuItem value="other">Other</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <TextField
              fullWidth
              label="Contact Person"
              value={vendorForm.contact_person || ""}
              onChange={(e) =>
                setVendorForm({ ...vendorForm, contact_person: e.target.value })
              }
              disabled={!isEditing && !isCreationMode}
              variant={isEditing || isCreationMode ? "outlined" : "filled"}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <TextField
              fullWidth
              label="Email"
              type="email"
              required
              value={vendorForm.email || ""}
              onChange={(e) =>
                setVendorForm({ ...vendorForm, email: e.target.value })
              }
              disabled={!isEditing && !isCreationMode}
              variant={isEditing || isCreationMode ? "outlined" : "filled"}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <TextField
              fullWidth
              label="Phone"
              required
              value={vendorForm.phone || ""}
              onChange={(e) =>
                setVendorForm({ ...vendorForm, phone: e.target.value })
              }
              disabled={!isEditing && !isCreationMode}
              variant={isEditing || isCreationMode ? "outlined" : "filled"}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <TextField
              fullWidth
              label="Business Tagline"
              value={vendorForm.tagline || ""}
              onChange={(e) =>
                setVendorForm({ ...vendorForm, tagline: e.target.value })
              }
              disabled={!isEditing && !isCreationMode}
              variant={isEditing || isCreationMode ? "outlined" : "filled"}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <TextField
              fullWidth
              label="Website URL"
              type="url"
              value={vendorForm.website || ""}
              onChange={(e) =>
                setVendorForm({ ...vendorForm, website: e.target.value })
              }
              disabled={!isEditing && !isCreationMode}
              variant={isEditing || isCreationMode ? "outlined" : "filled"}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <TextField
              fullWidth
              label="Tax ID / Commercial Registration"
              value={vendorForm.gstin || ""}
              onChange={(e) =>
                setVendorForm({ ...vendorForm, gstin: e.target.value })
              }
              disabled={!isEditing && !isCreationMode}
              variant={isEditing || isCreationMode ? "outlined" : "filled"}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <TextField
              fullWidth
              label="Currency"
              value={vendorForm.currency || "MMK"}
              onChange={(e) =>
                setVendorForm({ ...vendorForm, currency: e.target.value })
              }
              disabled={!isEditing && !isCreationMode}
              variant={isEditing || isCreationMode ? "outlined" : "filled"}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <TextField
              fullWidth
              label="Payment Terms"
              value={vendorForm.payment_terms || ""}
              onChange={(e) =>
                setVendorForm({ ...vendorForm, payment_terms: e.target.value })
              }
              disabled={!isEditing && !isCreationMode}
              variant={isEditing || isCreationMode ? "outlined" : "filled"}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <TextField
              fullWidth
              label="Default Credit Limit"
              type="number"
              value={vendorForm.credit_limit || ""}
              onChange={(e) =>
                setVendorForm({ ...vendorForm, credit_limit: e.target.value })
              }
              disabled={!isEditing && !isCreationMode}
              variant={isEditing || isCreationMode ? "outlined" : "filled"}
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">MMK</InputAdornment>
                ),
              }}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <TextField
              fullWidth
              label="Commercial Tax Rate"
              type="number"
              value={vendorForm.tax_rate || ""}
              onChange={(e) =>
                setVendorForm({ ...vendorForm, tax_rate: e.target.value })
              }
              disabled={!isEditing && !isCreationMode}
              variant={isEditing || isCreationMode ? "outlined" : "filled"}
              InputProps={{
                endAdornment: <InputAdornment position="end">%</InputAdornment>,
              }}
            />
          </Grid>
          <Grid size={{ xs: 12 }}>
            <TextField
              fullWidth
              label="Business Address"
              multiline
              rows={2}
              required
              value={vendorForm.address || ""}
              onChange={(e) =>
                setVendorForm({ ...vendorForm, address: e.target.value })
              }
              disabled={!isEditing && !isCreationMode}
              variant={isEditing || isCreationMode ? "outlined" : "filled"}
            />
          </Grid>
        </Grid>

        {isCreationMode && (
          <Box sx={{ mt: 3, display: "flex", justifyContent: "flex-end" }}>
            <Button
              variant="contained"
              size="large"
              startIcon={<Save />}
              onClick={handleSave}
              disabled={
                loading ||
                !vendorForm.name ||
                !vendorForm.email ||
                !vendorForm.phone ||
                !vendorForm.address
              }
            >
              Create Business
            </Button>
          </Box>
        )}
      </CardContent>
    </Card>
  );
}

export default BusinessTab;
