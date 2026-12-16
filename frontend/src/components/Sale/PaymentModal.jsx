import React from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Stack,
  Typography,
  Avatar,
  IconButton,
  Paper,
  FormControl,
  FormLabel,
  RadioGroup,
  FormControlLabel,
  Radio,
  InputLabel,
  OutlinedInput,
  InputAdornment,
  Fade,
  Slide,
  alpha,
  useTheme,
} from "@mui/material";
import { Payment, Close } from "@mui/icons-material";
import { formatCurrency } from "../../utils/utilitys";

const Transition = React.forwardRef(function Transition(props, ref) {
  return <Slide direction="up" ref={ref} {...props} />;
});

const PaymentModal = ({
  open,
  selectedSale,
  paymentOption,
  customAmount,
  onClose,
  onPaymentOptionChange,
  onCustomAmountChange,
  onSubmit,
}) => {
  const theme = useTheme();
  const balanceDue = parseFloat(selectedSale?.balance_due || 0);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      TransitionComponent={Transition}
      maxWidth="sm"
      fullWidth
    >
      <DialogTitle
        sx={{
          p: 3,
          pb: 1.5,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.75 }}>
          <Avatar sx={{ bgcolor: "success.main", width: 40, height: 40 }}>
            <Payment />
          </Avatar>
          <Box>
            <Typography variant="h6" fontWeight={700}>
              Record Payment
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {selectedSale?.sale_number} ·{" "}
              {selectedSale?.customer_name || "Walk-in Customer"}
            </Typography>
          </Box>
        </Box>
        <IconButton onClick={onClose} size="small">
          <Close fontSize="small" />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ p: 3 }}>
        <Stack spacing={2.5}>
          <Paper
            elevation={0}
            sx={{
              p: 2.5,
              bgcolor: alpha(theme.palette.primary.main, 0.06),
              borderRadius: 2,
              border: `1px solid ${alpha(theme.palette.primary.main, 0.2)}`,
            }}
          >
            <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
              Outstanding Balance
            </Typography>
            <Typography
              variant="h4"
              fontWeight={800}
              color="primary.main"
              sx={{ fontVariantNumeric: "tabular-nums" }}
            >
              {formatCurrency(balanceDue)}
            </Typography>
          </Paper>

          <FormControl component="fieldset">
            <FormLabel
              component="legend"
              sx={{ fontWeight: 700, color: "text.primary", mb: 1.5 }}
            >
              Choose Payment Amount
            </FormLabel>
            <RadioGroup
              value={paymentOption}
              onChange={(e) => onPaymentOptionChange(e.target.value)}
            >
              <FormControlLabel
                value="full"
                control={<Radio />}
                label={
                  <Box>
                    <Typography variant="body1" fontWeight={600}>
                      Pay Full Balance
                    </Typography>
                    <Typography
                      variant="body2"
                      color="text.secondary"
                      sx={{ fontVariantNumeric: "tabular-nums" }}
                    >
                      {formatCurrency(balanceDue)}
                    </Typography>
                  </Box>
                }
                sx={{
                  p: 1.75,
                  m: 0,
                  border: `1px solid ${
                    paymentOption === "full"
                      ? theme.palette.primary.main
                      : theme.palette.divider
                  }`,
                  bgcolor:
                    paymentOption === "full"
                      ? alpha(theme.palette.primary.main, 0.05)
                      : "transparent",
                  borderRadius: 2,
                  mb: 1.25,
                }}
              />
              <FormControlLabel
                value="partial"
                control={<Radio />}
                label={
                  <Typography variant="body1" fontWeight={600}>
                    Pay Custom Amount
                  </Typography>
                }
                sx={{
                  p: 1.75,
                  m: 0,
                  border: `1px solid ${
                    paymentOption === "partial"
                      ? theme.palette.primary.main
                      : theme.palette.divider
                  }`,
                  bgcolor:
                    paymentOption === "partial"
                      ? alpha(theme.palette.primary.main, 0.05)
                      : "transparent",
                  borderRadius: 2,
                }}
              />
            </RadioGroup>
          </FormControl>

          {paymentOption === "partial" && (
            <Fade in>
              <FormControl fullWidth>
                <InputLabel htmlFor="custom-amount">Custom Amount</InputLabel>
                <OutlinedInput
                  id="custom-amount"
                  value={customAmount}
                  onChange={(e) => onCustomAmountChange(e.target.value)}
                  endAdornment={
                    <InputAdornment position="end">MMK</InputAdornment>
                  }
                  label="Custom Amount"
                  type="number"
                  inputProps={{
                    min: 1,
                    max: balanceDue,
                    step: 100,
                  }}
                />
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ mt: 0.75, ml: 0.5 }}
                >
                  Maximum: {formatCurrency(balanceDue)}
                </Typography>
              </FormControl>
            </Fade>
          )}
        </Stack>
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 3 }}>
        <Button onClick={onClose} variant="outlined" color="inherit">
          Cancel
        </Button>
        <Button onClick={onSubmit} variant="contained" startIcon={<Payment />}>
          Record Payment
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default PaymentModal;