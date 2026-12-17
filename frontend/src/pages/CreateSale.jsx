import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  Backdrop,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Divider,
  Grid,
  IconButton,
  InputAdornment,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Tooltip,
  Typography,
  alpha,
  useTheme,
} from "@mui/material";
import {
  Add,
  ArrowBack,
  CheckCircle,
  DeleteSweep,
  Inventory2,
  LocalOffer,
  Payment,
  PersonAdd,
  PointOfSale,
  QrCodeScanner,
  ReceiptLong,
  Search,
  ShoppingCartCheckout,
} from "@mui/icons-material";
import { useNavigate, useParams } from "react-router-dom";
import {
  useCategories,
  useCustomers,
  useProducts,
  useSale,
  useVendors,
} from "../hooks/useSWR";
import { products as productsApi, sales as salesApi } from "../services/api";
import SaleItemRow from "../components/Sale/SaleItemRow ";
import CustomerDialog from "../components/Customers/CustomerDailog";
import BarcodeScannerDialog from "../components/Barcode/BarcodeScannerDialog";
import ThermalReceiptDialog from "../components/Sale/ThermalReceiptDialog";
import CustomSnackbar from "../components/CustomSnackbar";
import { formatCurrency } from "../utils/utilitys";
import { playScanBeep } from "../utils/barcode";

const PAYMENT_OPTIONS = [
  { value: "cash", label: "Cash (MMK)" },
  { value: "mobile_pay", label: "KBZPay / WavePay" },
  { value: "card", label: "Card (MPU / Visa)" },
  { value: "bank_transfer", label: "Bank Transfer" },
  { value: "credit", label: "Store Credit (Pay Later)" },
];

const QUICK_TENDER_STEPS = [5000, 10000, 20000, 50000];

