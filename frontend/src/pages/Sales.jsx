import React from "react";
import { Box } from "@mui/material";
import { useNavigate } from "react-router-dom";
import CustomSnackbar from "../components/CustomSnackbar";
import CancelSaleModal from "../components/Sale/CancelSaleModal";
import PaginationComponent from "../components/Pagination";
import SalesHeader from "../components/Sale/SalesHeader";
import SalesStats from "../components/Sale/SalesStats";
import SalesFilters from "../components/Sale/SalesFilters";
import SalesGrid from "../components/Sale/SalesGrid";
import SalesTable from "../components/Sale/SalesTable";
import PaymentModal from "../components/Sale/PaymentModal";
import ThermalReceiptDialog from "../components/Sale/ThermalReceiptDialog";
import DeleteConfirmDialog from "../components/Customers/DeleteConfirmDialog";
import EmptyState from "../components/EmptyState";

import { useSalesState } from "../hooks/useSalesState";
import { ReceiptLong } from "@mui/icons-material";

const Sales = () => {
  const navigate = useNavigate();
  const salesState = useSalesState();

  return (
    <Box sx={{ width: "100%" }}>
      <CustomSnackbar
        open={salesState.snackbar.open}
        severity={salesState.snackbar.severity}
        message={salesState.snackbar.message}
        onClose={() =>
          salesState.setSnackbar({ ...salesState.snackbar, open: false })
        }
      />

      <CancelSaleModal
        open={salesState.cancelOpen}
        onClose={() => salesState.setCancelOpen(false)}
        onChoose={salesState.handleChoice}
        isPartialPaid={salesState.selectedSale?.payment_status === "partial"}
      />

      <DeleteConfirmDialog
        open={salesState.deleteDialogOpen}
        onClose={salesState.closeDeleteDialog}
        onConfirm={salesState.confirmDeleteSale}
        title="Delete Sale"
        message="Are you sure you want to delete this sale record? This action cannot be undone."
      />

      <ThermalReceiptDialog
        open={salesState.receiptOpen}
        onClose={salesState.handleCloseReceipt}
        sale={salesState.receiptSale}
        business={salesState.companyInfo}
      />

      <SalesHeader navigate={navigate} onExport={salesState.handleExportSales} />

      <SalesStats summary={salesState.salesSummary} />

      <SalesFilters
        searchTerm={salesState.searchTerm}
        onSearchChange={salesState.handleSearchChange}
        paymentStatus={salesState.paymentStatusFilter}
        onPaymentStatusChange={salesState.handlePaymentStatusChange}
        viewMode={salesState.viewMode}
        onViewModeChange={salesState.handleViewModeChange}
      />

      {salesState.salesResults.length || salesState.loading ? (
        <>
          {salesState.viewMode === "grid" ? (
            <SalesGrid
              sales={salesState.salesResults}
              loading={salesState.loading}
              itemsPerPage={salesState.itemsPerPage}
              companyInfo={salesState.companyInfo}
              navigate={navigate}
              onAddPayment={salesState.handleAddPayment}
              onCancelSale={(sale) => {
                salesState.setSelectedSale(sale);
                salesState.setCancelOpen(true);
              }}
              onDeleteSale={salesState.requestDeleteSale}
              onOpenReceipt={salesState.handleOpenReceipt}
            />
          ) : (
            <SalesTable
              sales={salesState.salesResults}
              loading={salesState.loading}
              itemsPerPage={salesState.itemsPerPage}
              companyInfo={salesState.companyInfo}
              navigate={navigate}
              onAddPayment={salesState.handleAddPayment}
              onCancelSale={(sale) => {
                salesState.setSelectedSale(sale);
                salesState.setCancelOpen(true);
              }}
              onDeleteSale={salesState.requestDeleteSale}
              onOpenReceipt={salesState.handleOpenReceipt}
            />
          )}

          {salesState.salesResults.length > 0 && (
            <PaginationComponent
              currentPage={salesState.currentPage}
              totalPages={salesState.totalPages}
              totalCount={salesState.totalCount}
              itemsPerPage={salesState.itemsPerPage}
              onPageChange={salesState.handlePageChange}
              onItemsPerPageChange={salesState.handleItemsPerPageChange}
              itemsPerPageOptions={[9, 18, 27, 50]}
              size="medium"
              showItemsPerPage={true}
              showInfo={true}
            />
          )}
        </>
      ) : (
        <EmptyState
          icon={<ReceiptLong sx={{ fontSize: 40 }} />}
          title="No Sales Found"
          description={
            salesState.searchTerm || salesState.paymentStatusFilter !== "all"
              ? "Try adjusting your search terms or status filter"
              : "Start by ringing up your first POS sale"
          }
          primaryAction={() => navigate("/sales/create")}
          primaryLabel="Open POS Register"
        />
      )}

      <PaymentModal
        open={salesState.paymentModalOpen}
        selectedSale={salesState.selectedSale}
        paymentOption={salesState.paymentOption}
        customAmount={salesState.customAmount}
        onClose={salesState.handleClosePaymentModal}
        onPaymentOptionChange={salesState.setPaymentOption}
        onCustomAmountChange={salesState.setCustomAmount}
        onSubmit={salesState.handlePaymentSubmit}
      />
    </Box>
  );
};

export default Sales;
