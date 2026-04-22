import { useEffect, useState } from 'react';
import { Toaster } from 'react-hot-toast';
import { Box, Container, CssBaseline, ThemeProvider, Typography, createTheme } from '@mui/material';
import { CreditCard } from 'lucide-react';
import { PaymentForm } from './components/PaymentForm';
import { TransactionList } from './components/TransactionList';
import { fetchTransactions } from './api';
import type { Transaction } from './types';
import './App.css';

const theme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: '#1a1a2e' },
    success: { main: '#22c55e' },
    warning: { main: '#f59e0b' },
    error: { main: '#ef4444' },
    background: {
      default: '#f4f6fb',
      paper: '#ffffff',
    },
  },
  typography: {
    fontFamily: '"Manrope", "Segoe UI", sans-serif',
  },
});

function App() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);

  const loadTransactions = () => {
    fetchTransactions()
      .then(setTransactions)
      .catch(err => console.error(err));
  };

  useEffect(() => {
    loadTransactions();
  }, []);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Toaster position="top-right" />

      <Box
        sx={{
          minHeight: '100vh',
          background: 'linear-gradient(180deg, #f4f6fb 0%, #edf0f7 100%)',
        }}
      >
        <Box sx={{ backgroundColor: '#1a1a2e', py: 2.5, boxShadow: '0 8px 28px -16px rgba(12, 16, 58, 0.9)' }}>
          <Container maxWidth="xl" sx={{ px: { xs: 2, sm: 3 } }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
              <CreditCard size={28} color="#ffffff" />
              <Typography
                variant="h4"
                sx={{
                  color: '#fff',
                  fontWeight: 800,
                  letterSpacing: 0.2,
                  lineHeight: 1.15,
                  fontSize: { xs: '2.1rem', sm: '2.5rem' },
                }}
              >
                Payment Gateway
              </Typography>
            </Box>
          </Container>
        </Box>

        <Container maxWidth="xl" sx={{ py: { xs: 2, md: 6 }, px: { xs: 2, sm: 3 } }}>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: '5fr 7fr' },
              gap: 3.5,
              alignItems: 'start',
            }}
          >
            <Box>
              <PaymentForm onPaymentDone={loadTransactions} />
            </Box>

            <Box>
              <TransactionList transactions={transactions} />
            </Box>
          </Box>
        </Container>
      </Box>
    </ThemeProvider>
  );
}

export default App;