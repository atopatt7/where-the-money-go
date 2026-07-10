import type { RecurringRule, Transaction } from './types';
import { getDB } from './db';
import { newId, todayISO } from './utils';

function advance(dateISO: string, rule: RecurringRule): string {
  const d = new Date(dateISO + 'T00:00:00');
  if (rule.period === 'weekly') {
    d.setDate(d.getDate() + 7);
  } else {
    d.setMonth(d.getMonth() + 1);
    if (rule.dayOfMonth) {
      const lastDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
      d.setDate(Math.min(rule.dayOfMonth, lastDay));
    }
  }
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Generates any transactions that are due (or overdue) for active recurring rules, up to today.
 * Runs as a single IndexedDB transaction across both stores so concurrent calls (e.g. React
 * StrictMode's double effect-invoke, or the PWA open in two tabs) are serialized by the browser
 * instead of racing on a stale read of nextDueDate and double-generating transactions.
 */
export async function processRecurringRules(): Promise<number> {
  const db = await getDB();
  const today = todayISO();
  let generated = 0;

  const tx = db.transaction(['recurringRules', 'transactions'], 'readwrite');
  const rules = await tx.objectStore('recurringRules').getAll();

  for (const rule of rules) {
    if (!rule.active) continue;
    let due = rule.nextDueDate;
    let safety = 0;
    while (due <= today && safety < 500) {
      const t: Transaction = {
        id: newId(),
        type: rule.type,
        amount: rule.amount,
        currency: rule.currency,
        categoryId: rule.categoryId,
        date: due,
        note: rule.note,
        recurringRuleId: rule.id,
        createdAt: Date.now(),
      };
      await tx.objectStore('transactions').put(t);
      generated++;
      due = advance(due, rule);
      safety++;
    }
    if (due !== rule.nextDueDate) {
      await tx.objectStore('recurringRules').put({ ...rule, nextDueDate: due });
    }
  }
  await tx.done;
  return generated;
}