const CreateSale = () => {
  const theme = useTheme();
  const navigate = useNavigate();
  const { id: saleId } = useParams();
  const isEditMode = Boolean(saleId);

  const { data: productsData, mutate: mutateProducts } = useProducts({
    page_size: 500,
  });
  const { data: categoriesData } = useCategories();
  const { data: customersData, mutate: mutateCustomers } = useCustomers({
    page_size: 500,
  });
  const { data: vendorData } = useVendors();
  const { data: saleById } = useSale(saleId);

  const barcodeInputRef = useRef(null);

  const [loading, setLoading] = useState(false);
  const [snackbar, setSnackbar] = useState({
    open: false,
    severity: "success",
    message: "",
  });
  const [barcodeQuery, setBarcodeQuery] = useState("");
  const [catalogSearch, setCatalogSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [scannerOpen, setScannerOpen] = useState(false);
  const [customerDialogOpen, setCustomerDialogOpen] = useState(false);
  const [completedSale, setCompletedSale] = useState(null);
  const [receiptOpen, setReceiptOpen] = useState(false);

  const [saleData, setSaleData] = useState({
    customer: "walkin",
    payment_method: "cash",
    extra_discount: "",
    amount_tendered: "",
    due_date: "",
    notes: "",
    items: [],
  });

  useEffect(() => {
    if (saleId && saleById) {
      setSaleData({
        customer:
          saleById.customer === 0 || !saleById.customer
            ? "walkin"
            : saleById.customer_details?.id || saleById.customer,
        payment_method: saleById.payment_method || "cash",
        extra_discount: "",
        amount_tendered:
          saleById.amount_tendered !== undefined
            ? String(saleById.amount_tendered)
            : "",
        due_date: saleById.due_date ? String(saleById.due_date).slice(0, 10) : "",
        notes: saleById.notes || "",
        items: (saleById.items || []).map((item) => ({
          product: item.product,
          barcode_mapping: item.barcode_mapping || null,
          stock_unit_factor: item.stock_unit_factor || 1,
          barcode_value: item.barcode_value || "",
          product_name: item.product_name || "",
          product_sku: item.product_sku || "",
          quantity: item.quantity || 1,
          unit_price: String(item.unit_price ?? 0),
          discount_percent: Number(item.discount_percent ?? 0),
          tax_rate: Number(item.tax_rate ?? 0),
          line_total: item.line_total ?? 0,
        })),
      });
    }
  }, [saleId, saleById]);

  const productList = productsData?.results || [];
  const categoryList = Array.isArray(categoriesData)
    ? categoriesData
    : categoriesData?.results || [];
  const customerList = customersData?.results || [];

  const showMessage = (message, severity = "success") => {
    setSnackbar({ open: true, message, severity });
  };

  const filteredCatalog = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    return productList.filter((p) => {
      if (p.is_active === false) return false;
      const matchesCat =
        selectedCategory === "all" ||
        Number(p.category) === Number(selectedCategory);
      const matchesQuery =
        !q ||
        (p.name || "").toLowerCase().includes(q) ||
        (p.sku || "").toLowerCase().includes(q) ||
        String(p.barcode || "").toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [productList, catalogSearch, selectedCategory]);

  const addProductToCart = (product) => {
    if (!product) return;
    const resolved = product.resolved_barcode || null;
    const mapping = resolved;
    const packQuantity = Math.max(1, Number(mapping?.pack_quantity) || 1);
    const availablePacks = Math.floor((Number(product.stock_quantity) || 0) / packQuantity);
    const mappingId = mapping?.id || null;
    if (availablePacks <= 0) {
      playScanBeep(false);
      showMessage(`Not enough stock for this ${packQuantity}-unit pack of "${product.name}".`, "warning");
      return;
    }

    setSaleData((prev) => {
      const existingIndex = prev.items.findIndex(
        (it) => String(it.product) === String(product.id) && String(it.barcode_mapping || "") === String(mappingId || "")
      );

      if (existingIndex >= 0) {
        const currentQty = parseInt(prev.items[existingIndex].quantity, 10) || 1;
        if (currentQty >= availablePacks) {
          playScanBeep(false);
          showMessage(
            `Only ${availablePacks} pack(s) of "${product.name}" available.`,
            "warning"
          );
          return prev;
        }
        const nextItems = [...prev.items];
        nextItems[existingIndex] = {
          ...nextItems[existingIndex],
          quantity: currentQty + 1,
        };
        playScanBeep(true);
        return { ...prev, items: nextItems };
      }

      playScanBeep(true);
      return {
        ...prev,
        items: [
          ...prev.items,
          {
            product: product.id,
            barcode_mapping: mappingId,
            stock_unit_factor: packQuantity,
            barcode_value: mapping?.value || mapping?.printed_value || "",
            product_name: `${product.name}${packQuantity > 1 ? ` (${packQuantity}-pack)` : ""}`,
            product_sku: product.sku || "",
            quantity: 1,
            unit_price: String(mapping?.selling_price ?? product.selling_price ?? 0),
            discount_percent: 0,
            tax_rate: Number(product.tax_rate ?? 5),
            line_total: Number(mapping?.selling_price ?? product.selling_price ?? 0),
          },
        ],
      };
    });
  };

  const handleBarcodeSubmit = async (e) => {
    e.preventDefault();
    const code = barcodeQuery.trim();
    if (!code) return;

    const localMatch = productList.find((p) =>
      (p.barcode_mappings || []).some(
        (entry) => entry.is_active && String(entry.printed_value).trim() === code
      ) || String(p.barcode || "").trim() === code ||
      String(p.sku || "").trim().toLowerCase() === code.toLowerCase()
    );

    if (localMatch) {
      const matchedMapping = (localMatch.barcode_mappings || []).find(
        (entry) => entry.is_active && String(entry.printed_value).trim() === code
      );
      addProductToCart(matchedMapping ? {
        ...localMatch,
        resolved_barcode: {
          id: matchedMapping.id,
          value: matchedMapping.printed_value,
          pack_quantity: matchedMapping.pack_quantity,
          selling_price: matchedMapping.selling_price ?? localMatch.selling_price,
        },
      } : localMatch);
      setBarcodeQuery("");
      return;
    }

    try {
      const res = await productsApi.searchByBarcode(code);
      addProductToCart(res.data);
      setBarcodeQuery("");
    } catch {
      playScanBeep(false);
      showMessage(`No product found for barcode or SKU "${code}".`, "error");
    }
  };

  const updateItem = (index, field, value) => {
    const newItems = [...saleData.items];
    newItems[index] = { ...newItems[index], [field]: value };

    if (field === "product") {
      const selectedProduct = productList.find(
        (p) => String(p.id) === String(value)
      );
      if (selectedProduct) {
        newItems[index].barcode_mapping = null;
        newItems[index].stock_unit_factor = 1;
        newItems[index].barcode_value = "";
        newItems[index].product_name = selectedProduct.name;
        newItems[index].product_sku = selectedProduct.sku || "";
        newItems[index].unit_price = String(selectedProduct.selling_price ?? 0);
        newItems[index].tax_rate = Number(selectedProduct.tax_rate ?? 5);
      }
    }

    setSaleData({ ...saleData, items: newItems });
  };

  const handleAddManualItem = () => {
    setSaleData((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        {
          product: "",
          product_name: "",
          product_sku: "",
          quantity: 1,
          unit_price: "",
          discount_percent: 0,
          tax_rate: 5,
          line_total: 0,
        },
      ],
    }));
  };

  const handleRemoveItem = (index) => {
    setSaleData((prev) => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index),
    }));
  };

  const resetSaleForm = () => {
    setSaleData({
      customer: "walkin",
      payment_method: "cash",
      extra_discount: "",
      amount_tendered: "",
      due_date: "",
      notes: "",
      items: [],
    });
    setBarcodeQuery("");
    setTimeout(() => barcodeInputRef.current?.focus(), 100);
  };

  const totals = useMemo(() => {
    const itemAcc = saleData.items.reduce(
      (acc, item) => {
        const quantity = parseInt(item.quantity, 10) || 0;
        const unitPrice = parseFloat(item.unit_price) || 0;
        const discount = parseFloat(item.discount_percent) || 0;
        const tax = parseFloat(item.tax_rate) || 0;

        const subtotal = quantity * unitPrice;
        const discountAmount = subtotal * (discount / 100);
        const afterDiscount = subtotal - discountAmount;
        const taxAmount = afterDiscount * (tax / 100);

        return {
          subtotal: acc.subtotal + subtotal,
          lineDiscount: acc.lineDiscount + discountAmount,
          tax: acc.tax + taxAmount,
          gross: acc.gross + afterDiscount + taxAmount,
        };
      },
      { subtotal: 0, lineDiscount: 0, tax: 0, gross: 0 }
    );

    const extraDiscount = Math.max(0, Number(saleData.extra_discount) || 0);
    const total = Math.max(0, Math.round(itemAcc.gross - extraDiscount));
    const totalDiscount = Math.round(itemAcc.lineDiscount + extraDiscount);
    const isCredit = saleData.payment_method === "credit";
    const rawTendered =
      saleData.amount_tendered === ""
        ? isCredit
          ? 0
          : total
        : Math.max(0, Number(saleData.amount_tendered) || 0);
    const paidAmount = isCredit ? 0 : Math.min(total, rawTendered);
    const changeDue = isCredit ? 0 : Math.max(0, rawTendered - total);
    const balanceDue = Math.max(0, total - paidAmount);

    return {
      subtotal: Math.round(itemAcc.subtotal),
      discount: totalDiscount,
      tax: Math.round(itemAcc.tax),
      total,
      rawTendered,
      paidAmount,
      changeDue,
      balanceDue,
    };
  }, [saleData]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validItems = saleData.items.filter(
      (it) => it.product && (parseInt(it.quantity, 10) || 0) > 0
    );
    if (validItems.length === 0) {
      showMessage(
        "Scan a barcode or tap at least one product before checkout.",
        "warning"
      );
      return;
    }

    setLoading(true);
    try {
      const payload = {
        customer: saleData.customer === "walkin" ? 0 : Number(saleData.customer),
        payment_method: saleData.payment_method,
        extra_discount: Math.max(0, Number(saleData.extra_discount) || 0),
        amount_tendered: totals.rawTendered,
        paid_amount: totals.paidAmount,
        due_date: saleData.due_date || null,
        notes: saleData.notes,
        items: validItems.map((item) => {
          const qty = parseInt(item.quantity, 10) || 1;
          const unitPrice = parseFloat(item.unit_price) || 0;
          const discPct = parseFloat(item.discount_percent) || 0;
          const taxPct = parseFloat(item.tax_rate) || 0;
          const afterDisc = qty * unitPrice * (1 - discPct / 100);
          const lineTotal = Math.round(afterDisc * (1 + taxPct / 100));
          return {
            product: item.product,
            barcode_mapping: item.barcode_mapping || null,
            product_name: item.product_name,
            product_sku: item.product_sku,
            quantity: qty,
            unit_price: unitPrice,
            discount_percent: discPct,
            tax_rate: taxPct,
            line_total: lineTotal,
          };
        }),
      };

      if (isEditMode) {
        await salesApi.update(saleId, payload);
        showMessage("Sale updated successfully.");
        navigate(`/sales/${saleId}`);
      } else {
        const res = await salesApi.create(payload);
        mutateProducts();
        setCompletedSale(res.data);
        setReceiptOpen(true);
        showMessage(`Sale ${res.data.sale_number} completed!`);
        resetSaleForm();
      }
    } catch (err) {
      const apiErr = err.response?.data;
      const msg =
        apiErr?.error ||
        apiErr?.items?.items ||
        (typeof apiErr === "string" ? apiErr : "Unable to complete sale.");
      showMessage(msg, "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box>
      <Backdrop open={loading} sx={{ zIndex: theme.zIndex.drawer + 2 }}>
        <Stack spacing={2} alignItems="center">
          <CircularProgress color="primary" />
          <Typography color="#fff" fontWeight={600}>
            {isEditMode ? "Updating sale..." : "Completing transaction..."}
          </Typography>
        </Stack>
      </Backdrop>

      <CustomSnackbar
        open={snackbar.open}
        severity={snackbar.severity}
        message={snackbar.message}
        onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
      />

      {/* Top Register Bar */}
      <Stack
        direction={{ xs: "column", sm: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "flex-start", sm: "center" }}
        spacing={2}
        sx={{ mb: 3 }}
      >
        <Box>
          <Button
            startIcon={<ArrowBack />}
            onClick={() => navigate("/sales")}
            size="small"
            sx={{ mb: 0.75, px: 0 }}
          >
            Back to Sales
          </Button>
          <Stack direction="row" spacing={1.25} alignItems="center">
            <PointOfSale color="primary" />
            <Typography variant="h4" fontWeight={800}>
              {isEditMode
                ? `Edit ${saleById?.sale_number || "Sale"}`
                : "POS Checkout Register"}
            </Typography>
          </Stack>
          <Typography variant="body2" color="text.secondary">
            Scan barcodes, tap products to add to cart, and print 80mm MMK receipts
          </Typography>
        </Box>

        <Stack direction="row" spacing={1.25}>
          <Button
            variant="outlined"
            startIcon={<QrCodeScanner />}
            onClick={() => setScannerOpen(true)}
          >
            Camera / USB Scan
          </Button>
          {completedSale && (
            <Button
              variant="outlined"
              color="secondary"
              startIcon={<ReceiptLong />}
              onClick={() => setReceiptOpen(true)}
            >
              Last Receipt ({completedSale.sale_number})
            </Button>
          )}
        </Stack>
      </Stack>

      <Box component="form" onSubmit={handleSubmit}>
        <Grid container spacing={3} alignItems="flex-start">
          {/* Left Workspace: Barcode Entry + Quick-Tap Catalog + Cart */}
          <Grid size={{ xs: 12, lg: 8 }}>
            {/* Barcode Quick-Scan Bar */}
            <Card sx={{ mb: 2.5 }}>
              <CardContent sx={{ p: 2.25 }}>
                <Stack
                  direction={{ xs: "column", sm: "row" }}
                  spacing={1.5}
                  alignItems={{ xs: "stretch", sm: "center" }}
                >
                  <TextField
                    inputRef={barcodeInputRef}
                    fullWidth
                    size="small"
                    autoFocus={!isEditMode}
                    label="Scan Barcode or Enter SKU"
                    placeholder="Scan EAN-13 barcode (e.g. 8851000001014) or SKU and press Enter..."
                    value={barcodeQuery}
                    onChange={(e) => setBarcodeQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        handleBarcodeSubmit(e);
                      }
                    }}
                    InputProps={{
                      className: "font-mono",
                      startAdornment: (
                        <InputAdornment position="start">
                          <QrCodeScanner color="primary" fontSize="small" />
                        </InputAdornment>
                      ),
                    }}
                  />
                  <Button
                    type="button"
                    variant="contained"
                    onClick={handleBarcodeSubmit}
                    disabled={!barcodeQuery.trim()}
                    sx={{ minWidth: 120, height: 40 }}
                  >
                    Add by Code
                  </Button>
                </Stack>
              </CardContent>
            </Card>

            {/* Quick-Tap Catalog */}
            <Card sx={{ mb: 2.5 }}>
              <CardContent sx={{ p: 2.5 }}>
                <Stack
                  direction={{ xs: "column", sm: "row" }}
                  justifyContent="space-between"
                  alignItems={{ xs: "stretch", sm: "center" }}
                  spacing={1.5}
                  sx={{ mb: 2 }}
                >
                  <Stack direction="row" spacing={1} alignItems="center">
                    <Inventory2 fontSize="small" color="primary" />
                    <Typography variant="subtitle1" fontWeight={700}>
                      Quick-Tap Catalog
                    </Typography>
                    <Chip
                      label={`${filteredCatalog.length} items`}
                      size="small"
                      variant="outlined"
                    />
                  </Stack>

                  <TextField
                    size="small"
                    placeholder="Filter products..."
                    value={catalogSearch}
                    onChange={(e) => setCatalogSearch(e.target.value)}
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <Search fontSize="small" color="action" />
                        </InputAdornment>
                      ),
                    }}
                    sx={{ minWidth: { xs: "100%", sm: 240 } }}
                  />
                </Stack>

                {/* Category Chips */}
                <Stack
                  direction="row"
                  spacing={1}
                  sx={{ mb: 2, overflowX: "auto", pb: 0.5 }}
                >
                  <Chip
                    label="All Categories"
                    size="small"
                    clickable
                    color={selectedCategory === "all" ? "primary" : "default"}
                    variant={selectedCategory === "all" ? "filled" : "outlined"}
                    onClick={() => setSelectedCategory("all")}
                  />
                  {categoryList.map((cat) => (
                    <Chip
                      key={cat.id}
                      label={cat.name}
                      size="small"
                      clickable
                      color={
                        Number(selectedCategory) === Number(cat.id)
                          ? "primary"
                          : "default"
                      }
                      variant={
                        Number(selectedCategory) === Number(cat.id)
                          ? "filled"
                          : "outlined"
                      }
                      onClick={() => setSelectedCategory(cat.id)}
                    />
                  ))}
                </Stack>

                {filteredCatalog.length === 0 ? (
                  <Alert severity="info">
                    No matching active products found.
                  </Alert>
                ) : (
                  <Grid
                    container
                    spacing={1.5}
                    sx={{ maxHeight: 310, overflowY: "auto", pr: 0.5 }}
                  >
                    {filteredCatalog.map((prod) => {
                      const outOfStock = (prod.stock_quantity || 0) <= 0;
                      const lowStock =
                        !outOfStock &&
                        prod.stock_quantity <= prod.min_stock_level;
                      return (
                        <Grid key={prod.id} size={{ xs: 12, sm: 6, md: 4 }}>
                          <Paper
                            elevation={0}
                            onClick={() => !outOfStock && addProductToCart(prod)}
                            sx={{
                              p: 1.5,
                              height: "100%",
                              borderRadius: 2,
                              border: `1px solid ${theme.palette.divider}`,
                              cursor: outOfStock ? "not-allowed" : "pointer",
                              opacity: outOfStock ? 0.55 : 1,
                              display: "flex",
                              flexDirection: "column",
                              justifyContent: "space-between",
                              transition: "all 0.15s ease",
                              "&:hover": outOfStock
                                ? {}
                                : {
                                    borderColor: theme.palette.primary.main,
                                    bgcolor: alpha(
                                      theme.palette.primary.main,
                                      0.04
                                    ),
                                  },
                            }}
                          >
                            <Box>
                              <Stack
                                direction="row"
                                justifyContent="space-between"
                                alignItems="center"
                                spacing={0.5}
                                sx={{ mb: 0.5 }}
                              >
                                <Typography
                                  variant="caption"
                                  className="font-mono"
                                  color="text.secondary"
                                  noWrap
                                >
                                  {prod.sku}
                                </Typography>
                                <Chip
                                  label={
                                    outOfStock
                                      ? "Out"
                                      : `${prod.stock_quantity} left`
                                  }
                                  size="small"
                                  color={
                                    outOfStock
                                      ? "error"
                                      : lowStock
                                      ? "warning"
                                      : "success"
                                  }
                                  variant="outlined"
                                  sx={{ height: 20, fontSize: "0.68rem" }}
                                />
                              </Stack>
                              <Typography
                                variant="body2"
                                fontWeight={700}
                                sx={{
                                  display: "-webkit-box",
                                  WebkitLineClamp: 2,
                                  WebkitBoxOrient: "vertical",
                                  overflow: "hidden",
                                  minHeight: 36,
                                }}
                              >
                                {prod.name}
                              </Typography>
                            </Box>
                            <Stack
                              direction="row"
                              justifyContent="space-between"
                              alignItems="center"
                              sx={{ mt: 1 }}
                            >
                              <Typography
                                variant="subtitle2"
                                fontWeight={800}
                                color="primary.main"
                                sx={{ fontVariantNumeric: "tabular-nums" }}
                              >
                                {formatCurrency(prod.selling_price)}
                              </Typography>
                              <Typography
                                variant="caption"
                                color="primary.main"
                                fontWeight={700}
                              >
                                {outOfStock ? "Unavailable" : "+ Tap"}
                              </Typography>
                            </Stack>
                          </Paper>
                        </Grid>
                      );
                    })}
                  </Grid>
                )}
              </CardContent>
            </Card>

            {/* Cart Line Items */}
            <Card>
              <CardContent sx={{ p: 2.5 }}>
                <Stack
                  direction="row"
                  justifyContent="space-between"
                  alignItems="center"
                  sx={{ mb: 2 }}
                >
                  <Stack direction="row" spacing={1} alignItems="center">
                    <ShoppingCartCheckout color="primary" fontSize="small" />
                    <Typography variant="subtitle1" fontWeight={700}>
                      Order Cart ({saleData.items.length}{" "}
                      {saleData.items.length === 1 ? "line" : "lines"})
                    </Typography>
                  </Stack>

                  <Stack direction="row" spacing={1}>
                    {saleData.items.length > 0 && (
                      <Button
                        size="small"
                        color="error"
                        startIcon={<DeleteSweep />}
                        onClick={() =>
                          setSaleData((prev) => ({ ...prev, items: [] }))
                        }
                      >
                        Clear Cart
                      </Button>
                    )}
                    <Button
                      size="small"
                      variant="outlined"
                      startIcon={<Add />}
                      onClick={handleAddManualItem}
                    >
                      Manual Line
                    </Button>
                  </Stack>
                </Stack>

                {saleData.items.length === 0 ? (
                  <Paper
                    elevation={0}
                    sx={{
                      py: 5,
                      px: 2,
                      textAlign: "center",
                      borderRadius: 2,
                      border: `1px dashed ${theme.palette.divider}`,
                      bgcolor: alpha(theme.palette.primary.main, 0.02),
                    }}
                  >
                    <QrCodeScanner
                      sx={{ fontSize: 36, color: "text.secondary", mb: 1 }}
                    />
                    <Typography variant="subtitle2" fontWeight={700}>
                      Cart is empty
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Scan a barcode above or tap any product card to ring up items.
                    </Typography>
                  </Paper>
                ) : (
                  saleData.items.map((item, index) => (
                    <SaleItemRow
                      key={`${item.product || "manual"}-${index}`}
                      item={item}
                      index={index}
                      products={productsData}
                      onUpdate={updateItem}
                      onRemove={handleRemoveItem}
                      disableRemove={false}
                    />
                  ))
                )}
              </CardContent>
            </Card>
          </Grid>

          {/* Right Panel: Customer, Payment, Tender & Summary */}
          <Grid size={{ xs: 12, lg: 4 }}>
            <Card sx={{ position: { lg: "sticky" }, top: { lg: 84 } }}>
              <CardContent sx={{ p: 2.75 }}>
                <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}>
                  <Payment color="primary" fontSize="small" />
                  <Typography variant="h6" fontWeight={800}>
                    Checkout & Tender
                  </Typography>
                </Stack>

                <Stack spacing={2}>
                  {/* Customer Picker */}
                  <Box display="flex" gap={1}>
                    <TextField
                      select
                      size="small"
                      label="Customer"
                      fullWidth
                      value={saleData.customer}
                      onChange={(e) =>
                        setSaleData({ ...saleData, customer: e.target.value })
                      }
                    >
                      <MenuItem value="walkin">
                        <Box>
                          <Typography variant="body2" fontWeight={700}>
                            Walk-in Customer
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            Retail Counter Sale
                          </Typography>
                        </Box>
                      </MenuItem>
                      {customerList.map((c) => (
                        <MenuItem key={c.id} value={c.id}>
                          <Box>
                            <Typography variant="body2" fontWeight={600}>
                              {c.name}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              {c.phone || c.email || c.customer_type}
                            </Typography>
                          </Box>
                        </MenuItem>
                      ))}
                    </TextField>
                    <Tooltip title="Add New Customer">
                      <Button
                        variant="outlined"
                        onClick={() => setCustomerDialogOpen(true)}
                        sx={{ minWidth: 44, px: 1 }}
                      >
                        <PersonAdd fontSize="small" />
                      </Button>
                    </Tooltip>
                  </Box>

                  {/* Payment Method */}
                  <TextField
                    select
                    size="small"
                    label="Payment Method"
                    fullWidth
                    value={saleData.payment_method}
                    onChange={(e) =>
                      setSaleData({
                        ...saleData,
                        payment_method: e.target.value,
                      })
                    }
                  >
                    {PAYMENT_OPTIONS.map((opt) => (
                      <MenuItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </MenuItem>
                    ))}
                  </TextField>

                  {saleData.payment_method === "credit" && (
                    <TextField
                      size="small"
                      type="date"
                      label="Credit Due Date"
                      fullWidth
                      InputLabelProps={{ shrink: true }}
                      value={saleData.due_date}
                      onChange={(e) =>
                        setSaleData({ ...saleData, due_date: e.target.value })
                      }
                    />
                  )}

                  {/* Invoice Discount */}
                  <TextField
                    size="small"
                    type="number"
                    label="Invoice Discount"
                    placeholder="0"
                    fullWidth
                    value={saleData.extra_discount}
                    onChange={(e) =>
                      setSaleData({
                        ...saleData,
                        extra_discount: e.target.value,
                      })
                    }
                    inputProps={{ min: 0, step: 500 }}
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <LocalOffer fontSize="small" color="warning" />
                        </InputAdornment>
                      ),
                      endAdornment: (
                        <InputAdornment position="end">
                          <Typography variant="caption" fontWeight={600}>
                            MMK
                          </Typography>
                        </InputAdornment>
                      ),
                    }}
                  />

                  {/* Cash / Tendered Calculator */}
                  {saleData.payment_method !== "credit" && (
                    <Box>
                      <TextField
                        size="small"
                        type="number"
                        label="Amount Tendered (Leave blank for exact)"
                        placeholder={String(totals.total)}
                        fullWidth
                        value={saleData.amount_tendered}
                        onChange={(e) =>
                          setSaleData({
                            ...saleData,
                            amount_tendered: e.target.value,
                          })
                        }
                        inputProps={{ min: 0, step: 500 }}
                        InputProps={{
                          endAdornment: (
                            <InputAdornment position="end">
                              <Typography variant="caption" fontWeight={600}>
                                MMK
                              </Typography>
                            </InputAdornment>
                          ),
                        }}
                      />
                      <Stack
                        direction="row"
                        spacing={0.75}
                        flexWrap="wrap"
                        useFlexGap
                        sx={{ mt: 1 }}
                      >
                        <Chip
                          label="Exact"
                          size="small"
                          clickable
                          variant="outlined"
                          color="primary"
                          onClick={() =>
                            setSaleData((prev) => ({
                              ...prev,
                              amount_tendered: String(totals.total),
                            }))
                          }
                        />
                        {QUICK_TENDER_STEPS.map((amt) => (
                          <Chip
                            key={amt}
                            label={`+${(amt / 1000).toFixed(0)}K`}
                            size="small"
                            clickable
                            variant="outlined"
                            onClick={() =>
                              setSaleData((prev) => {
                                const base =
                                  prev.amount_tendered === ""
                                    ? 0
                                    : Number(prev.amount_tendered) || 0;
                                return {
                                  ...prev,
                                  amount_tendered: String(base + amt),
                                };
                              })
                            }
                          />
                        ))}
                      </Stack>
                    </Box>
                  )}

                  <TextField
                    size="small"
                    label="Notes (Optional)"
                    multiline
                    rows={2}
                    fullWidth
                    value={saleData.notes}
                    onChange={(e) =>
                      setSaleData({ ...saleData, notes: e.target.value })
                    }
                    placeholder="Delivery or cashier notes..."
                  />

                  <Divider />

                  {/* Totals Breakdown */}
                  <Stack spacing={1}>
                    <Stack direction="row" justifyContent="space-between">
                      <Typography variant="body2" color="text.secondary">
                        Subtotal
                      </Typography>
                      <Typography
                        variant="body2"
                        fontWeight={600}
                        sx={{ fontVariantNumeric: "tabular-nums" }}
                      >
                        {formatCurrency(totals.subtotal)}
                      </Typography>
                    </Stack>

                    {totals.discount > 0 && (
                      <Stack direction="row" justifyContent="space-between">
                        <Typography variant="body2" color="text.secondary">
                          Discount
                        </Typography>
                        <Typography
                          variant="body2"
                          fontWeight={600}
                          color="success.main"
                          sx={{ fontVariantNumeric: "tabular-nums" }}
                        >
                          -{formatCurrency(totals.discount)}
                        </Typography>
                      </Stack>
                    )}

                    <Stack direction="row" justifyContent="space-between">
                      <Typography variant="body2" color="text.secondary">
                        Commercial Tax
                      </Typography>
                      <Typography
                        variant="body2"
                        fontWeight={600}
                        sx={{ fontVariantNumeric: "tabular-nums" }}
                      >
                        {formatCurrency(totals.tax)}
                      </Typography>
                    </Stack>

                    <Paper
                      elevation={0}
                      sx={{
                        p: 2,
                        mt: 0.5,
                        borderRadius: 2,
                        bgcolor: alpha(theme.palette.primary.main, 0.08),
                        border: `1px solid ${alpha(
                          theme.palette.primary.main,
                          0.22
                        )}`,
                      }}
                    >
                      <Stack
                        direction="row"
                        justifyContent="space-between"
                        alignItems="baseline"
                      >
                        <Typography variant="subtitle2" fontWeight={700}>
                          Grand Total
                        </Typography>
                        <Typography
                          variant="h5"
                          fontWeight={800}
                          color="primary.main"
                          sx={{ fontVariantNumeric: "tabular-nums" }}
                        >
                          {formatCurrency(totals.total)}
                        </Typography>
                      </Stack>

                      {saleData.payment_method !== "credit" &&
                        totals.changeDue > 0 && (
                          <Stack
                            direction="row"
                            justifyContent="space-between"
                            sx={{ mt: 1 }}
                          >
                            <Typography
                              variant="body2"
                              fontWeight={700}
                              color="success.main"
                            >
                              Change Due
                            </Typography>
                            <Typography
                              variant="body2"
                              fontWeight={800}
                              color="success.main"
                              sx={{ fontVariantNumeric: "tabular-nums" }}
                            >
                              {formatCurrency(totals.changeDue)}
                            </Typography>
                          </Stack>
                        )}

                      {totals.balanceDue > 0 && (
                        <Stack
                          direction="row"
                          justifyContent="space-between"
                          sx={{ mt: 1 }}
                        >
                          <Typography
                            variant="body2"
                            fontWeight={700}
                            color="warning.main"
                          >
                            Balance Due
                          </Typography>
                          <Typography
                            variant="body2"
                            fontWeight={800}
                            color="warning.main"
                            sx={{ fontVariantNumeric: "tabular-nums" }}
                          >
                            {formatCurrency(totals.balanceDue)}
                          </Typography>
                        </Stack>
                      )}
                    </Paper>
                  </Stack>

                  <Button
                    type="submit"
                    variant="contained"
                    size="large"
                    fullWidth
                    disabled={loading || saleData.items.length === 0}
                    startIcon={<CheckCircle />}
                    sx={{ py: 1.4, fontWeight: 700 }}
                  >
                    {isEditMode
                      ? "Save Sale Changes"
                      : `Complete Sale · ${formatCurrency(totals.total)}`}
                  </Button>

                  <Button
                    type="button"
                    variant="outlined"
                    color="inherit"
                    fullWidth
                    onClick={resetSaleForm}
                    disabled={loading}
                  >
                    Reset Register
                  </Button>
                </Stack>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </Box>

      {/* Modals */}
      <BarcodeScannerDialog
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onProductFound={(product) => addProductToCart(product)}
        title="Scan Item into POS Cart"
      />

      <CustomerDialog
        open={customerDialogOpen}
        onClose={() => setCustomerDialogOpen(false)}
        editingCustomer={null}
        mutate={mutateCustomers}
      />

      <ThermalReceiptDialog
        open={receiptOpen}
        onClose={() => setReceiptOpen(false)}
        sale={completedSale}
        business={vendorData}
      />
    </Box>
  );
};

export default CreateSale;
