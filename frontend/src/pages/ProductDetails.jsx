import React, { useState } from "react";
import {
  Box,
  Button,
  Card,
  CardContent,
  Grid,
  Typography,
  Chip,
  Stack,
  Paper,
  IconButton,
  Tooltip,
  Tab,
  Tabs,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  InputAdornment,
  Fab,
  useTheme,
  useMediaQuery,
  Breadcrumbs,
  Link,
  Skeleton,
  Table,
  TableContainer,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  Avatar,
  alpha,
} from "@mui/material";
import {
  ArrowBack,
  Edit,
  Share,
  Print,
  ContentCopy,
  Inventory2,
  Payments,
  TrendingUp,
  Warning,
  CheckCircle,
  Error as ErrorIcon,
  Refresh,
  Add,
  Remove,
  QrCode2,
  Bookmark,
  BookmarkBorder,
  Analytics,
  History,
  LocalOffer,
  Category,
  ImageNotSupported,
  ChevronLeft,
  ChevronRight,
} from "@mui/icons-material";
import { useNavigate, useParams } from "react-router-dom";
import { mutate as globalMutate } from "swr";
import { useProduct, useStockMovements } from "../hooks/useSWR";
import { products as productsApi } from "../services/api";
import Pagination from "../components/Pagination";
import BarcodeDisplay from "../components/Barcode/BarcodeDisplay";
import BarcodeScannerDialog from "../components/Barcode/BarcodeScannerDialog";
import CustomSnackbar from "../components/CustomSnackbar";
import { formatCurrency, formatDate } from "../utils/utilitys";

const ProductImage = ({ product, isBookmarked, setIsBookmarked, onOpenBarcodeTab }) => {
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [imageErrors, setImageErrors] = useState({});

  const images = [];
  if (product.images && Array.isArray(product.images)) {
    images.push(...product.images.map((img) => img.image || img));
  }
  if (product.image && !images.includes(product.image)) {
    images.push(product.image);
  }

  const hasMultipleImages = images.length > 1;
  const currentImage = images[currentImageIndex];

  return (
    <Box sx={{ position: "relative", height: 320, display: "flex", flexDirection: "column" }}>
      <Box sx={{ position: "relative", flex: 1, overflow: "hidden" }}>
        {!imageErrors[currentImageIndex] && currentImage ? (
          <img
            src={currentImage}
            alt={`${product.name} - Image ${currentImageIndex + 1}`}
            style={{ width: "100%", height: "100%", objectFit: "contain", padding: "16px" }}
            onError={() => setImageErrors((prev) => ({ ...prev, [currentImageIndex]: true }))}
          />
        ) : (
          <Box
            sx={{
              width: "100%",
              height: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexDirection: "column",
              gap: 1,
              color: "text.secondary",
            }}
          >
            <ImageNotSupported sx={{ fontSize: 56 }} />
            <Typography variant="body2">No image uploaded</Typography>
          </Box>
        )}

        {hasMultipleImages && !imageErrors[currentImageIndex] && currentImage && (
          <>
            <IconButton
              onClick={(e) => {
                e.stopPropagation();
                setCurrentImageIndex((prev) => (prev - 1 + images.length) % images.length);
              }}
              sx={{ position: "absolute", left: 8, top: "50%", transform: "translateY(-50%)" }}
            >
              <ChevronLeft />
            </IconButton>
            <IconButton
              onClick={(e) => {
                e.stopPropagation();
                setCurrentImageIndex((prev) => (prev + 1) % images.length);
              }}
              sx={{ position: "absolute", right: 8, top: "50%", transform: "translateY(-50%)" }}
            >
              <ChevronRight />
            </IconButton>
          </>
        )}

        <Box sx={{ position: "absolute", top: 12, right: 12, display: "flex", gap: 0.75 }}>
          <IconButton onClick={() => setIsBookmarked(!isBookmarked)} size="small">
            {isBookmarked ? <Bookmark color="primary" /> : <BookmarkBorder />}
          </IconButton>
          <Tooltip title="View Barcode & Print Labels">
            <IconButton onClick={onOpenBarcodeTab} size="small">
              <QrCode2 />
            </IconButton>
          </Tooltip>
        </Box>
      </Box>
    </Box>
  );
};

