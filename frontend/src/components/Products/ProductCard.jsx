import React, { useMemo, useState } from "react";
import {
  Box,
  Button,
  Card,
  CardContent,
  CardMedia,
  IconButton,
  Typography,
  Chip,
  Stack,
  Tooltip,
  LinearProgress,
  Alert,
  useTheme,
  alpha,
} from "@mui/material";
import {
  Edit,
  Inventory2,
  Visibility,
  Delete,
  Warning,
  CheckCircle,
  ContentCopy,
  ChevronLeft,
  ChevronRight,
  QrCode2,
} from "@mui/icons-material";
import { useNavigate } from "react-router-dom";
import { formatCurrency } from "../../utils/utilitys";

const ProductCard = ({ product, onDelete }) => {
  const navigate = useNavigate();
  const theme = useTheme();
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [imageErrors, setImageErrors] = useState({});
  const [copiedSku, setCopiedSku] = useState(false);

  const images = useMemo(() => {
    const list = [];
    if (product.images && Array.isArray(product.images)) {
      list.push(...product.images.map((img) => img.image || img));
    }
    if (product.image && !list.includes(product.image)) {
      list.push(product.image);
    }
    return list.filter(Boolean);
  }, [product.images, product.image]);

  const hasMultipleImages = images.length > 1;
  const currentImage = images[currentImageIndex];

  const handleNext = (e) => {
    e.stopPropagation();
    e.preventDefault();
    setCurrentImageIndex((prev) => (prev + 1) % images.length);
  };

  const handlePrev = (e) => {
    e.stopPropagation();
    e.preventDefault();
    setCurrentImageIndex((prev) => (prev - 1 + images.length) % images.length);
  };

  const handleCopySKU = async () => {
    try {
      await navigator.clipboard.writeText(product.sku);
      setCopiedSku(true);
      setTimeout(() => setCopiedSku(false), 1500);
    } catch (err) {
      console.error("Failed to copy SKU:", err);
    }
  };

  const stockStatus = useMemo(() => {
    if (product.stock_quantity === 0) {
      return { label: "Out of Stock", color: "error", severity: "critical", icon: <Warning fontSize="small" /> };
    }
    if (product.is_low_stock) {
      return { label: "Low Stock", color: "warning", severity: "warning", icon: <Warning fontSize="small" /> };
    }
    if (product.max_stock_level > 0 && product.stock_quantity >= product.max_stock_level * 0.8) {
      return { label: "Optimal", color: "success", severity: "info", icon: <CheckCircle fontSize="small" /> };
    }
    return { label: "In Stock", color: "success", severity: "low", icon: null };
  }, [product.stock_quantity, product.is_low_stock, product.max_stock_level]);

  const profitMargin = useMemo(() => {
    const sell = parseFloat(product.selling_price || 0);
    const cost = parseFloat(product.cost_price || 0);
    if (sell <= 0) return "0.0";
    return (((sell - cost) / sell) * 100).toFixed(1);
  }, [product.selling_price, product.cost_price]);

  const stockUtilization = useMemo(() => {
    if (!product.max_stock_level) return 0;
    return Math.min(100, Math.round((product.stock_quantity / product.max_stock_level) * 100));
  }, [product.stock_quantity, product.max_stock_level]);

  const stockValue = (product.selling_price || 0) * (product.stock_quantity || 0);

  return (
    <Card
      elevation={0}
      sx={{
        borderRadius: 3,
        height: "100%",
        display: "flex",
        flexDirection: "column",
        borderColor:
          stockStatus.severity === "critical"
            ? alpha(theme.palette.error.main, 0.5)
            : theme.palette.divider,
        "&:hover": {
          borderColor:
            stockStatus.severity === "critical"
              ? theme.palette.error.main
              : alpha(theme.palette.primary.main, 0.45),
        },
      }}
    >
      {/* Image Header */}
      <Box sx={{ position: "relative", height: 156, overflow: "hidden", bgcolor: alpha(theme.palette.text.primary, 0.03) }}>
        {images.length > 0 && !imageErrors[currentImageIndex] ? (
          <CardMedia
            component="img"
            height="156"
            image={currentImage}
            alt={product.name}
            sx={{ objectFit: "cover" }}
            onError={() => setImageErrors((prev) => ({ ...prev, [currentImageIndex]: true }))}
          />
        ) : (
          <Box
            height="156px"
            display="flex"
            alignItems="center"
            justifyContent="center"
            flexDirection="column"
            gap={0.5}
          >
            <Inventory2 sx={{ fontSize: 44, color: "text.disabled" }} />
            <Typography variant="caption" color="text.secondary" className="font-mono">
              {product.sku}
            </Typography>
          </Box>
        )}

        {hasMultipleImages && !imageErrors[currentImageIndex] && (
          <Box
            sx={{
              position: "absolute",
              inset: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              px: 0.5,
            }}
          >
            <IconButton onClick={handlePrev} size="small" sx={{ bgcolor: "rgba(15,23,42,0.55)", color: "#fff" }}>
              <ChevronLeft fontSize="small" />
            </IconButton>
            <IconButton onClick={handleNext} size="small" sx={{ bgcolor: "rgba(15,23,42,0.55)", color: "#fff" }}>
              <ChevronRight fontSize="small" />
            </IconButton>
          </Box>
        )}

        <Box sx={{ position: "absolute", top: 10, left: 10 }}>
          <Chip
            label={`${profitMargin}% margin`}
            size="small"
            sx={{
              fontSize: "0.7rem",
              fontWeight: 700,
              height: 22,
              bgcolor: "background.paper",
              color: "text.primary",
              border: `1px solid ${theme.palette.divider}`,
            }}
          />
        </Box>

        {stockStatus.severity !== "low" && (
          <Box sx={{ position: "absolute", top: 10, right: 10 }}>
            <Chip
              label={stockStatus.label}
              size="small"
              color={stockStatus.color}
              sx={{ fontSize: "0.7rem", fontWeight: 700, height: 22 }}
            />
          </Box>
        )}
      </Box>

      <CardContent sx={{ p: 2, flex: 1, display: "flex", flexDirection: "column" }}>
        <Stack spacing={1.25} sx={{ flex: 1 }}>
          <Typography
            variant="subtitle1"
            fontWeight={700}
            noWrap
            title={product.name}
          >
            {product.name}
          </Typography>

          <Stack direction="row" spacing={0.75} alignItems="center" flexWrap="wrap" useFlexGap>
            <Typography
              variant="caption"
              className="font-mono"
              sx={{
                px: 0.9,
                py: 0.25,
                borderRadius: 1,
                bgcolor: alpha(theme.palette.primary.main, 0.08),
                color: "primary.main",
                fontWeight: 600,
                fontSize: "0.7rem",
              }}
            >
              {product.sku}
            </Typography>
            {product.category_name && (
              <Typography variant="caption" color="text.secondary" noWrap>
                {product.category_name}
              </Typography>
            )}
          </Stack>

          {product.barcode && (
            <Stack direction="row" spacing={0.5} alignItems="center" sx={{ color: "text.secondary" }}>
              <QrCode2 sx={{ fontSize: 15 }} />
              <Typography variant="caption" className="font-mono" sx={{ fontSize: "0.72rem" }}>
                {product.barcode}
              </Typography>
            </Stack>
          )}

          {/* Pricing Section */}
          <Box>
            <Typography
              variant="h6"
              color="primary.main"
              fontWeight={700}
              className="tabular-nums"
              sx={{ fontSize: "1.05rem", lineHeight: 1.25 }}
            >
              {formatCurrency(product.selling_price)}
            </Typography>
            <Typography variant="caption" color="text.secondary" className="tabular-nums">
              Cost: {formatCurrency(product.cost_price)} · Profit:{" "}
              {formatCurrency((product.selling_price || 0) - (product.cost_price || 0))}
            </Typography>
          </Box>

          {/* Stock Bar */}
          <Box>
            <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 0.5 }}>
              <Typography variant="caption" color="text.secondary" fontWeight={600}>
                Stock
              </Typography>
              <Typography
                variant="caption"
                fontWeight={700}
                className="tabular-nums"
                color={`${stockStatus.color}.main`}
              >
                {product.stock_quantity} / {product.max_stock_level || "—"}
              </Typography>
            </Stack>
            <LinearProgress
              variant="determinate"
              value={stockUtilization}
              color={stockStatus.severity === "critical" ? "error" : stockStatus.severity === "warning" ? "warning" : "success"}
              sx={{ height: 6, borderRadius: 3 }}
            />
          </Box>

          <Box
            sx={{
              bgcolor: alpha(theme.palette.text.primary, 0.03),
              border: `1px solid ${theme.palette.divider}`,
              px: 1.25,
              py: 0.75,
              borderRadius: 1.5,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <Typography variant="caption" color="text.secondary">
              Retail Value
            </Typography>
            <Typography variant="caption" fontWeight={700} className="tabular-nums">
              {formatCurrency(stockValue)}
            </Typography>
          </Box>

          {stockStatus.severity === "critical" && (
            <Alert severity="error" sx={{ py: 0.25, px: 1, fontSize: "0.74rem" }}>
              Out of stock — restock needed
            </Alert>
          )}
        </Stack>

        <Stack direction="row" spacing={0.75} sx={{ pt: 1.5, mt: "auto" }}>
          <Button
            variant="outlined"
            startIcon={<Visibility fontSize="small" />}
            onClick={() => navigate(`/products/${product.id}`)}
            size="small"
            sx={{ flex: 1 }}
          >
            View
          </Button>
          <Button
            variant="contained"
            startIcon={<Edit fontSize="small" />}
            onClick={() => navigate(`/products/${product.id}/edit`)}
            size="small"
            sx={{ flex: 1 }}
          >
            Edit
          </Button>
          <Tooltip title={copiedSku ? "Copied SKU!" : "Copy SKU"}>
            <IconButton
              onClick={handleCopySKU}
              size="small"
              sx={{ border: `1px solid ${theme.palette.divider}`, borderRadius: 2 }}
            >
              <ContentCopy fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Delete Product">
            <IconButton
              onClick={(e) => onDelete(e, product)}
              size="small"
              color="error"
              sx={{ border: `1px solid ${alpha(theme.palette.error.main, 0.35)}`, borderRadius: 2 }}
            >
              <Delete fontSize="small" />
            </IconButton>
          </Tooltip>
        </Stack>
      </CardContent>
    </Card>
  );
};

export default ProductCard;
