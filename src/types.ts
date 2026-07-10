export type TransactionType = 'expense' | 'income';

export interface Category {
  id: string;
  name: string;
  icon: string;
  type: TransactionType;
  isCustom: boolean;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  currency: string;
  categoryId: string;
  date: string; // ISO date string (yyyy-mm-dd)
  note: string;
  receiptImage?: string; // base64 data URL
  recurringRuleId?: string;
  createdAt: number;
}

export type RecurrencePeriod = 'monthly' | 'weekly';

export interface RecurringRule {
  id: string;
  type: TransactionType;
  amount: number;
  currency: string;
  categoryId: string;
  note: string;
  period: RecurrencePeriod;
  dayOfMonth?: number; // for monthly
  weekday?: number; // 0-6 for weekly
  nextDueDate: string; // ISO date string
  active: boolean;
}

export interface Budget {
  id: string;
  categoryId?: string; // undefined = overall budget
  amount: number;
  currency: string;
  period: 'monthly';
}

export interface AppSettings {
  id: 'settings';
  defaultCurrency: string;
  currencies: string[];
}