const KeyMetrics = ({ product, profitMargin, getStockValue }) => {
  const theme = useTheme();
  const metrics = [
    {
      icon: <Payments fontSize="small" />,
      value: formatCurrency(product.selling_price),
      label: "Selling Price",
      color: theme.palette.primary.main,
    },
    {
      icon: <TrendingUp fontSize="small" />,
      value: `${profitMargin}%`,
      label: "Profit Margin",
      color: theme.palette.success.main,
    },
    {
      icon: <Inventory2 fontSize="small" />,
      value: product.stock_quantity,
      label: "On Hand",
      color: theme.palette.warning.main,
    },
    {
      icon: <LocalOffer fontSize="small" />,
      value: formatCurrency(getStockValue()),
      label: "Retail Value",
      color: theme.palette.secondary.main,
    },
  ];

  return (
    <Grid container spacing={2}>
      {metrics.map((metric, index) => (
        <Grid key={index} size={{ xs: 6, sm: 3 }}>
          <Paper
            elevation={0}
            sx={{
              p: 2,
              borderRadius: 2.5,
              border: `1px solid ${theme.palette.divider}`,
              textAlign: "left",
            }}
          >
            <Avatar
              variant="rounded"
              sx={{
                width: 34,
                height: 34,
                mb: 1,
                bgcolor: alpha(metric.color, 0.1),
                color: metric.color,
              }}
            >
              {metric.icon}
            </Avatar>
            <Typography
              variant="h6"
              fontWeight={700}
              className="tabular-nums"
              noWrap
            >
              {metric.value}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {metric.label}
            </Typography>
          </Paper>
        </Grid>
      ))}
    </Grid>
  );
};

