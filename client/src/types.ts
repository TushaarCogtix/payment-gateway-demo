export interface Transaction {
  id: string;
  amount: string;
  currency: string;
  card_number: string;
  status: 'pending' | 'success' | 'failed';
  created_at: string;
  duplicate?: boolean;
}