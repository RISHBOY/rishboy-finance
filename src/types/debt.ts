
export type DebtDirection = 'receivable' | 'payable';

export type DebtStatus =
  | 'pending'
  | 'partial'
  | 'overdue'
  | 'settled';

export type DebtRecord = {
  id: string;
  personName: string;
  direction: DebtDirection;
  originalAmountMinor: number;
  dueDate: string;
  dateCreated: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
};

export type DebtPayment = {
  id: string;
  debtId: string;
  amountMinor: number;
  paymentDate: string;
  notes: string;
  createdAt: string;
};

export type SavingsGoal = {
  id: string;
  name: string;
  targetMinor: number;
  targetDate: string;
  notes: string;
  createdAt: string;
};

export type SavingsTransaction = {
  id: string;
  goalId: string;
  type: 'deposit' | 'withdrawal';
  amountMinor: number;
  date: string;
  notes: string;
};
