import React, { useState, useEffect } from "react";
import {
  Box,
  Button,
  Card,
  CardContent,
  Grid,
  TextField,
  Typography,
  MenuItem,
  Chip,
  Paper,
  InputAdornment,
  IconButton,
  Tooltip,
  ImageList,
  ImageListItem,
  ImageListItemBar,
  Stack,
  useTheme,
} from "@mui/material";
import {
  Add as AddIcon,
  CloudUpload as UploadIcon,
  Save as SaveIcon,
  Cancel as CancelIcon,
  Inventory as InventoryIcon,
  Payments as MoneyIcon,
  Scale as WeightIcon,
  Category as CategoryIcon,
  Info as InfoIcon,
  Close as CloseIcon,
  QrCode2 as BarcodeIcon,
  AutoFixHigh as GenerateIcon,
  QrCodeScanner as ScannerIcon,
} from "@mui/icons-material";
import { useNavigate, useParams } from "react-router-dom";
import { products } from "../services/api";
import { useCategories, useProduct } from "../hooks/useSWR";
import CategoryDialog from "../components/CategoryDialog";
import HeaderCard from "../components/HeaderCard";
import CustomSnackbar from "../components/CustomSnackbar";
import BarcodeDisplay from "../components/Barcode/BarcodeDisplay";
import BarcodeScannerDialog from "../components/Barcode/BarcodeScannerDialog";

