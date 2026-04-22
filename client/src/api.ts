import axios from 'axios';

const BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000';

export const submitPayment = (data: { amount: string; currency: string; cardNumber: string }) =>
  axios.post(`${BASE}/pay`, data).then((r) => r.data);

export const fetchTransactions = () =>
  axios.get(`${BASE}/transactions`).then((r) => r.data);