const StockHistoryTab = ({ productId }) => {
  const [page, setPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  const { data: stockMovements, isLoading, error } = useStockMovements({
    product: productId,
    page,
    page_size: itemsPerPage,
  });

  const movements = stockMovements?.results || [];
  const totalCount = stockMovements?.count || 0;
  const totalPages = Math.ceil(totalCount / itemsPerPage);

  if (isLoading) {
    return (
      <Box px={3}>
        <Skeleton variant="rectangular" height={320} sx={{ borderRadius: 2 }} />
      </Box>
    );
  }

  if (error) {
    return (
      <Box px={3}>
        <Alert severity="error">Failed to load stock history</Alert>
      </Box>
    );
  }

  return (
    <Box px={3}>
      <Typography variant="h6" fontWeight={700} sx={{ mb: 2 }}>
        Stock Movements
      </Typography>
      {movements.length === 0 ? (
        <Alert severity="info">No stock movements recorded yet</Alert>
      ) : (
        <>
          <Paper elevation={0} sx={{ border: "1px solid", borderColor: "divider", borderRadius: 2 }}>
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Date</TableCell>
                    <TableCell>Type</TableCell>
                    <TableCell align="right">Qty</TableCell>
                    <TableCell>Reference</TableCell>
                    <TableCell>Notes</TableCell>
                    <TableCell>Operator</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {movements.map((movement) => (
                    <TableRow key={movement.id}>
                      <TableCell>{formatDate(movement.created_at)}</TableCell>
                      <TableCell>
                        <Chip
                          label={movement.movement_type}
                          size="small"
                          color={movement.movement_type === "out" ? "warning" : "success"}
                          variant="outlined"
                        />
                      </TableCell>
                      <TableCell align="right" className="tabular-nums">
                        <strong>{movement.quantity}</strong>
                      </TableCell>
                      <TableCell className="font-mono">{movement.reference || "-"}</TableCell>
                      <TableCell>{movement.notes || "-"}</TableCell>
                      <TableCell>{movement.user_name || "-"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>

          {totalCount > 0 && (
            <Box sx={{ mt: 2 }}>
              <Pagination
                currentPage={page}
                totalPages={totalPages}
                totalCount={totalCount}
                itemsPerPage={itemsPerPage}
                onPageChange={(newPage) => setPage(newPage)}
                onItemsPerPageChange={(n) => {
                  setItemsPerPage(n);
                  setPage(1);
                }}
                showItemsPerPage={true}
                showInfo={true}
                itemsPerPageOptions={[10, 20, 50]}
              />
            </Box>
          )}
        </>
      )}
    </Box>
  );
};

const ProductDetails = () => {
  const theme = useTheme();
  const navigate = useNavigate();
  const { id } = useParams();
  const { data: product, error: productError, isLoading, mutate: productMutate } = useProduct(id);
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));

  const [tabValue, setTabValue] = useState(0);
  const [stockDialog, setStockDialog] = useState({ open: false, type: "add" });
  const [stockAmount, setStockAmount] = useState("");
  const [stockNotes, setStockNotes] = useState("");
  const [stockReference, setStockReference] = useState("");
  const [stockBarcode, setStockBarcode] = useState("");
  const [stockScannerOpen, setStockScannerOpen] = useState(false);
  const [stockSubmitting, setStockSubmitting] = useState(false);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [snackbar, setSnackbar] = useState({ open: false, message: "", severity: "success" });
  const [barcodePackQuantity, setBarcodePackQuantity] = useState("1");
  const [barcodeSellingPrice, setBarcodeSellingPrice] = useState("");
  const [barcodeToAttach, setBarcodeToAttach] = useState("");
  const [barcodeBusy, setBarcodeBusy] = useState(false);

  const showToast = (message, severity = "success") => {
    setSnackbar({ open: true, message, severity });
  };

  const generateInternalBarcode = async () => {
    const packQuantity = Number.parseInt(barcodePackQuantity, 10);
    if (!Number.isInteger(packQuantity) || packQuantity < 1) {
      showToast("Pack quantity must be a positive whole number", "warning");
      return;
    }
    setBarcodeBusy(true);
    try {
      const response = await productsApi.generateBarcode(id, {
        pack_quantity: packQuantity,
        selling_price: barcodeSellingPrice.trim() ? barcodeSellingPrice : null,
      });
      await productMutate();
      showToast(`Internal barcode ready: ${response.data.barcode}`);
    } catch (err) {
      showToast(err.response?.data?.barcode || "Could not generate barcode", "error");
    } finally {
      setBarcodeBusy(false);
    }
  };

  const attachBarcode = async () => {
    const printedValue = barcodeToAttach.trim();
    const packQuantity = Number.parseInt(barcodePackQuantity, 10);
    if (!printedValue || !Number.isInteger(packQuantity) || packQuantity < 1) {
      showToast("Enter a barcode and a positive whole-number pack quantity", "warning");
      return;
    }
    setBarcodeBusy(true);
    try {
      await productsApi.addBarcode(id, {
        printed_value: printedValue,
        source: printedValue.startsWith("INT-") ? "internal" : "manufacturer",
        role: packQuantity > 1 ? "pack" : "secondary",
        pack_quantity: packQuantity,
        selling_price: barcodeSellingPrice.trim() ? barcodeSellingPrice : null,
      });
      setBarcodeToAttach("");
      await productMutate();
      showToast("Barcode added to this product");
    } catch (err) {
      const data = err.response?.data;
      showToast(data?.printed_value?.[0] || data?.detail || "Could not add barcode", "error");
    } finally {
      setBarcodeBusy(false);
    }
  };

  const retireBarcode = async (mapping) => {
    try {
      await productsApi.retireBarcode(id, mapping.id, { reason: "Retired from product barcode settings" });
      await productMutate();
      showToast("Barcode retired; historical sales remain unchanged");
    } catch (err) {
      showToast(err.response?.data?.detail || "Could not retire barcode", "error");
    }
  };

  const getStockStatus = () => {
    if (!product) return { label: "N/A", color: "default", icon: <ErrorIcon fontSize="small" /> };
    if (product.stock_quantity === 0) {
      return { label: "Out of Stock", color: "error", icon: <ErrorIcon fontSize="small" /> };
    }
    if (product.is_low_stock) {
      return { label: "Low Stock", color: "warning", icon: <Warning fontSize="small" /> };
    }
    return { label: "In Stock", color: "success", icon: <CheckCircle fontSize="small" /> };
  };

  const getProfitMargin = () => {
    if (!product) return "0";
    const costPrice = parseFloat(product.cost_price || 0);
    const sellingPrice = parseFloat(product.selling_price || 0);
    if (sellingPrice <= 0) return "0";
    return (((sellingPrice - costPrice) / sellingPrice) * 100).toFixed(1);
  };

  const getStockValue = () => {
    if (!product) return 0;
    return parseFloat(product.selling_price || 0) * (product.stock_quantity || 0);
  };

  const getProfitPerUnit = () => {
    if (!product) return 0;
    return parseFloat(product.selling_price || 0) - parseFloat(product.cost_price || 0);
  };

  const handleStockUpdate = async () => {
    const qty = parseInt(stockAmount, 10);
    if (!qty || qty <= 0) {
      showToast("Please enter a valid positive quantity", "warning");
      return;
    }
    if (stockDialog.type === "remove" && qty > product.stock_quantity) {
      showToast("Cannot remove more than current stock", "error");
      return;
    }

    setStockSubmitting(true);
    try {
      const result = stockBarcode.trim()
        ? await productsApi.scanStock(id, {
            barcode: stockBarcode.trim(),
            quantity: qty,
            movement_type: stockDialog.type === "add" ? "in" : "out",
            reference: stockReference,
            notes: stockNotes,
          })
        : await productsApi.adjustStock(id, {
            type: stockDialog.type,
            quantity: qty,
            notes: stockNotes,
            reference: stockReference,
          });
      await productMutate();
      globalMutate((key) => Array.isArray(key) && key[0] === "stock-movements");
      showToast(
        stockBarcode.trim()
          ? `${result.data.product}: ${result.data.stock_units_changed} stock unit(s) ${stockDialog.type === "add" ? "received" : "removed"}`
          : `Stock ${stockDialog.type === "add" ? "increased" : "reduced"} by ${qty} units`,
        "success"
      );
      setStockDialog({ open: false, type: "add" });
      setStockAmount("");
      setStockBarcode("");
      setStockNotes("");
      setStockReference("");
    } catch (err) {
      showToast(err.response?.data?.error || err.response?.data?.barcode || "Failed to adjust stock", "error");
    } finally {
      setStockSubmitting(false);
    }
  };

  const handleCopy = async (text, label) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast(`${label} copied to clipboard`, "success");
    } catch {
      showToast(`Failed to copy ${label}`, "error");
    }
  };

  const stockStatus = getStockStatus();
  const profitMargin = getProfitMargin();

  if (productError) {
    return (
      <Box display="flex" flexDirection="column" alignItems="center" justifyContent="center" py={10} gap={2}>
        <ErrorIcon color="error" sx={{ fontSize: 56 }} />
        <Typography variant="h5" color="error">
          Failed to load product
        </Typography>
        <Button variant="contained" onClick={() => navigate("/products")} startIcon={<ArrowBack />}>
          Back to Products
        </Button>
      </Box>
    );
  }

  if (isLoading || !product) {
    return (
      <Box>
        <Skeleton variant="text" width={200} height={32} sx={{ mb: 3 }} />
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, md: 5 }}>
            <Skeleton variant="rectangular" height={360} sx={{ borderRadius: 3 }} />
          </Grid>
          <Grid size={{ xs: 12, md: 7 }}>
            <Skeleton variant="rectangular" height={360} sx={{ borderRadius: 3 }} />
          </Grid>
        </Grid>
      </Box>
    );
  }

  return (
    <Box sx={{ width: "100%" }}>
      <CustomSnackbar
        open={snackbar.open}
        severity={snackbar.severity}
        message={snackbar.message}
        onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
      />

      <Breadcrumbs sx={{ mb: 2.5 }}>
        <Link
          underline="hover"
          color="inherit"
          href="/products"
          onClick={(e) => {
            e.preventDefault();
            navigate("/products");
          }}
          sx={{ display: "flex", alignItems: "center", gap: 0.75, cursor: "pointer" }}
        >
          <Inventory2 fontSize="small" />
          Products
        </Link>
        <Typography color="text.primary" fontWeight={600}>
          {product.name}
        </Typography>
      </Breadcrumbs>

      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12, md: 5 }}>
          <Card elevation={0} sx={{ borderRadius: 3, height: "100%" }}>
            <ProductImage
              product={product}
              isBookmarked={isBookmarked}
              setIsBookmarked={setIsBookmarked}
              onOpenBarcodeTab={() => setTabValue(2)}
            />
            <CardContent sx={{ borderTop: `1px solid ${theme.palette.divider}` }}>
              <Stack direction="row" spacing={1}>
                <Button
                  variant="contained"
                  startIcon={<Edit />}
                  onClick={() => navigate(`/products/${id}/edit`)}
                  sx={{ flex: 1 }}
                >
                  Edit Product
                </Button>
                <Tooltip title="Copy Product Link">
                  <IconButton
                    onClick={() => handleCopy(window.location.href, "Product link")}
                    sx={{ border: `1px solid ${theme.palette.divider}`, borderRadius: 2 }}
                  >
                    <Share fontSize="small" />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Open Barcode Labels">
                  <IconButton
                    onClick={() => setTabValue(2)}
                    sx={{ border: `1px solid ${theme.palette.divider}`, borderRadius: 2 }}
                  >
                    <Print fontSize="small" />
                  </IconButton>
                </Tooltip>
              </Stack>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 7 }}>
          <Stack spacing={2.5}>
            <Paper
              elevation={0}
              sx={{ p: 3, borderRadius: 3, border: `1px solid ${theme.palette.divider}` }}
            >
              <Stack direction="row" justifyContent="space-between" alignItems="flex-start" gap={2}>
                <Box>
                  <Typography variant={isMobile ? "h5" : "h4"} fontWeight={700} sx={{ mb: 1 }}>
                    {product.name}
                  </Typography>
                  <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                    <Chip
                      label={product.sku}
                      variant="outlined"
                      size="small"
                      onClick={() => handleCopy(product.sku, "SKU")}
                      onDelete={() => handleCopy(product.sku, "SKU")}
                      deleteIcon={<ContentCopy fontSize="small" />}
                      sx={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: 600 }}
                    />
                    <Chip
                      label={product.category_name}
                      color="primary"
                      size="small"
                      icon={<Category fontSize="small" />}
                    />
                    <Chip
                      label={stockStatus.label}
                      color={stockStatus.color}
                      size="small"
                      icon={stockStatus.icon}
                    />
                  </Stack>
                </Box>
                <IconButton
                  onClick={() => navigate("/products")}
                  sx={{ border: `1px solid ${theme.palette.divider}` }}
                >
                  <ArrowBack fontSize="small" />
                </IconButton>
              </Stack>

              {product.description && (
                <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
                  {product.description}
                </Typography>
              )}
            </Paper>

            <KeyMetrics
              product={product}
              profitMargin={profitMargin}
              getStockValue={getStockValue}
            />

            <Paper
              elevation={0}
              sx={{ p: 3, borderRadius: 3, border: `1px solid ${theme.palette.divider}` }}
            >
              <Stack
                direction="row"
                justifyContent="space-between"
                alignItems="center"
                sx={{ mb: 2 }}
                flexWrap="wrap"
                gap={1.5}
              >
                <Typography variant="h6" fontWeight={700}>
                  Stock Adjustments
                </Typography>
                <Stack direction="row" spacing={1}>
                  <Button
                    variant="contained"
                    color="success"
                    startIcon={<Add />}
                    onClick={() => setStockDialog({ open: true, type: "add" })}
                    size="small"
                  >
                    Add Stock
                  </Button>
                  <Button
                    variant="outlined"
                    color="warning"
                    startIcon={<Remove />}
                    onClick={() => setStockDialog({ open: true, type: "remove" })}
                    size="small"
                  >
                    Remove Stock
                  </Button>
                </Stack>
              </Stack>
              <Grid container spacing={2}>
                <Grid size={{ xs: 4 }}>
                  <Typography variant="caption" color="text.secondary">
                    Min Alert
                  </Typography>
                  <Typography variant="h6" fontWeight={700} className="tabular-nums">
                    {product.min_stock_level ?? 0}
                  </Typography>
                </Grid>
                <Grid size={{ xs: 4 }}>
                  <Typography variant="caption" color="text.secondary">
                    Max Target
                  </Typography>
                  <Typography variant="h6" fontWeight={700} className="tabular-nums">
                    {product.max_stock_level ?? 0}
                  </Typography>
                </Grid>
                <Grid size={{ xs: 4 }}>
                  <Typography variant="caption" color="text.secondary">
                    Current On Hand
                  </Typography>
                  <Typography variant="h6" fontWeight={700} className="tabular-nums">
                    {product.stock_quantity}
                  </Typography>
                </Grid>
              </Grid>
            </Paper>
          </Stack>
        </Grid>
      </Grid>

      <Paper
        elevation={0}
        sx={{
          borderRadius: 3,
          border: `1px solid ${theme.palette.divider}`,
          overflow: "hidden",
        }}
      >
        <Tabs
          value={tabValue}
          onChange={(_, newValue) => setTabValue(newValue)}
          variant={isMobile ? "scrollable" : "standard"}
          scrollButtons="auto"
          sx={{ borderBottom: `1px solid ${theme.palette.divider}` }}
        >
          <Tab label="Details" icon={<Analytics fontSize="small" />} iconPosition="start" />
          <Tab label="Stock History" icon={<History fontSize="small" />} iconPosition="start" />
          <Tab label="Barcode & Labels" icon={<QrCode2 fontSize="small" />} iconPosition="start" />
        </Tabs>

        {tabValue === 0 && (
          <Box sx={{ py: 3 }}>
            <Grid container spacing={3} px={3}>
              <Grid size={{ xs: 12, md: 6 }}>
                <Typography variant="h6" fontWeight={700} sx={{ mb: 2 }}>
                  Product Specifications
                </Typography>
                <Stack spacing={1.5}>
                  {[
                    { label: "SKU", value: product.sku },
                    { label: "Category", value: product.category_name },
                    { label: "Barcode", value: product.barcode || "N/A" },
                    { label: "Weight", value: product.weight ? `${product.weight} kg` : "N/A" },
                    { label: "Dimensions", value: product.dimensions || "N/A" },
                    { label: "Commercial Tax", value: `${product.tax_rate || 0}%` },
                    { label: "Status", value: product.is_active ? "Active" : "Inactive" },
                  ].map((item, idx) => (
                    <Stack key={idx} direction="row" justifyContent="space-between" alignItems="center">
                      <Typography variant="body2" color="text.secondary">
                        {item.label}
                      </Typography>
                      <Typography variant="body2" fontWeight={600}>
                        {item.value}
                      </Typography>
                    </Stack>
                  ))}
                </Stack>
              </Grid>

              <Grid size={{ xs: 12, md: 6 }}>
                <Typography variant="h6" fontWeight={700} sx={{ mb: 2 }}>
                  MMK Pricing &amp; Valuation
                </Typography>
                <Stack spacing={1.5}>
                  {[
                    { label: "Cost Price", value: formatCurrency(product.cost_price) },
                    { label: "Selling Price", value: formatCurrency(product.selling_price) },
                    { label: "Profit per Unit", value: formatCurrency(getProfitPerUnit()) },
                    { label: "Profit Margin", value: `${profitMargin}%` },
                    { label: "Total Retail Value", value: formatCurrency(getStockValue()) },
                  ].map((item, idx) => (
                    <Stack key={idx} direction="row" justifyContent="space-between" alignItems="center">
                      <Typography variant="body2" color="text.secondary">
                        {item.label}
                      </Typography>
                      <Typography variant="body2" fontWeight={700} className="tabular-nums">
                        {item.value}
                      </Typography>
                    </Stack>
                  ))}
                </Stack>
              </Grid>
            </Grid>
          </Box>
        )}

        {tabValue === 1 && (
          <Box sx={{ py: 3 }}>
            <StockHistoryTab productId={id} />
          </Box>
        )}

        {tabValue === 2 && (
          <Box sx={{ p: 3 }}>
            <Stack spacing={2}>
              <Typography variant="h6" fontWeight={700}>Barcode mappings and printable labels</Typography>
              <Typography variant="body2" color="text.secondary">
                Manufacturer codes remain unchanged. Internal labels use a namespaced Code 128 value; pack quantity controls stock deduction.
              </Typography>
              <Stack direction={{ xs: "column", sm: "row" }} spacing={1} alignItems="center">
                <TextField
                  label="Units in this pack"
                  type="number"
                  size="small"
                  value={barcodePackQuantity}
                  onChange={(event) => setBarcodePackQuantity(event.target.value)}
                  inputProps={{ min: 1, step: 1 }}
                  sx={{ width: { xs: "100%", sm: 180 } }}
                />
                <TextField
                  label="Pack selling price (optional)"
                  type="number"
                  size="small"
                  value={barcodeSellingPrice}
                  onChange={(event) => setBarcodeSellingPrice(event.target.value)}
                  inputProps={{ min: 0, step: "0.01" }}
                  sx={{ width: { xs: "100%", sm: 220 } }}
                />
                <Button variant="contained" disabled={barcodeBusy} onClick={generateInternalBarcode}>
                  Generate internal Code 128
                </Button>
              </Stack>
              <Stack direction={{ xs: "column", sm: "row" }} spacing={1} alignItems="center">
                <TextField
                  label="Scanned or entered barcode"
                  size="small"
                  value={barcodeToAttach}
                  onChange={(event) => setBarcodeToAttach(event.target.value)}
                  inputProps={{ className: "font-mono" }}
                  sx={{ flex: 1, width: { xs: "100%", sm: "auto" } }}
                />
                <Button variant="outlined" disabled={barcodeBusy} onClick={attachBarcode}>
                  Add barcode mapping
                </Button>
              </Stack>
              {(product.barcode_mappings || []).filter((mapping) => mapping.is_active).length ? (
                <Grid container spacing={2}>
                  {(product.barcode_mappings || []).filter((mapping) => mapping.is_active).map((mapping) => (
                    <Grid size={{ xs: 12, md: 6 }} key={mapping.id}>
                      <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                        <Stack spacing={1.5}>
                          <BarcodeDisplay
                            value={mapping.printed_value}
                            productName={`${product.name}${mapping.pack_quantity > 1 ? ` (${mapping.pack_quantity}-pack)` : ""}`}
                            sku={product.sku}
                            price={mapping.selling_price || product.selling_price}
                            height={64}
                          />
                          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                            <Chip label={mapping.role} size="small" color={mapping.role === "primary" ? "primary" : "default"} />
                            <Chip label={`${mapping.pack_quantity} stock unit(s)`} size="small" variant="outlined" />
                            <Chip label={`${mapping.source} · ${mapping.symbology}`} size="small" variant="outlined" />
                          </Stack>
                          <Button size="small" color="error" onClick={() => retireBarcode(mapping)}>
                            Retire barcode
                          </Button>
                        </Stack>
                      </Paper>
                    </Grid>
                  ))}
                </Grid>
              ) : (
                <Alert severity="info">No active barcode mapping. Add a manufacturer code or generate an internal label.</Alert>
              )}
              {(product.barcode_mappings || []).some((mapping) => !mapping.is_active) && (
                <Stack spacing={1}>
                  <Typography variant="subtitle2" color="text.secondary">
                    Retired barcodes — retained for transaction history, not scannable
                  </Typography>
                  {(product.barcode_mappings || []).filter((mapping) => !mapping.is_active).map((mapping) => (
                    <Stack key={mapping.id} direction="row" spacing={1} alignItems="center" flexWrap="wrap">
                      <Chip label={mapping.printed_value} size="small" variant="outlined" className="font-mono" />
                      <Typography variant="caption" color="text.secondary">
                        {mapping.retired_reason || "No reason recorded"}
                      </Typography>
                    </Stack>
                  ))}
                </Stack>
              )}
            </Stack>
          </Box>
        )}
      </Paper>

      <Dialog
        open={stockDialog.open}
        onClose={() => {
          setStockDialog({ open: false, type: "add" });
          setStockAmount("");
          setStockBarcode("");
        }}
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle sx={{ fontWeight: 700 }}>
          {stockDialog.type === "add" ? "Add Inventory Stock" : "Remove Inventory Stock"}
        </DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <Typography variant="body2" color="text.secondary">
              Current on-hand stock: <strong>{product.stock_quantity}</strong> units
            </Typography>
            <TextField
              autoFocus
              fullWidth
              label="Quantity"
              type="number"
              value={stockAmount}
              onChange={(e) => setStockAmount(e.target.value)}
              inputProps={{ min: 1 }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    {stockDialog.type === "add" ? <Add fontSize="small" /> : <Remove fontSize="small" />}
                  </InputAdornment>
                ),
              }}
            />
            <Stack direction="row" spacing={1} alignItems="center">
              <TextField
                fullWidth
                label="Barcode (optional)"
                placeholder="Scan/enter a manufacturer or internal barcode"
                value={stockBarcode}
                onChange={(event) => setStockBarcode(event.target.value)}
                inputProps={{ className: "font-mono" }}
              />
              <Button variant="outlined" onClick={() => setStockScannerOpen(true)}>
                Scan
              </Button>
            </Stack>
            <TextField
              fullWidth
              label="Reference (Optional)"
              placeholder="e.g. PO-2026-088 or Damage"
              value={stockReference}
              onChange={(e) => setStockReference(e.target.value)}
            />
            <TextField
              fullWidth
              label="Notes (Optional)"
              placeholder="Reason for stock adjustment"
              value={stockNotes}
              onChange={(e) => setStockNotes(e.target.value)}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button
            onClick={() => {
              setStockDialog({ open: false, type: "add" });
              setStockAmount("");
              setStockBarcode("");
              setStockNotes("");
              setStockReference("");
            }}
            color="inherit"
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={handleStockUpdate}
            disabled={stockSubmitting || !stockAmount || Number(stockAmount) <= 0}
          >
            {stockSubmitting ? "Saving..." : "Confirm Adjustment"}
          </Button>
        </DialogActions>
      </Dialog>

      <BarcodeScannerDialog
        open={stockScannerOpen}
        onClose={() => setStockScannerOpen(false)}
        mode="raw"
        title="Scan stock barcode"
        onScan={(code) => setStockBarcode(code)}
      />

      {isMobile && (
        <Fab
          color="primary"
          aria-label="edit"
          onClick={() => navigate(`/products/${id}/edit`)}
          sx={{ position: "fixed", bottom: 16, right: 16, zIndex: 1000 }}
        >
          <Edit />
        </Fab>
      )}
    </Box>
  );
};

export default ProductDetails;
