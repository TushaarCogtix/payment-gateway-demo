import { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  TextField,
  Typography,
} from "@mui/material";
import { Banknote, CheckCircle2, CircleDotDashed, CreditCard, Landmark, TriangleAlert, XCircle } from "lucide-react";
import { toast } from "react-hot-toast";
import { submitPayment } from "../api";

interface Props {
  onPaymentDone: () => void;
}

export function PaymentForm({ onPaymentDone }: Props) {
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState("USD");
  const [cardNumber, setCardNumber] = useState("");
  const [loading, setLoading] = useState(false);
  const [lastStatus, setLastStatus] = useState<
    "pending" | "success" | "failed" | null
  >(null);
  const [errors, setErrors] = useState<{ amount?: string; card?: string }>({});
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    if (!lastStatus || lastStatus === "pending") return;

    const timer = setTimeout(() => {
      setLastStatus(null);
    }, 2000);

    return () => clearTimeout(timer);
  }, [lastStatus]);

  const validate = () => {
    const newErrors: { amount?: string; card?: string } = {};
    if (!amount || isNaN(Number(amount)))
      newErrors.amount = "Valid amount required";
    if (!cardNumber || !/^\d{16}$/.test(cardNumber.trim())) {
      newErrors.card = "Card must be 16 digits";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const processPayment = async () => {
    setLoading(true);
    setLastStatus("pending");
    try {
      const res = await submitPayment({ amount, currency, cardNumber });
      if (res.duplicate) {
        toast("Duplicate transaction detected", {
          icon: <TriangleAlert size={16} />,
        });
      } else if (res.status === "success") {
        toast.success("Payment successful");
        setAmount("");
        setCardNumber("");
      } else {
        toast.error("Payment failed");
      }
      setLastStatus(res.status);
      onPaymentDone();
    } catch (err) {
      toast.error("Network error");
      setLastStatus("failed");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setConfirmOpen(true);
  };

  const handleConfirmPayment = async () => {
    setConfirmOpen(false);
    await processPayment();
  };

  return (
    <Card
      sx={{
        borderRadius: 4,
        border: "1px solid #e7e9ef",
        boxShadow: "0 20px 45px -30px rgba(9, 11, 40, 0.35)",
      }}
    >
      <CardContent sx={{ p: { xs: 2.25, sm: 4 } }}>
        <Typography
          variant="h4"
          sx={{
            fontWeight: 800,
            color: "#1a1a2e",
            mb: 3,
            fontSize: { xs: "2rem", sm: "2.2rem" },
          }}
        >
          <Box sx={{ display: "inline-flex", alignItems: "center", gap: 1.1 }}>
            <Landmark size={30} />
            New Payment
          </Box>
        </Typography>

        <Box component="form" onSubmit={handleSubmit}>
          <Box sx={{ display: "flex", flexDirection: "column", gap: 2.5 }}>
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "1fr", sm: "1fr 130px" },
                gap: 1.5,
              }}
            >
              <TextField
                fullWidth
                label="Amount"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                error={Boolean(errors.amount)}
                helperText={errors.amount || " "}
                slotProps={{
                  input: {
                    startAdornment: (
                      <Box sx={{ mr: 1, display: "inline-flex", alignItems: "center", color: "#59608a" }}>
                        <Banknote size={16} />
                      </Box>
                    ),
                  },
                }}
              />

              <FormControl sx={{ minWidth: 130 }}>
                <InputLabel id="currency-label">Currency</InputLabel>
                <Select
                  labelId="currency-label"
                  value={currency}
                  label="Currency"
                  onChange={(e) => setCurrency(e.target.value)}
                >
                  <MenuItem value="USD">USD</MenuItem>
                  <MenuItem value="EUR">EUR</MenuItem>
                  <MenuItem value="INR">INR</MenuItem>
                </Select>
              </FormControl>
            </Box>

            <TextField
              fullWidth
              label="Card Number"
              value={cardNumber}
              onChange={(e) =>
                setCardNumber(e.target.value.replace(/[^0-9]/g, ""))
              }
              placeholder="1234567812345678"
              error={Boolean(errors.card)}
              helperText={errors.card || " "}
              slotProps={{
                htmlInput: { maxLength: 16 },
                input: {
                  startAdornment: (
                    <Box sx={{ mr: 1, display: "inline-flex", alignItems: "center", color: "#59608a" }}>
                      <CreditCard size={16} />
                    </Box>
                  ),
                },
              }}
            />

            <Button
              type="submit"
              disabled={loading}
              variant="contained"
              size="medium"
              sx={{
                mt: 1,
                py: { xs: 1.2, sm: 1.5 },
                fontSize: { xs: 18, sm: 22 },
                fontWeight: 800,
                letterSpacing: 0.3,
                textTransform: "none",
                background: "#1a1a2e",
                "&:hover": { background: "#0f1030" },
                borderRadius: 3,
              }}
            >
              {loading ? (
                <Box
                  sx={{ display: "inline-flex", gap: 1, alignItems: "center" }}
                >
                  <CircularProgress size={20} sx={{ color: "#fff" }} />
                  <span>Processing...</span>
                </Box>
              ) : (
                <Box sx={{ display: "inline-flex", gap: 1, alignItems: "center" }}>
                  <Landmark size={20} />
                  Pay
                </Box>
              )}
            </Button>
          </Box>
        </Box>

        {lastStatus && (
          <Box sx={{ mt: 2 }}>
            {lastStatus === "pending" ? (
              <Alert severity="warning" variant="outlined">
                <Box sx={{ display: "inline-flex", alignItems: "center", gap: 1 }}>
                  <CircleDotDashed size={16} />
                  Status: pending
                </Box>
              </Alert>
            ) : (
              <Chip
                label={
                  <Box sx={{ display: "inline-flex", alignItems: "center", gap: 0.8 }}>
                    {lastStatus === "success" ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
                    {`Status: ${lastStatus}`}
                  </Box>
                }
                sx={{
                  color: "#fff",
                  textTransform: "uppercase",
                  fontWeight: 800,
                  backgroundColor:
                    lastStatus === "success" ? "#22c55e" : "#ef4444",
                }}
              />
            )}
          </Box>
        )}
      </CardContent>

      <Dialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle sx={{ fontWeight: 800 }}>Confirm Payment</DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ mb: 1.5 }}>
            Please confirm before processing this transaction.
          </DialogContentText>
          <Box sx={{ fontSize: 14, color: "#2d3354", display: "grid", gap: 0.5 }}>
            <span>Amount: {amount}</span>
            <span>Currency: {currency}</span>
            <span>Card: **** {cardNumber.slice(-4)}</span>
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setConfirmOpen(false)} disabled={loading}>
            Cancel
          </Button>
          <Button
            onClick={handleConfirmPayment}
            variant="contained"
            disabled={loading}
            sx={{ background: "#1a1a2e", "&:hover": { background: "#0f1030" } }}
          >
            Confirm & Pay
          </Button>
        </DialogActions>
      </Dialog>
    </Card>
  );
}
