import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSales, useVendors } from "./useSWR";
import { sales as SalesApi } from "../services/api";
import generateInvoicePDF from "../utils/invoice";
import { exportSalesToExcel } from "../utils/exportExcel";

export const useSalesState = (options = {}) => {
  const { onDeleted } = options;
  const navigate = useNavigate();

  // Local UI state
  const [searchTerm, setSearchTerm] = useState("");
  const [paymentStatusFilter, setPaymentStatusFilter] = useState("all");
  const [viewMode, setViewMode] = useState(
    () => localStorage.getItem("salesViewMode") || "grid"
  );
  const [selectedSale, setSelectedSale] = useState(null);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [paymentOption, setPaymentOption] = useState("full");
  const [customAmount, setCustomAmount] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(9);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [saleToDelete, setSaleToDelete] = useState(null);
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [receiptSale, setReceiptSale] = useState(null);
  const [snackbar, setSnackbar] = useState({
    open: false,
    severity: "success",
    message: "",
  });

  // API hooks
  const {
    data: sales,
    isLoading: loading,
    mutate,
  } = useSales({
    include_cancelled: true,
    page: currentPage,
    page_size: itemsPerPage,
    search: searchTerm,
    ...(paymentStatusFilter !== "all" && {
      payment_status: paymentStatusFilter,
    }),
  });
  const { data: companyInfo } = useVendors();

  // Derived values
  const totalCount = sales?.count || 0;
  const totalPages = Math.ceil(totalCount / itemsPerPage);
  const salesResults = sales?.results || [];
  const salesSummary = sales?.summary || {};

  // Utility
  const showSnackbar = (message, severity = "success") => {
    setSnackbar({ open: true, message, severity });
  };

  // Handlers
  const handlePageChange = (page) => setCurrentPage(page);

  const handleItemsPerPageChange = (newItemsPerPage) => {
    setItemsPerPage(newItemsPerPage);
    setCurrentPage(1);
  };

  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
    setCurrentPage(1);
  };

  const handlePaymentStatusChange = (status) => {
    setPaymentStatusFilter(status);
    setCurrentPage(1);
  };

  const handleViewModeChange = (mode) => {
    const newMode =
      mode === "grid" || mode === "table"
        ? mode
        : viewMode === "grid"
        ? "table"
        : "grid";
    setViewMode(newMode);
    localStorage.setItem("salesViewMode", newMode);
  };

  const handleChoice = (choice) => {
    handleCancelSale(selectedSale.id, choice);
    setCancelOpen(false);
  };

  const handleCancelSale = async (id, choice) => {
    try {
      let query = "";
      if (choice === "refund") query = "?refund=true";
      else if (choice === "credit") query = "?credit=true";
      await SalesApi.cancelSale(id, query);
      showSnackbar("Sale canceled successfully!");
      mutate();
      setSelectedSale(null);
    } catch (error) {
      showSnackbar(
        error.response?.data?.error || "Failed to cancel sale",
        "error"
      );
    }
  };

  const requestDeleteSale = (id) => {
    setSaleToDelete(id);
    setDeleteDialogOpen(true);
  };

  const closeDeleteDialog = () => {
    setDeleteDialogOpen(false);
    setSaleToDelete(null);
  };

  const confirmDeleteSale = async () => {
    if (!saleToDelete) return;
    try {
      await SalesApi.delete(saleToDelete);
      mutate();
      closeDeleteDialog();
      showSnackbar("Sale deleted successfully!");
      if (onDeleted) onDeleted();
    } catch (error) {
      showSnackbar(
        error.response?.data?.error || "Failed to delete sale",
        "error"
      );
    }
  };

  const handleAddPayment = (sale) => {
    setPaymentOption("full");
    setCustomAmount("");
    setPaymentModalOpen(true);
    setSelectedSale(sale);
  };

  const handlePaymentSubmit = async () => {
    let amount;
    if (paymentOption === "full") {
      amount = selectedSale.balance_due;
    } else {
      amount = parseFloat(customAmount);
      if (!amount || amount <= 0) {
        showSnackbar("Please enter a valid payment amount", "warning");
        return;
      }
      if (amount > selectedSale.balance_due) {
        showSnackbar("Payment amount cannot exceed the balance due", "error");
        return;
      }
    }

    try {
      await SalesApi.addPayment(selectedSale.id, { amount });
      showSnackbar("Payment recorded successfully!");
      mutate();
      setPaymentModalOpen(false);
      setSelectedSale(null);
    } catch (error) {
      showSnackbar(
        error.response?.data?.error || "Failed to add payment",
        "error"
      );
    }
  };

  const handleClosePaymentModal = () => {
    setPaymentModalOpen(false);
    setSelectedSale(null);
    setPaymentOption("full");
    setCustomAmount("");
  };

  const handleEdit = (id) => {
    if (id) {
      navigate(`/sales/${id}/edit`);
    }
  };

  const handleDownloadPDF = async (sale) => {
    await generateInvoicePDF(sale, companyInfo);
  };

  const handleOpenReceipt = (sale) => {
    setReceiptSale(sale);
    setReceiptOpen(true);
  };

  const handleCloseReceipt = () => {
    setReceiptOpen(false);
    setReceiptSale(null);
  };

  const handleExportSales = async () => {
    try {
      const res = await SalesApi.getAll({
        include_cancelled: true,
        page: 1,
        page_size: 500,
        search: searchTerm,
        ...(paymentStatusFilter !== "all" && {
          payment_status: paymentStatusFilter,
        }),
      });
      const list = res.data?.results || salesResults;
      exportSalesToExcel(list);
      showSnackbar(`Exported ${list.length} sale records to Excel.`);
    } catch {
      exportSalesToExcel(salesResults);
    }
  };

  return {
    // state
    searchTerm,
    paymentStatusFilter,
    viewMode,
    selectedSale,
    paymentModalOpen,
    paymentOption,
    customAmount,
    currentPage,
    itemsPerPage,
    cancelOpen,
    deleteDialogOpen,
    saleToDelete,
    receiptOpen,
    receiptSale,
    snackbar,
    salesResults,
    salesSummary,
    loading,
    totalCount,
    totalPages,
    companyInfo,

    // setters
    setCancelOpen,
    setSelectedSale,
    setPaymentOption,
    setCustomAmount,
    setSnackbar,
    setViewMode,

    // handlers
    handlePageChange,
    handleItemsPerPageChange,
    handleSearchChange,
    handlePaymentStatusChange,
    handleViewModeChange,
    handleChoice,
    handleCancelSale,
    handleDeleteSale: requestDeleteSale,
    requestDeleteSale,
    closeDeleteDialog,
    confirmDeleteSale,
    handleAddPayment,
    handlePaymentSubmit,
    handleClosePaymentModal,
    handleEdit,
    handleDownloadPDF,
    handleOpenReceipt,
    handleCloseReceipt,
    handleExportSales,
  };
};
