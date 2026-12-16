import React, { useState, useEffect } from "react";
import {
  Box,
  Card,
  CardContent,
  TextField,
  Button,
  Typography,
  CircularProgress,
  Container,
  InputAdornment,
  IconButton,
  Fade,
  useTheme,
  useMediaQuery,
  Avatar,
  alpha,
} from "@mui/material";
import {
  Visibility,
  VisibilityOff,
  Email,
  Lock,
  Store,
  QrCodeScanner,
  ReceiptLong,
  Analytics,
  Inventory2,
} from "@mui/icons-material";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import CustomSnackbar from "../components/CustomSnackbar";

const Login = () => {
  const [formData, setFormData] = useState({
    email: "admin@posmaster.com",
    password: "admin123",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const [snackbarOpen, setSnackbarOpen] = useState(false);

  const { login, isLoading, error, clearError } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));

  const from = location.state?.from?.pathname || "/";

  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), 80);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (error) {
      setSnackbarOpen(true);
    }
  }, [error]);

  const handleInputChange = (field) => (e) => {
    setFormData((prev) => ({
      ...prev,
      [field]: e.target.value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!formData.email || !formData.password) return;
    try {
      const result = await login(formData);
      if (result) {
        navigate(from, { replace: true });
      }
    } catch (err) {
      console.error("Login failed:", err);
    }
  };

  const handleSnackbarClose = () => {
    setSnackbarOpen(false);
    clearError();
  };

  const features = [
    {
      icon: <QrCodeScanner fontSize="small" />,
      title: "Barcode & Camera Scan",
      desc: "Scan EAN-13, SKU, or USB wedge barcodes instantly.",
    },
    {
      icon: <Inventory2 fontSize="small" />,
      title: "Real-Time Stock Control",
      desc: "Track low-stock alerts, adjustments, and movements.",
    },
    {
      icon: <ReceiptLong fontSize="small" />,
      title: "MMK Billing & Receipts",
      desc: "80mm thermal receipts, A4 PDFs, and change calculator.",
    },
    {
      icon: <Analytics fontSize="small" />,
      title: "Daily Register Insights",
      desc: "Monitor gross sales, margins, and payment methods.",
    },
  ];

  return (
    <Box
      sx={{
        minHeight: "100vh",
        width: "100%",
        bgcolor: "background.default",
        display: "flex",
        alignItems: "center",
      }}
    >
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Box
          sx={{
            display: "flex",
            width: "100%",
            alignItems: "center",
            gap: 8,
            flexDirection: isMobile ? "column" : "row",
          }}
        >
          {!isMobile && (
            <Fade in={isVisible} timeout={500}>
              <Box sx={{ flex: 1, maxWidth: 560 }}>
                <Box sx={{ display: "flex", alignItems: "center", mb: 4 }}>
                  <Avatar
                    variant="rounded"
                    sx={{
                      bgcolor: "primary.main",
                      color: "#fff",
                      mr: 2,
                      width: 52,
                      height: 52,
                      borderRadius: 2.5,
                    }}
                  >
                    <Store />
                  </Avatar>
                  <Box>
                    <Typography variant="h3" fontWeight={800} color="text.primary">
                      POS Master
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Retail Point of Sale &amp; Inventory Terminal
                    </Typography>
                  </Box>
                </Box>

                <Typography
                  variant="h4"
                  sx={{ fontWeight: 700, mb: 1.5, color: "text.primary" }}
                >
                  Run your counter and stockroom from one workspace.
                </Typography>
                <Typography
                  variant="body1"
                  sx={{ mb: 4, color: "text.secondary" }}
                >
                  Built for Myanmar Kyat (MMK) retail checkout, barcode label printing,
                  customer accounts, and live inventory valuation.
                </Typography>

                <Box
                  sx={{
                    display: "grid",
                    gridTemplateColumns: "repeat(2, 1fr)",
                    gap: 2.5,
                  }}
                >
                  {features.map((feature) => (
                    <Box
                      key={feature.title}
                      sx={{
                        p: 2,
                        borderRadius: 2.5,
                        border: `1px solid ${theme.palette.divider}`,
                        bgcolor: "background.paper",
                      }}
                    >
                      <Avatar
                        variant="rounded"
                        sx={{
                          bgcolor: alpha(theme.palette.primary.main, 0.1),
                          color: "primary.main",
                          width: 36,
                          height: 36,
                          mb: 1.25,
                        }}
                      >
                        {feature.icon}
                      </Avatar>
                      <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 0.5 }}>
                        {feature.title}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {feature.desc}
                      </Typography>
                    </Box>
                  ))}
                </Box>
              </Box>
            </Fade>
          )}

          <Fade in={isVisible} timeout={600}>
            <Card
              sx={{
                maxWidth: 420,
                width: "100%",
                mx: "auto",
                borderRadius: 3,
              }}
            >
              <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
                {isMobile && (
                  <Box sx={{ textAlign: "center", mb: 3 }}>
                    <Avatar
                      variant="rounded"
                      sx={{
                        bgcolor: "primary.main",
                        mx: "auto",
                        mb: 1.5,
                        width: 52,
                        height: 52,
                      }}
                    >
                      <Store />
                    </Avatar>
                    <Typography variant="h4" fontWeight={800}>
                      POS Master
                    </Typography>
                  </Box>
                )}

                <Box sx={{ mb: 3 }}>
                  <Typography variant="h4" fontWeight={700} sx={{ mb: 0.5 }}>
                    Sign in
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Access your POS register, inventory, and sales reports
                  </Typography>
                </Box>

                <form onSubmit={handleSubmit} noValidate>
                  <TextField
                    label="Email Address"
                    type="email"
                    fullWidth
                    margin="normal"
                    value={formData.email}
                    onChange={handleInputChange("email")}
                    disabled={isLoading}
                    required
                    autoComplete="email"
                    autoFocus
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <Email fontSize="small" color="action" />
                        </InputAdornment>
                      ),
                    }}
                  />

                  <TextField
                    label="Password"
                    type={showPassword ? "text" : "password"}
                    fullWidth
                    margin="normal"
                    value={formData.password}
                    onChange={handleInputChange("password")}
                    disabled={isLoading}
                    required
                    autoComplete="current-password"
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <Lock fontSize="small" color="action" />
                        </InputAdornment>
                      ),
                      endAdornment: (
                        <InputAdornment position="end">
                          <IconButton
                            aria-label="toggle password visibility"
                            onClick={() => setShowPassword(!showPassword)}
                            edge="end"
                            disabled={isLoading}
                          >
                            {showPassword ? <VisibilityOff /> : <Visibility />}
                          </IconButton>
                        </InputAdornment>
                      ),
                    }}
                  />

                  <Button
                    type="submit"
                    variant="contained"
                    fullWidth
                    size="large"
                    disabled={isLoading || !formData.email || !formData.password}
                    sx={{ mt: 2.5, mb: 1.5, height: 46 }}
                  >
                    {isLoading ? (
                      <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                        <CircularProgress size={18} color="inherit" />
                        Signing in...
                      </Box>
                    ) : (
                      "Sign In to POS"
                    )}
                  </Button>

                  <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{ display: "block", textAlign: "center", mt: 1 }}
                  >
                    Demo account: admin@posmaster.com / admin123
                  </Typography>
                </form>
              </CardContent>
            </Card>
          </Fade>
        </Box>
      </Container>

      <CustomSnackbar
        open={snackbarOpen}
        severity="error"
        message={error || ""}
        onClose={handleSnackbarClose}
        autoHideDuration={4000}
      />
    </Box>
  );
};

export default Login;