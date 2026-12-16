import React, { useState } from "react";
import {
  Box,
  Button,
  Alert,
  Snackbar,
  Backdrop,
  CircularProgress,
  Stack,
} from "@mui/material";
import { Add, Download, Inventory, QrCodeScanner } from "@mui/icons-material";
import { useNavigate } from "react-router-dom";
import { useCategories, useProducts } from "../hooks/useSWR";
import { products as productsApi } from "../services/api";

import HeaderCard from "../components/HeaderCard";
import PaginationComponent from "../components/Pagination";
import ProductFilters from "../components/Products/ProductFilters";
import ProductsList from "../components/Products/ProductsList";
import DeleteProductDialog from "../components/Products/DeleteProductDialog";
import BarcodeScannerDialog from "../components/Barcode/BarcodeScannerDialog";
import { useProductsState } from "../hooks/useProductsState";
import { exportProductsToExcel } from "../utils/exportExcel";

const Products = () => {
  const navigate = useNavigate();
  const [viewMode, setViewMode] = useState("grid");
  const [scannerOpen, setScannerOpen] = useState(false);

  const {
    currentPage,
    itemsPerPage,
    searchQuery,
    debouncedSearchQuery,
    categoryFilter,
    sortBy,
    sortOrder,
    selectedProduct,
    deleteDialogOpen,
    snackbar,
    apiParams,
    handlePageChange,
    handleItemsPerPageChange,
    handleSearchChange,
    handleClearSearch,
    handleCategoryChange,
    handleSortChange,
    handleSortOrderToggle,
    handleClearFilters,
    handleDeleteClick,
    handleDeleteCancel,
    showSnackbar,
    hideSnackbar,
    setDeleteDialogOpen,
    setSelectedProduct,
  } = useProductsState();

  const { data: CategoriesData } = useCategories();
  const {
    data: productsData,
    mutate,
    isLoading,
    error,
  } = useProducts(apiParams);

  const products = productsData?.results || [];
  const totalCount = productsData?.count || 0;
  const totalPages = Math.ceil(totalCount / itemsPerPage);

  const handleViewModeChange = (newViewMode) => {
    setViewMode(newViewMode);
    localStorage.setItem("productsViewMode", newViewMode);
  };

  React.useEffect(() => {
    const savedViewMode = localStorage.getItem("productsViewMode");
    if (savedViewMode === "grid" || savedViewMode === "table") {
      setViewMode(savedViewMode);
    }
  }, []);

  const handleDeleteConfirm = async () => {
    try {
      await productsApi.delete(selectedProduct.id);
      mutate();
      showSnackbar("Product deleted successfully", "success");
    } catch {
      showSnackbar("Failed to delete product", "error");
    } finally {
      setDeleteDialogOpen(false);
      setSelectedProduct(null);
    }
  };

  const handleExport = () => {
    if (products.length === 0) {
      showSnackbar("No products to export", "warning");
      return;
    }
    exportProductsToExcel(products);
    showSnackbar(`Exported ${products.length} products to Excel`, "success");
  };

  if (error) {
    return (
      <Box width="100%">
        <Alert severity="error" sx={{ mb: 3 }}>
          Failed to load products. Please refresh the page or try again later.
        </Alert>
      </Box>
    );
  }

  return (
    <Box sx={{ width: "100%" }}>
      <Backdrop
        sx={{ color: "#fff", zIndex: (theme) => theme.zIndex.drawer + 1 }}
        open={isLoading && currentPage === 1}
      >
        <CircularProgress color="inherit" />
      </Backdrop>

      <HeaderCard
        icon={<Inventory />}
        title="Products & Inventory"
        subtitle={`Manage stock levels, barcodes, and MMK pricing (${totalCount.toLocaleString()} products)`}
        actionButton={
          <Stack direction="row" spacing={1.25} flexWrap="wrap" useFlexGap>
            <Button
              variant="outlined"
              startIcon={<QrCodeScanner />}
              onClick={() => setScannerOpen(true)}
            >
              Scan Barcode
            </Button>
            <Button
              variant="outlined"
              startIcon={<Download />}
              onClick={handleExport}
            >
              Export Excel
            </Button>
            <Button
              variant="contained"
              startIcon={<Add />}
              onClick={() => navigate("/products/new")}
            >
              Add Product
            </Button>
          </Stack>
        }
      />

      <ProductFilters
        searchQuery={searchQuery}
        onSearchChange={handleSearchChange}
        onClearSearch={handleClearSearch}
        categoryFilter={categoryFilter}
        onCategoryChange={handleCategoryChange}
        categories={CategoriesData?.results}
        sortBy={sortBy}
        onSortChange={handleSortChange}
        sortOrder={sortOrder}
        onSortOrderToggle={handleSortOrderToggle}
        totalCount={totalCount}
        debouncedSearchQuery={debouncedSearchQuery}
        isLoading={isLoading}
        currentPage={currentPage}
        onClearFilters={handleClearFilters}
        viewMode={viewMode}
        onViewModeChange={handleViewModeChange}
        onOpenScanner={() => setScannerOpen(true)}
      />

      <ProductsList
        products={products}
        isLoading={isLoading}
        currentPage={currentPage}
        handleDeleteClick={handleDeleteClick}
        debouncedSearchQuery={debouncedSearchQuery}
        categoryFilter={categoryFilter}
        onClearFilters={handleClearFilters}
        viewMode={viewMode}
      />

      {products.length > 0 && (
        <Box sx={{ mt: 4, mb: 2 }}>
          <PaginationComponent
            currentPage={currentPage}
            totalPages={totalPages}
            totalCount={totalCount}
            itemsPerPage={itemsPerPage}
            onPageChange={handlePageChange}
            onItemsPerPageChange={handleItemsPerPageChange}
            showItemsPerPage={true}
            showInfo={true}
            itemsPerPageOptions={[10, 20, 50, 100]}
          />
        </Box>
      )}

      <DeleteProductDialog
        open={deleteDialogOpen}
        selectedProduct={selectedProduct}
        onCancel={handleDeleteCancel}
        onConfirm={handleDeleteConfirm}
      />

      <BarcodeScannerDialog
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onProductFound={(product) => navigate(`/products/${product.id}`)}
        title="Find Product by Barcode or SKU"
      />

      <Snackbar
        open={snackbar.open}
        autoHideDuration={5000}
        onClose={hideSnackbar}
      >
        <Alert
          onClose={hideSnackbar}
          severity={snackbar.severity}
          sx={{ borderRadius: 2 }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default Products;