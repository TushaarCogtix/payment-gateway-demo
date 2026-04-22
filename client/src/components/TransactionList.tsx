import type { Transaction } from '../types';
import {
  Box,
  Card,
  CardContent,
  Chip,
  Divider,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { CalendarClock, History, WalletCards } from 'lucide-react';

interface Props {
  transactions: Transaction[];
}

export function TransactionList({ transactions }: Props) {
  if (!transactions.length) {
    return (
      <Card
        sx={{
          borderRadius: 4,
          border: '1px solid #e7e9ef',
          boxShadow: '0 20px 45px -30px rgba(9, 11, 40, 0.35)',
          width: '100%',
        }}
      >
        <CardContent>
          <Typography variant="h4" sx={{ fontWeight: 800, color: '#1a1a2e', mb: 2 }}>
            Recent Transactions
          </Typography>
          <Typography color="text.secondary">No transactions yet</Typography>
        </CardContent>
      </Card>
    );
  }

  const getStatusColor = (status: Transaction['status']) => {
    switch (status) {
      case 'success': return '#22c55e';
      case 'failed': return '#ef4444';
      case 'pending': return '#f59e0b';
      default: return '#ccc';
    }
  };

  return (
    <Card
      sx={{
        borderRadius: 4,
        border: '1px solid #e7e9ef',
        boxShadow: '0 20px 45px -30px rgba(9, 11, 40, 0.35)',
        width: '100%',
      }}
    >
      <CardContent sx={{ p: 3.5 }}>
        <Typography
          variant="h4"
          sx={{
            fontWeight: 800,
            color: '#1a1a2e',
            mb: 2.5,
            fontSize: { xs: '1.9rem', sm: '2.1rem' },
          }}
        >
          <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 1.1 }}>
            <History size={28} />
            Recent Transactions
          </Box>
        </Typography>

        <Box sx={{ display: { xs: 'none', md: 'block' } }}>
          <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell sx={{ fontWeight: 700 }}>Amount</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Currency</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Card</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Time</TableCell>
              </TableRow>
            </TableHead>

            <TableBody>
              {transactions.map((t) => (
                <TableRow key={t.id} hover>
                  <TableCell>{Number(t.amount).toFixed(2)}</TableCell>
                  <TableCell>{t.currency}</TableCell>
                  <TableCell>**** {t.card_number?.slice(-4) || '??'}</TableCell>
                  <TableCell>
                    <Chip
                      size="small"
                      label={t.status.toUpperCase()}
                      sx={{
                        color: '#fff',
                        fontWeight: 700,
                        backgroundColor: getStatusColor(t.status),
                      }}
                    />
                  </TableCell>
                  <TableCell>{new Date(t.created_at).toLocaleString()}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          </TableContainer>
        </Box>

        <Box sx={{ display: { xs: 'flex', md: 'none' }, flexDirection: 'column', gap: 1.25 }}>
          {transactions.map((t) => (
            <Card
              key={t.id}
              variant="outlined"
              sx={{ borderRadius: 3, borderColor: '#e3e7f0', boxShadow: 'none' }}
            >
              <CardContent sx={{ p: 2 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Typography sx={{ fontWeight: 800, color: '#1a1a2e' }}>
                    {Number(t.amount).toFixed(2)} {t.currency}
                  </Typography>

                  <Chip
                    size="small"
                    label={t.status.toUpperCase()}
                    sx={{
                      color: '#fff',
                      fontWeight: 700,
                      backgroundColor: getStatusColor(t.status),
                    }}
                  />
                </Box>

                <Divider sx={{ my: 1.2 }} />

                <Typography variant="body2" color="text.secondary">
                  <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.8 }}>
                    <WalletCards size={14} />
                    Card: **** {t.card_number?.slice(-4) || '??'}
                  </Box>
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                  <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.8 }}>
                    <CalendarClock size={14} />
                    Time: {new Date(t.created_at).toLocaleString()}
                  </Box>
                </Typography>
              </CardContent>
            </Card>
          ))}
        </Box>
      </CardContent>
    </Card>
  );
}