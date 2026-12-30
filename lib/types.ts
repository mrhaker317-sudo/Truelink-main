export type UserRole = 'USER' | 'ADMIN';
export type WithdrawalMethod = 'BKASH' | 'NAGAD' | 'USDT';
export type WithdrawalStatus = 'PENDING' | 'APPROVED' | 'PAID' | 'REJECTED';

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  balance: number;
  pendingBalance: number;
  totalEarned: number;
  referralCode: string;
  defaultMethod: WithdrawalMethod | null;
  defaultAccount: string | null;
  createdAt: string;
}

export interface ShortLink {
  id: string;
  shortCode: string;
  originalUrl: string;
  title: string | null;
  isActive: boolean;
  clickCount: number;
  validClickCount: number;
  totalEarnings: number;
  userId: string;
  createdAt: string;
  updatedAt: string;
}

export interface WithdrawalItem {
  id: string;
  userId: string;
  amount: number;
  method: WithdrawalMethod;
  accountInfo: string;
  status: WithdrawalStatus;
  transactionRef: string | null;
  adminNote: string | null;
  requestedAt: string;
  processedAt: string | null;
}

export interface CpmRateItem {
  id: string;
  countryCode: string;
  countryName: string;
  ratePer1000: number;
  isActive: boolean;
}

export interface DashboardSummary {
  totalLinks: number;
  activeLinks: number;
  totalClicks: number;
  validClicks: number;
  averageCpm: number;
  balance: number;
  pendingBalance: number;
  totalEarned: number;
  minimumWithdrawal: Record<WithdrawalMethod, number>;
}
