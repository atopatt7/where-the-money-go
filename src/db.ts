import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { Transaction, Category, RecurringRule, Budget, AppSettings } from './types';
import { DEFAULT_CATEGORIES } from './data/defaultCategories';

interface MoneyDB extends DBSchema {
  transactions: {
    key: string;
    value: Transaction;
    indexes: { 'by-date': string };
  };
  categories: {
    key: string;
    value: Category;
  };
  recurringRules: {
    key: string;
    value: RecurringRule;
  };
  budgets: {
    key: string;
    value: Budget;
  };
  settings: {
    key: string;
    value: AppSettings;
  };
}

const DB_NAME = 'where-the-money-go';
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<MoneyDB>> | null = null;

export function getDB() {
  if (!dbPromise) {
    dbPromise = openDB<MoneyDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        const txStore = db.createObjectStore('transactions', { keyPath: 'id' });
        txStore.createIndex('by-date', 'date');
        db.createObjectStore('categories', { keyPath: 'id' });
        db.createObjectStore('recurringRules', { keyPath: 'id' });
        db.createObjectStore('budgets', { keyPath: 'id' });
        db.createObjectStore('settings', { keyPath: 'id' });
      },
    });
  }
  return dbPromise;
}

export async function ensureSeeded() {
  const db = await getDB();
  const existing = await db.count('categories');
  if (existing === 0) {
    const tx = db.transaction('categories', 'readwrite');
    await Promise.all(DEFAULT_CATEGORIES.map((c) => tx.store.put(c)));
    await tx.done;
  }
  const settings = await db.get('settings', 'settings');
  if (!settings) {
    await db.put('settings', {
      id: 'settings',
      defaultCurrency: 'TWD',
      currencies: ['TWD', 'CNY', 'USD', 'JPY'],
    });
  }
}

// Transactions
export async function addTransaction(t: Transaction) {
  const db = await getDB();
  await db.put('transactions', t);
}

export async function updateTransaction(t: Transaction) {
  const db = await getDB();
  await db.put('transactions', t);
}

export async function deleteTransaction(id: string) {
  const db = await getDB();
  await db.delete('transactions', id);
}

export async function getAllTransactions(): Promise<Transaction[]> {
  const db = await getDB();
  const all = await db.getAll('transactions');
  return all.sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
}

// Categories
export async function getAllCategories(): Promise<Category[]> {
  const db = await getDB();
  return db.getAll('categories');
}

export async function addCategory(c: Category) {
  const db = await getDB();
  await db.put('categories', c);
}

export async function updateCategory(c: Category) {
  const db = await getDB();
  await db.put('categories', c);
}

export async function deleteCategory(id: string) {
  const db = await getDB();
  await db.delete('categories', id);
}

// Recurring rules
export async function getAllRecurringRules(): Promise<RecurringRule[]> {
  const db = await getDB();
  return db.getAll('recurringRules');
}

export async function addRecurringRule(r: RecurringRule) {
  const db = await getDB();
  await db.put('recurringRules', r);
}

export async function updateRecurringRule(r: RecurringRule) {
  const db = await getDB();
  await db.put('recurringRules', r);
}

export async function deleteRecurringRule(id: string) {
  const db = await getDB();
  await db.delete('recurringRules', id);
}

// Budgets
export async function getAllBudgets(): Promise<Budget[]> {
  const db = await getDB();
  return db.getAll('budgets');
}

export async function putBudget(b: Budget) {
  const db = await getDB();
  await db.put('budgets', b);
}

export async function deleteBudget(id: string) {
  const db = await getDB();
  await db.delete('budgets', id);
}

// Settings
export async function getSettings(): Promise<AppSettings> {
  const db = await getDB();
  const s = await db.get('settings', 'settings');
  return s ?? { id: 'settings', defaultCurrency: 'TWD', currencies: ['TWD'] };
}

export async function putSettings(s: AppSettings) {
  const db = await getDB();
  await db.put('settings', s);
}

// Export / Import
export interface ExportBundle {
  version: 1;
  exportedAt: string;
  transactions: Transaction[];
  categories: Category[];
  recurringRules: RecurringRule[];
  budgets: Budget[];
  settings: AppSettings;
}

export async function exportAllData(): Promise<ExportBundle> {
  const db = await getDB();
  const [transactions, categories, recurringRules, budgets, settings] = await Promise.all([
    db.getAll('transactions'),
    db.getAll('categories'),
    db.getAll('recurringRules'),
    db.getAll('budgets'),
    getSettings(),
  ]);
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    transactions,
    categories,
    recurringRules,
    budgets,
    settings,
  };
}

export async function importAllData(bundle: ExportBundle) {
  const db = await getDB();
  const tx = db.transaction(
    ['transactions', 'categories', 'recurringRules', 'budgets', 'settings'],
    'readwrite'
  );
  await Promise.all([
    ...bundle.transactions.map((t) => tx.objectStore('transactions').put(t)),
    ...bundle.categories.map((c) => tx.objectStore('categories').put(c)),
    ...bundle.recurringRules.map((r) => tx.objectStore('recurringRules').put(r)),
    ...bundle.budgets.map((b) => tx.objectStore('budgets').put(b)),
    tx.objectStore('settings').put(bundle.settings),
  ]);
  await tx.done;
}
