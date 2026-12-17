import React, { useEffect, useState } from "react";
import { Outlet, useNavigate, useLocation } from "react-router-dom";
import {
  Box,
  Drawer,
  AppBar,
  Toolbar,
  List,
  Typography,
  Divider,
  IconButton,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Avatar,
  Menu,
  MenuItem,
  Badge,
  Button,
  useTheme,
  alpha,
  Tooltip,
} from "@mui/material";
import {
  Menu as MenuIcon,
  Dashboard as DashboardIcon,
  Inventory2 as InventoryIcon,
  People as PeopleIcon,
  Settings as SettingsIcon,
  AccountCircle,
  Logout,
  Notifications as NotificationsIcon,
  Store as StoreIcon,
  ReceiptLong as ReceiptIcon,
  PointOfSale as PosIcon,
  QrCodeScanner as ScannerIcon,
} from "@mui/icons-material";
import { useAuth } from "../../hooks/useAuth";
import { ThemeToggleButton } from "../ThemeToggleButton";
import { useVendors, useNotificationStats } from "../../hooks/useSWR";
import NotificationMenu from "./NotificationMenu";
import CustomSnackbar from "../CustomSnackbar";
import VendorCreateDialog from "../VendorCreateDialog";
import BarcodeScannerDialog from "../Barcode/BarcodeScannerDialog";

const drawerWidth = 264;

const menuItems = [
  { text: "Dashboard", icon: <DashboardIcon fontSize="small" />, path: "/" },
  { text: "POS Register", icon: <PosIcon fontSize="small" />, path: "/sales/create" },
  { text: "Products", icon: <InventoryIcon fontSize="small" />, path: "/products" },
  { text: "Sales & Invoices", icon: <ReceiptIcon fontSize="small" />, path: "/sales" },
  { text: "Customers", icon: <PeopleIcon fontSize="small" />, path: "/customers" },
];

