import React from "react";
import { Box, Button, Fab, Stack, useTheme, useMediaQuery } from "@mui/material";
import {
  Add as AddIcon,
  Download as DownloadIcon,
  Person as PersonIcon,
} from "@mui/icons-material";
import CustomerDialog from "../components/Customers/CustomerDailog";
import HeaderCard from "../components/HeaderCard";
import CustomerFilters from "../components/Customers/CustomerFilters";
import CustomerTable from "../components/Customers/CustomerTable";
import DeleteConfirmDialog from "../components/Customers/DeleteConfirmDialog";
import PaginationComponent from "../components/Pagination";
import useCustomersState from "../hooks/useCustomersState";

const Customers = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));

  const {
    customersList,
    isLoading,
    currentPage,
    totalPages,
    totalCount,
    itemsPerPage,
    handlePageChange,
    handleItemsPerPageChange,
    searchTerm,
    filterType,
    handleSearchChange,
    handleFilterChange,
    handleAddCustomer,
    handleEditCustomer,
    handleExportCustomers,
    dialogOpen,
    editingCustomer,
    handleCloseDialog,
    deleteDialogOpen,
    handleDeleteClick,
    handleCloseDeleteDialog,
    handleConfirmDelete,
    mutate,
  } = useCustomersState();

  return (
    <Box>
      <HeaderCard
        icon={<PersonIcon fontSize="large" />}
        title="Customer Management"
        subtitle="Manage retail and wholesale customer profiles, orders, and credit limits"
        actionButton={
          !isMobile && (
            <Stack direction="row" spacing={1.25}>
              <Button
                variant="outlined"
                startIcon={<DownloadIcon />}
                onClick={handleExportCustomers}
              >
                Export Excel
              </Button>
              <Button
                variant="contained"
                startIcon={<AddIcon />}
                onClick={handleAddCustomer}
              >
                Add Customer
              </Button>
            </Stack>
          )
        }
      />

      <CustomerFilters
        searchTerm={searchTerm}
        filterType={filterType}
        onSearchChange={handleSearchChange}
        onFilterChange={handleFilterChange}
      />

      <CustomerTable
        customers={customersList}
        isLoading={isLoading}
        onEdit={handleEditCustomer}
        onDelete={handleDeleteClick}
      />

      {customersList.length > 0 && (
        <Box sx={{ mt: 3, mb: 2 }}>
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

      {isMobile && (
        <Fab
          color="primary"
          aria-label="add"
          sx={{
            position: "fixed",
            bottom: 16,
            right: 16,
          }}
          onClick={handleAddCustomer}
        >
          <AddIcon />
        </Fab>
      )}

      <DeleteConfirmDialog
        open={deleteDialogOpen}
        onClose={handleCloseDeleteDialog}
        onConfirm={handleConfirmDelete}
        title="Confirm Delete"
        message="Are you sure you want to delete this customer? This action cannot be undone."
      />

      <CustomerDialog
        open={dialogOpen}
        onClose={handleCloseDialog}
        editingCustomer={editingCustomer}
        mutate={mutate}
      />
    </Box>
  );
};

export default Customers;