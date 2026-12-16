import React from "react";
import {
  SpeedDial,
  SpeedDialIcon,
  SpeedDialAction,
} from "@mui/material";
import {
  Add,
  Refresh,
  Analytics,
} from "@mui/icons-material";
import { useNavigate } from "react-router-dom";

const ProductsSpeedDial = ({ onRefresh }) => {
  const navigate = useNavigate();

  const speedDialActions = [
    {
      icon: <Add />,
      name: "Add Product",
      onClick: () => navigate("/products/new"),
    },
    {
      icon: <Refresh />,
      name: "Refresh",
      onClick: onRefresh,
    },
    {
      icon: <Analytics />,
      name: "Dashboard",
      onClick: () => navigate("/"),
    },
  ];

  return (
    <SpeedDial
      ariaLabel="Product actions"
      sx={{
        position: "fixed",
        bottom: 24,
        right: 24,
      }}
      icon={<SpeedDialIcon />}
    >
      {speedDialActions.map((action) => (
        <SpeedDialAction
          key={action.name}
          icon={action.icon}
          tooltipTitle={action.name}
          onClick={action.onClick}
        />
      ))}
    </SpeedDial>
  );
};

export default ProductsSpeedDial;