const ProductForm = () => {
  const { id } = useParams();
  const theme = useTheme();
  const { data: product, mutate: productMutate } = useProduct(id);
  const { data: categories, mutate } = useCategories();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: "",
    description: "",
    sku: "",
    barcode: "",
    stock_quantity: 0,
    selling_price: "",
    cost_price: "",
    max_stock_level: 100,
    min_stock_level: 10,
    weight: "0",
    dimensions: "",
    tax_rate: 5,
    category: "",
    is_active: true,
  });

  const [selectedImages, setSelectedImages] = useState([]);
  const [imagePreviews, setImagePreviews] = useState([]);
  const [existingImages, setExistingImages] = useState([]);
  const [error, setError] = useState(null);
  const [categoryDialogOpen, setCategoryDialogOpen] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [generateInternalBarcode, setGenerateInternalBarcode] = useState(false);
  const [generatedBarcode, setGeneratedBarcode] = useState("");

  const handleCategorySuccess = (newCategory) => {
    setFormData((prev) => ({ ...prev, category: newCategory.id }));
  };

  const handleImagesChange = (e) => {
    const files = Array.from(e.target.files);
    if (files.length > 0) {
      setSelectedImages((prev) => [...prev, ...files]);
      const newPreviews = files.map((file) => ({
        url: URL.createObjectURL(file),
        isNew: true,
        file,
      }));
      setImagePreviews((prev) => [...prev, ...newPreviews]);
    }
  };

  const handleRemoveImage = (index) => {
    URL.revokeObjectURL(imagePreviews[index].url);
    setSelectedImages((prev) => prev.filter((_, i) => i !== index));
    setImagePreviews((prev) => prev.filter((_, i) => i !== index));
  };

  const handleRemoveExistingImage = async (imageId, index) => {
    if (!id) return;
    try {
      await products.deleteImage(id, imageId);
      setExistingImages((prev) => prev.filter((_, i) => i !== index));
    } catch {
      setError("Failed to delete image");
    }
  };

  const handleGenerateBarcode = async () => {
    if (!id) {
      setGenerateInternalBarcode(true);
      setGeneratedBarcode("Generated securely when this product is saved");
      return;
    }
    try {
      const response = await products.generateBarcode(id, { pack_quantity: 1 });
      setGeneratedBarcode(response.data.barcode);
      await productMutate();
    } catch (err) {
      setError(err.response?.data?.barcode || "Unable to generate an internal barcode");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    try {
      const formDataToSend = new FormData();

      const numericFields = {
        selling_price: parseFloat,
        cost_price: parseFloat,
        weight: parseFloat,
        tax_rate: parseFloat,
        stock_quantity: parseInt,
        min_stock_level: parseInt,
        max_stock_level: parseInt,
      };

      Object.keys(formData).forEach((key) => {
        if (key in numericFields) {
          const value = numericFields[key](formData[key]);
          formDataToSend.append(key, Number.isFinite(value) ? value.toString() : "0");
        } else {
          formDataToSend.append(key, formData[key] ?? "");
        }
      });
      if (generateInternalBarcode) {
        formDataToSend.append("generate_internal_barcode", "true");
      }

      selectedImages.forEach((image) => {
        formDataToSend.append("images", image);
      });

      if (id) {
        await products.update(id, formDataToSend);
      } else {
        await products.create(formDataToSend);
      }

      productMutate();
      navigate("/products");
    } catch (err) {
      const errorMessage = err.response?.data
        ? Object.entries(err.response.data)
            .map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(" ") : value}`)
            .join(", ")
        : "Error saving product";
      setError(errorMessage);
    }
  };

  useEffect(() => {
    if (product) {
      setFormData({
        name: product.name || "",
        description: product.description || "",
        sku: product.sku || "",
        barcode: product.barcode || "",
        stock_quantity: product.stock_quantity || 0,
        selling_price: String(parseFloat(product.selling_price || 0)),
        cost_price: String(parseFloat(product.cost_price || 0)),
        max_stock_level: product.max_stock_level || 0,
        min_stock_level: product.min_stock_level || 0,
        weight: String(product.weight || 0),
        dimensions: product.dimensions || "",
        tax_rate: product.tax_rate ?? 5,
        category: product.category || "",
        is_active: product.is_active !== undefined ? product.is_active : true,
      });
      if (id && product.images) {
        setExistingImages(product.images);
      }
    }
  }, [product, id]);

  useEffect(() => {
    return () => {
      imagePreviews.forEach((preview) => {
        if (preview.isNew) URL.revokeObjectURL(preview.url);
      });
    };
  }, []);

  const sellVal = parseFloat(formData.selling_price || 0);
  const costVal = parseFloat(formData.cost_price || 0);
  const profitMargin =
    sellVal > 0 && costVal >= 0
      ? (((sellVal - costVal) / sellVal) * 100).toFixed(1)
      : 0;

  const allImages = [
    ...existingImages.map((img) => ({ url: img.image, isNew: false, id: img.id })),
    ...imagePreviews,
  ];

  return (
    <Box sx={{ maxWidth: 1160, mx: "auto" }}>
      <CustomSnackbar
        open={Boolean(error)}
        severity="error"
        message={error || ""}
        onClose={() => setError(null)}
      />

      <HeaderCard
        icon={<InventoryIcon />}
        title={id ? "Update Product" : "Add New Product"}
        subtitle="Configure MMK pricing, stock thresholds, and scannable EAN-13 / Code-128 barcodes"
      />

      <form onSubmit={handleSubmit}>
        <Grid container spacing={3}>
          {/* Basic Info */}
          <Grid size={{ xs: 12, md: 7 }}>
            <Card elevation={0} sx={{ borderRadius: 3, height: "100%" }}>
              <CardContent sx={{ p: 3 }}>
                <Typography variant="h6" gutterBottom display="flex" alignItems="center" gap={1}>
                  <InfoIcon fontSize="small" color="primary" /> Basic Information
                </Typography>

                <Grid container spacing={2} sx={{ mt: 0.5 }}>
                  <Grid size={{ xs: 12 }}>
                    <TextField
                      label="Product Name"
                      fullWidth
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      required
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      label="SKU"
                      placeholder="Auto-generated if left blank"
                      fullWidth
                      value={formData.sku}
                      onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                      InputProps={{ className: "font-mono" }}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <Box display="flex" gap={1}>
                      <TextField
                        select
                        label="Category"
                        fullWidth
                        value={formData.category}
                        onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                        required
                      >
                        <MenuItem value="">Select Category</MenuItem>
                        {categories?.results?.map((category) => (
                          <MenuItem key={category.id} value={category.id}>
                            {category.name}
                          </MenuItem>
                        ))}
                      </TextField>
                      <Tooltip title="Add New Category">
                        <Button
                          variant="outlined"
                          onClick={() => setCategoryDialogOpen(true)}
                          sx={{ minWidth: 48 }}
                        >
                          <AddIcon />
                        </Button>
                      </Tooltip>
                    </Box>
                  </Grid>
                  <Grid size={{ xs: 12 }}>
                    <TextField
                      label="Description"
                      fullWidth
                      multiline
                      rows={4}
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    />
                  </Grid>
                </Grid>
              </CardContent>
            </Card>
          </Grid>

          {/* Barcode & Labels */}
          <Grid size={{ xs: 12, md: 5 }}>
            <Card elevation={0} sx={{ borderRadius: 3, height: "100%" }}>
              <CardContent sx={{ p: 3 }}>
                <Typography variant="h6" gutterBottom display="flex" alignItems="center" gap={1}>
                  <BarcodeIcon fontSize="small" color="primary" /> Barcode &amp; Label
                </Typography>

                <Stack spacing={2} sx={{ mt: 1 }}>
                  <TextField
                    label="Manufacturer barcode"
                    placeholder="Scan or enter the code printed on the item"
                    fullWidth
                    value={formData.barcode}
                    onChange={(e) => setFormData({ ...formData, barcode: e.target.value })}
                    InputProps={{ className: "font-mono" }}
                  />

                  <Stack direction="row" spacing={1}>
                    <Button
                      variant="outlined"
                      size="small"
                      startIcon={<GenerateIcon />}
                      onClick={handleGenerateBarcode}
                      sx={{ flex: 1 }}
                    >
                      Generate Internal Code-128
                    </Button>
                    <Button
                      variant="outlined"
                      size="small"
                      startIcon={<ScannerIcon />}
                      onClick={() => setScannerOpen(true)}
                      sx={{ flex: 1 }}
                    >
                      Scan Existing
                    </Button>
                  </Stack>

                  <BarcodeDisplay
                    value={generatedBarcode?.startsWith("INT-") ? generatedBarcode : formData.barcode}
                    productName={formData.name}
                    sku={formData.sku}
                    price={sellVal > 0 ? sellVal : null}
                    height={52}
                    compact
                  />
                </Stack>
              </CardContent>
            </Card>
          </Grid>

          {/* Pricing Section */}
          <Grid size={{ xs: 12, md: 6 }}>
            <Card elevation={0} sx={{ borderRadius: 3, height: "100%" }}>
              <CardContent sx={{ p: 3 }}>
                <Typography variant="h6" gutterBottom display="flex" alignItems="center" gap={1}>
                  <MoneyIcon fontSize="small" color="primary" /> MMK Pricing &amp; Tax
                </Typography>

                <Grid container spacing={2} sx={{ mt: 0.5 }}>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      label="Cost Price"
                      type="number"
                      fullWidth
                      value={formData.cost_price}
                      onChange={(e) => setFormData({ ...formData, cost_price: e.target.value })}
                      required
                      InputProps={{
                        endAdornment: <InputAdornment position="end">MMK</InputAdornment>,
                      }}
                      inputProps={{ min: 0, step: "1" }}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      label="Selling Price"
                      type="number"
                      fullWidth
                      value={formData.selling_price}
                      onChange={(e) => setFormData({ ...formData, selling_price: e.target.value })}
                      required
                      InputProps={{
                        endAdornment: <InputAdornment position="end">MMK</InputAdornment>,
                      }}
                      inputProps={{ min: 0, step: "1" }}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      label="Commercial Tax Rate"
                      type="number"
                      fullWidth
                      value={formData.tax_rate}
                      onChange={(e) => setFormData({ ...formData, tax_rate: e.target.value })}
                      InputProps={{
                        endAdornment: <InputAdornment position="end">%</InputAdornment>,
                      }}
                      inputProps={{ min: 0, max: 100, step: "0.5" }}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }} display="flex" alignItems="center">
                    <Chip
                      label={`Margin: ${profitMargin}%`}
                      color={
                        Number(profitMargin) >= 20
                          ? "success"
                          : Number(profitMargin) >= 10
                            ? "warning"
                            : "error"
                      }
                      variant="outlined"
                    />
                  </Grid>
                </Grid>
              </CardContent>
            </Card>
          </Grid>

          {/* Inventory & Physical Section */}
          <Grid size={{ xs: 12, md: 6 }}>
            <Card elevation={0} sx={{ borderRadius: 3, height: "100%" }}>
              <CardContent sx={{ p: 3 }}>
                <Typography variant="h6" gutterBottom display="flex" alignItems="center" gap={1}>
                  <CategoryIcon fontSize="small" color="primary" /> Inventory &amp; Specs
                </Typography>

                <Grid container spacing={2} sx={{ mt: 0.5 }}>
                  <Grid size={{ xs: 4 }}>
                    <TextField
                      label="Current Stock"
                      type="number"
                      fullWidth
                      value={formData.stock_quantity}
                      onChange={(e) => setFormData({ ...formData, stock_quantity: e.target.value })}
                      required
                      inputProps={{ min: 0 }}
                    />
                  </Grid>
                  <Grid size={{ xs: 4 }}>
                    <TextField
                      label="Low Stock Alert"
                      type="number"
                      fullWidth
                      value={formData.min_stock_level}
                      onChange={(e) => setFormData({ ...formData, min_stock_level: e.target.value })}
                      inputProps={{ min: 0 }}
                    />
                  </Grid>
                  <Grid size={{ xs: 4 }}>
                    <TextField
                      label="Max Level"
                      type="number"
                      fullWidth
                      value={formData.max_stock_level}
                      onChange={(e) => setFormData({ ...formData, max_stock_level: e.target.value })}
                      inputProps={{ min: 0 }}
                    />
                  </Grid>
                  <Grid size={{ xs: 6 }}>
                    <TextField
                      label="Weight"
                      type="number"
                      fullWidth
                      value={formData.weight}
                      onChange={(e) => setFormData({ ...formData, weight: e.target.value })}
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <WeightIcon fontSize="small" />
                          </InputAdornment>
                        ),
                        endAdornment: <InputAdornment position="end">kg</InputAdornment>,
                      }}
                      inputProps={{ min: 0, step: "0.01" }}
                    />
                  </Grid>
                  <Grid size={{ xs: 6 }}>
                    <TextField
                      label="Dimensions"
                      placeholder="e.g. 18 × 12 × 6 cm"
                      fullWidth
                      value={formData.dimensions}
                      onChange={(e) => setFormData({ ...formData, dimensions: e.target.value })}
                    />
                  </Grid>
                </Grid>
              </CardContent>
            </Card>
          </Grid>

          {/* Product Images */}
          <Grid size={{ xs: 12 }}>
            <Card elevation={0} sx={{ borderRadius: 3 }}>
              <CardContent sx={{ p: 3 }}>
                <Typography variant="h6" gutterBottom display="flex" alignItems="center" gap={1}>
                  <UploadIcon fontSize="small" color="primary" /> Product Images
                </Typography>

                <Box
                  sx={{
                    border: `2px dashed ${theme.palette.divider}`,
                    borderRadius: 2,
                    p: 3,
                    textAlign: "center",
                    cursor: "pointer",
                    "&:hover": { borderColor: theme.palette.primary.main },
                  }}
                  onClick={() => document.getElementById("product-images").click()}
                >
                  <UploadIcon sx={{ fontSize: 36, color: "text.secondary", mb: 1 }} />
                  <Typography variant="body2" color="text.secondary">
                    Click to upload product photos (PNG or JPG)
                  </Typography>
                </Box>

                <input
                  accept="image/*"
                  style={{ display: "none" }}
                  id="product-images"
                  type="file"
                  multiple
                  onChange={handleImagesChange}
                />

                {allImages.length > 0 && (
                  <Box sx={{ mt: 2 }}>
                    <ImageList cols={4} gap={12}>
                      {allImages.map((img, index) => (
                        <ImageListItem key={index} sx={{ position: "relative" }}>
                          <img
                            src={img.url}
                            alt={`Product ${index + 1}`}
                            loading="lazy"
                            style={{ height: 150, objectFit: "cover", borderRadius: 8 }}
                          />
                          <ImageListItemBar
                            sx={{
                              background:
                                "linear-gradient(to bottom, rgba(0,0,0,0.65) 0%, rgba(0,0,0,0) 100%)",
                            }}
                            position="top"
                            actionIcon={
                              <IconButton
                                sx={{ color: "white" }}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (img.isNew) {
                                    const newIdx = imagePreviews.findIndex((p) => p.url === img.url);
                                    handleRemoveImage(newIdx);
                                  } else {
                                    const exIdx = existingImages.findIndex((ei) => ei.id === img.id);
                                    handleRemoveExistingImage(img.id, exIdx);
                                  }
                                }}
                              >
                                <CloseIcon />
                              </IconButton>
                            }
                          />
                        </ImageListItem>
                      ))}
                    </ImageList>
                  </Box>
                )}
              </CardContent>
            </Card>
          </Grid>

          {/* Actions */}
          <Grid size={{ xs: 12 }}>
            <Paper
              elevation={0}
              sx={{
                p: 2.5,
                borderRadius: 3,
                border: `1px solid ${theme.palette.divider}`,
              }}
            >
              <Box display="flex" justifyContent="flex-end" gap={2}>
                <Button
                  variant="outlined"
                  startIcon={<CancelIcon />}
                  onClick={() => navigate("/products")}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="contained" startIcon={<SaveIcon />}>
                  {id ? "Save Changes" : "Create Product"}
                </Button>
              </Box>
            </Paper>
          </Grid>
        </Grid>
      </form>

      <CategoryDialog
        open={categoryDialogOpen}
        onClose={() => setCategoryDialogOpen(false)}
        onSuccess={handleCategorySuccess}
        mutate={mutate}
      />

      <BarcodeScannerDialog
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        mode="raw"
        onScan={(code) => setFormData((prev) => ({ ...prev, barcode: code }))}
        title="Scan Barcode into Product"
      />
    </Box>
  );
};

export default ProductForm;
