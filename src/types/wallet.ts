
export type WalletType =
  | 'cash'
  | 'bank'
  | 'ewallet'
  | 'other';

export interface Wallet {
  id: string;
  name: string;
  type: WalletType;
  openingBalanceMinor: number;
  createdAt: string;
  updatedAt: string;
}

export interface WalletTransfer {
  id: string;
  fromWalletId: string;
  toWalletId: string;
  amountMinor: number;
  date: string;
  note?: string;
  createdAt: string;
}
