import { useEffect, useMemo, useState } from 'react';
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts';
import type { Category, Transaction } from '../types';
import { getAllCategories, getAllTransactions } from '../db';
import { currencySymbol, formatMonthLabel } from '../utils';

const COLORS = ['#ff6b4a', '#4a90ff', '#2fa84f', '#ffb84a', '#a04aff', '#ff4a8d', '#4ad2ff', '#c2c24a'];

export default function StatsPage({ refreshKey }: { refreshKey: number }) {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [monthOffset, setMonthOffset] = useState(0);

  useEffect(() => {
    (async () => {
      const [txs, cats] = await Promise.all([getAllTransactions(), getAllCategories()]);
      setTransactions(txs);
      setCategories(cats);
    })();
  }, [refreshKey]);

  const categoryMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const targetMonth = useMemo(() => {
    const d = new Date();
    d.setDate(1);
    d.setMonth(d.getMonth() + monthOffset);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  }, [monthOffset]);

  const monthTx = useMemo(
    () => transactions.filter((t) => t.date.startsWith(targetMonth)),
    [transactions, targetMonth]
  );

  const currencies = useMemo(
    () => Array.from(new Set(monthTx.map((t) => t.currency))).sort(),
    [monthTx]
  );

  const last6Months = useMemo(() => {
    const months: string[] = [];
    const d = new Date();
    d.setDate(1);
    d.setMonth(d.getMonth() + monthOffset);
    for (let i = 5; i >= 0; i--) {
      const dd = new Date(d);
      dd.setMonth(dd.getMonth() - i);
      months.push(`${dd.getFullYear()}-${String(dd.getMonth() + 1).padStart(2, '0')}`);
    }
    return months;
  }, [monthOffset]);

  return (
    <div style={{ padding: '12px 16px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16, marginBottom: 16 }}>
        <button onClick={() => setMonthOffset((m) => m - 1)} style={navBtn}>◀</button>
        <span style={{ fontSize: 16, fontWeight: 600 }}>{formatMonthLabel(targetMonth + '-01')}</span>
        <button onClick={() => setMonthOffset((m) => m + 1)} style={navBtn}>▶</button>
      </div>

      {currencies.length === 0 && (
        <p style={{ textAlign: 'center', color: 'var(--text-secondary)', marginTop: 40 }}>
          這個月還沒有記錄
        </p>
      )}

      {currencies.map((currency) => {
        const txs = monthTx.filter((t) => t.currency === currency);
        const expenseTotal = txs.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
        const incomeTotal = txs.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);

        const byCategory = new Map<string, number>();
        for (const t of txs.filter((t) => t.type === 'expense')) {
          byCategory.set(t.categoryId, (byCategory.get(t.categoryId) ?? 0) + t.amount);
        }
        const pieData = Array.from(byCategory.entries())
          .map(([categoryId, value]) => ({
            name: categoryMap.get(categoryId)?.name ?? '未分類',
            icon: categoryMap.get(categoryId)?.icon ?? '❓',
            value,
          }))
          .sort((a, b) => b.value - a.value);

        const trendData = last6Months.map((m) => {
          const total = transactions
            .filter((t) => t.currency === currency && t.type === 'expense' && t.date.startsWith(m))
            .reduce((s, t) => s + t.amount, 0);
          return { month: m.slice(5), total };
        });

        return (
          <div key={currency} style={{ marginBottom: 28 }}>
            <h3 style={{ fontSize: 15, margin: '0 0 8px' }}>{currency}</h3>
            <div style={{ display: 'flex', gap: 12, marginBottom: 8, fontSize: 13 }}>
              <span style={{ color: 'var(--expense)' }}>
                支出 {currencySymbol(currency)}{expenseTotal.toLocaleString()}
              </span>
              <span style={{ color: 'var(--income)' }}>
                收入 {currencySymbol(currency)}{incomeTotal.toLocaleString()}
              </span>
            </div>

            {pieData.length > 0 ? (
              <div style={{ height: 220 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={50}
                      outerRadius={80}
                      paddingAngle={2}
                    >
                      {pieData.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        background: 'var(--surface)',
                        border: '1px solid var(--border)',
                        borderRadius: 8,
                      }}
                      labelStyle={{ color: 'var(--text)' }}
                      itemStyle={{ color: 'var(--text)' }}
                      formatter={(value, name) => [
                        `${currencySymbol(currency)}${Number(value).toLocaleString()}`,
                        String(name),
                      ]}
                    />
                    <Legend wrapperStyle={{ color: 'var(--text)', fontSize: 12 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p style={{ color: 'var(--text-secondary)', fontSize: 13 }}>本月無支出分類資料</p>
            )}

            <h4 style={{ fontSize: 13, color: 'var(--text-secondary)', margin: '12px 0 4px' }}>
              近 6 個月支出趨勢
            </h4>
            <div style={{ height: 160 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={trendData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
                  <YAxis tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
                  <Tooltip
                    contentStyle={{
                      background: 'var(--surface)',
                      border: '1px solid var(--border)',
                      borderRadius: 8,
                    }}
                    labelStyle={{ color: 'var(--text)' }}
                    itemStyle={{ color: 'var(--text)' }}
                    formatter={(value) => `${currencySymbol(currency)}${Number(value).toLocaleString()}`}
                  />
                  <Bar dataKey="total" fill="var(--accent)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        );
      })}
    </div>
  );
}

const navBtn: React.CSSProperties = {
  background: 'var(--surface)',
  border: '1px solid var(--border)',
  borderRadius: 8,
  padding: '4px 12px',
  fontSize: 14,
};
