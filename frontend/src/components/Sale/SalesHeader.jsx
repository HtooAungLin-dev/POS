import React from "react";
import { Button, Stack, useTheme, useMediaQuery } from "@mui/material";
import { Download, PointOfSale, Receipt } from "@mui/icons-material";
import HeaderCard from "../../components/HeaderCard";

const SalesHeader = ({ navigate, onExport }) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));

  return (
    <HeaderCard
      icon={<Receipt fontSize="large" />}
      title="Sales & Invoices"
      subtitle="Track counter sales, MMK collections, thermal receipts, and invoice balances"
      actionButton={
        !isMobile && (
          <Stack direction="row" spacing={1.25}>
            {onExport && (
              <Button
                variant="outlined"
                startIcon={<Download />}
                onClick={onExport}
              >
                Export Excel
              </Button>
            )}
            <Button
              variant="contained"
              startIcon={<PointOfSale />}
              onClick={() => navigate("/sales/create")}
            >
              POS Register
            </Button>
          </Stack>
        )
      }
    />
  );
};

export default SalesHeader;