const Layout = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [anchorEl, setAnchorEl] = useState(null);
  const [vendorDialogOpen, setVendorDialogOpen] = useState(false);
  const [notificationAnchor, setNotificationAnchor] = useState(null);
  const [scannerOpen, setScannerOpen] = useState(false);

  const {
    data: vendorData,
    error: vendorError,
    isLoading: vendorLoading,
    mutate: vendorRefresh,
  } = useVendors();
  const {
    data: notificationStats,
    mutate: statsMutate,
    error: notificationError,
  } = useNotificationStats();
  const { user, logout } = useAuth();

  const [error, setError] = useState(null);
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success",
  });

  const canManageVendor = user?.role === "owner" || user?.role === "admin";

  useEffect(() => {
    const errors = [];
    if (vendorError?.response?.data?.error && vendorError.response.status !== 404) {
      errors.push(vendorError.response.data.error);
    }
    if (!vendorLoading && vendorData === null) {
      setVendorDialogOpen(true);
    }
    if (notificationError?.response?.data?.error) {
      errors.push(notificationError.response.data.error);
    }

    setError(errors.length > 0 ? errors.join("\n") : null);
  }, [vendorData, vendorError, vendorLoading, notificationError]);

  const navigate = useNavigate();
  const location = useLocation();
  const theme = useTheme();

  const handleDrawerToggle = () => setMobileOpen(!mobileOpen);
  const handleMenuOpen = (event) => setAnchorEl(event.currentTarget);
  const handleMenuClose = () => setAnchorEl(null);
  const handleNotificationOpen = (event) => setNotificationAnchor(event.currentTarget);
  const handleNotificationClose = () => setNotificationAnchor(null);

  const handleLogout = () => {
    logout();
    navigate("/login");
    handleMenuClose();
  };

  const isActiveRoute = (path) => {
    if (path === "/") return location.pathname === "/";
    if (path === "/sales") {
      return (
        location.pathname === "/sales" ||
        (location.pathname.startsWith("/sales/") &&
          location.pathname !== "/sales/create")
      );
    }
    return location.pathname === path || location.pathname.startsWith(`${path}/`);
  };

  const handleScannedProduct = (product) => {
    setSnackbar({
      open: true,
      message: `Found ${product.name} (${product.sku})`,
      severity: "success",
    });
    navigate(`/products/${product.id}`);
  };

  const unreadCount = notificationStats?.unread || 0;

  const drawer = (
    <Box sx={{ height: "100%", display: "flex", flexDirection: "column" }}>
      <Box
        sx={{
          px: 2.5,
          py: 2.25,
          borderBottom: `1px solid ${theme.palette.divider}`,
          display: "flex",
          alignItems: "center",
          gap: 1.75,
        }}
      >
        {vendorData?.logo ? (
          <Box
            sx={{
              width: 42,
              height: 42,
              borderRadius: 2,
              overflow: "hidden",
              flexShrink: 0,
              border: `1px solid ${theme.palette.divider}`,
            }}
          >
            <img
              src={vendorData.logo}
              alt={vendorData.name}
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          </Box>
        ) : (
          <Avatar
            variant="rounded"
            sx={{
              width: 42,
              height: 42,
              borderRadius: 2,
              bgcolor: "primary.main",
              color: "#fff",
              flexShrink: 0,
            }}
          >
            <StoreIcon fontSize="small" />
          </Avatar>
        )}
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography
            variant="subtitle1"
            fontWeight={700}
            noWrap
            sx={{ lineHeight: 1.2 }}
          >
            {vendorData?.name || "POS Master"}
          </Typography>
          <Typography
            variant="caption"
            color="text.secondary"
            noWrap
            sx={{ display: "block", mt: 0.25 }}
          >
            {vendorData?.currency || "MMK"} · {vendorData?.city || "Retail POS"}
          </Typography>
        </Box>
      </Box>

      <Box sx={{ flex: 1, overflow: "auto", px: 1.5, py: 2 }}>
        <Typography
          variant="overline"
          sx={{
            px: 1.5,
            mb: 1,
            display: "block",
            color: "text.secondary",
            fontWeight: 700,
            letterSpacing: "0.08em",
            fontSize: "0.68rem",
          }}
        >
          Operations
        </Typography>
        <List disablePadding>
          {menuItems.map((item) => {
            const isActive = isActiveRoute(item.path);
            return (
              <ListItem key={item.text} disablePadding sx={{ mb: 0.5 }}>
                <ListItemButton
                  onClick={() => {
                    navigate(item.path);
                    setMobileOpen(false);
                  }}
                  sx={{
                    borderRadius: 2,
                    minHeight: 44,
                    px: 1.5,
                    backgroundColor: isActive
                      ? alpha(theme.palette.primary.main, 0.1)
                      : "transparent",
                    color: isActive
                      ? theme.palette.primary.main
                      : theme.palette.text.secondary,
                    "&:hover": {
                      backgroundColor: isActive
                        ? alpha(theme.palette.primary.main, 0.14)
                        : alpha(theme.palette.text.primary, 0.04),
                      color: isActive
                        ? theme.palette.primary.main
                        : theme.palette.text.primary,
                    },
                  }}
                >
                  <ListItemIcon
                    sx={{
                      color: "inherit",
                      minWidth: 36,
                    }}
                  >
                    {item.icon}
                  </ListItemIcon>
                  <ListItemText
                    primary={item.text}
                    primaryTypographyProps={{
                      fontSize: "0.9rem",
                      fontWeight: isActive ? 700 : 500,
                      color: isActive ? "primary.main" : "text.primary",
                    }}
                  />
                </ListItemButton>
              </ListItem>
            );
          })}
        </List>
      </Box>

      <Divider />
      <Box sx={{ p: 1.5 }}>
        <ListItemButton
          onClick={() => {
            navigate("/profile");
            setMobileOpen(false);
          }}
          sx={{
            borderRadius: 2,
            minHeight: 44,
            px: 1.5,
            backgroundColor: isActiveRoute("/profile")
              ? alpha(theme.palette.primary.main, 0.1)
              : "transparent",
          }}
        >
          <ListItemIcon
            sx={{
              minWidth: 36,
              color: isActiveRoute("/profile")
                ? theme.palette.primary.main
                : theme.palette.text.secondary,
            }}
          >
            <SettingsIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText
            primary="Store & Staff Settings"
            primaryTypographyProps={{
              fontSize: "0.88rem",
              fontWeight: isActiveRoute("/profile") ? 700 : 500,
              color: isActiveRoute("/profile") ? "primary.main" : "text.primary",
            }}
          />
        </ListItemButton>
      </Box>
    </Box>
  );

  return (
    <Box sx={{ display: "flex", minHeight: "100vh", bgcolor: "background.default" }}>
      <CustomSnackbar
        open={Boolean(error)}
        severity="error"
        message={error || ""}
        onClose={() => setError(null)}
      />
      <CustomSnackbar
        open={snackbar.open}
        severity={snackbar.severity}
        message={snackbar.message}
        onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
      />
      <VendorCreateDialog
        open={vendorDialogOpen}
        onClose={() => setVendorDialogOpen(false)}
        canManageVendor={canManageVendor}
        vendorDetails={vendorData}
        mutate={vendorRefresh}
        setSnackbar={setSnackbar}
      />
      <BarcodeScannerDialog
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onProductFound={handleScannedProduct}
        title="Quick Product Barcode Lookup"
      />

      <AppBar
        position="fixed"
        elevation={0}
        sx={{
          width: { sm: `calc(100% - ${drawerWidth}px)` },
          ml: { sm: `${drawerWidth}px` },
          color: theme.palette.text.primary,
          bgcolor: alpha(theme.palette.background.paper, 0.92),
          backdropFilter: "blur(8px)",
        }}
      >
        <Toolbar sx={{ justifyContent: "space-between", minHeight: { xs: 64, sm: 68 } }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, minWidth: 0 }}>
            <IconButton
              color="inherit"
              aria-label="open drawer"
              edge="start"
              onClick={handleDrawerToggle}
              sx={{ display: { sm: "none" } }}
            >
              <MenuIcon />
            </IconButton>
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="subtitle1" fontWeight={700} noWrap>
                Welcome, {user?.first_name || user?.username || "Operator"}
              </Typography>
              <Typography variant="caption" color="text.secondary" noWrap>
                {new Date().toLocaleDateString("en-US", {
                  weekday: "short",
                  year: "numeric",
                  month: "short",
                  day: "numeric",
                })}
              </Typography>
            </Box>
          </Box>

          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <Tooltip title="Scan Barcode / SKU">
              <Button
                variant="outlined"
                size="small"
                startIcon={<ScannerIcon />}
                onClick={() => setScannerOpen(true)}
                sx={{
                  display: { xs: "none", md: "inline-flex" },
                  borderColor: "divider",
                  color: "text.primary",
                }}
              >
                Scan
              </Button>
            </Tooltip>
            <Tooltip title="Scan Barcode">
              <IconButton
                onClick={() => setScannerOpen(true)}
                sx={{ display: { xs: "inline-flex", md: "none" } }}
              >
                <ScannerIcon />
              </IconButton>
            </Tooltip>

            <Button
              variant="contained"
              size="small"
              startIcon={<PosIcon />}
              onClick={() => navigate("/sales/create")}
              sx={{ display: { xs: "none", sm: "inline-flex" } }}
            >
              POS Checkout
            </Button>

            <Tooltip title="Toggle Theme">
              <ThemeToggleButton />
            </Tooltip>

            <Tooltip title="Notifications">
              <IconButton onClick={handleNotificationOpen}>
                <Badge badgeContent={unreadCount} color="error" max={99}>
                  <NotificationsIcon />
                </Badge>
              </IconButton>
            </Tooltip>

            <IconButton onClick={handleMenuOpen} sx={{ p: 0.5 }}>
              <Avatar
                sx={{
                  width: 34,
                  height: 34,
                  bgcolor: "primary.main",
                  fontSize: "0.88rem",
                  fontWeight: 700,
                }}
              >
                {(user?.first_name || user?.username || user?.email || "U")
                  .charAt(0)
                  .toUpperCase()}
              </Avatar>
            </IconButton>
          </Box>
        </Toolbar>
      </AppBar>

      <NotificationMenu
        anchorEl={notificationAnchor}
        onClose={handleNotificationClose}
        mutateStats={statsMutate}
      />

      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleMenuClose}
        PaperProps={{ sx: { width: 220 } }}
      >
        <Box sx={{ px: 2, py: 1.5, borderBottom: `1px solid ${theme.palette.divider}` }}>
          <Typography variant="body2" fontWeight={700} noWrap>
            {user?.first_name
              ? `${user.first_name} ${user.last_name || ""}`.trim()
              : user?.email}
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ textTransform: "capitalize" }}>
            {user?.role || "Store Manager"}
          </Typography>
        </Box>
        <MenuItem
          onClick={() => {
            navigate("/profile");
            handleMenuClose();
          }}
        >
          <ListItemIcon>
            <AccountCircle fontSize="small" />
          </ListItemIcon>
          Profile & Store Settings
        </MenuItem>
        <Divider />
        <MenuItem onClick={handleLogout} sx={{ color: "error.main" }}>
          <ListItemIcon>
            <Logout fontSize="small" color="error" />
          </ListItemIcon>
          Logout
        </MenuItem>
      </Menu>

      <Box component="nav" sx={{ width: { sm: drawerWidth }, flexShrink: { sm: 0 } }}>
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={handleDrawerToggle}
          ModalProps={{ keepMounted: true }}
          sx={{
            display: { xs: "block", sm: "none" },
            "& .MuiDrawer-paper": {
              boxSizing: "border-box",
              width: drawerWidth,
            },
          }}
        >
          {drawer}
        </Drawer>
        <Drawer
          variant="permanent"
          sx={{
            display: { xs: "none", sm: "block" },
            "& .MuiDrawer-paper": {
              boxSizing: "border-box",
              width: drawerWidth,
            },
          }}
          open
        >
          {drawer}
        </Drawer>
      </Box>

      <Box
        component="main"
        sx={{
          flexGrow: 1,
          minWidth: 0,
          minHeight: "100vh",
          bgcolor: "background.default",
        }}
      >
        <Toolbar sx={{ minHeight: { xs: 64, sm: 68 } }} />
        <Box sx={{ p: { xs: 2, sm: 3 }, maxWidth: 1600, mx: "auto" }}>
          <Outlet />
        </Box>
      </Box>
    </Box>
  );
};

export default Layout;
