import { useEffect, useMemo, useState } from 'react';
import type { Category, Transaction, TransactionType } from '../types';
import { deleteTransaction, getAllCategories, getAllTransactions, updateTransaction } from '../db';
import { currencySymbol } from '../utils';
import { categoryTint } from '../data/categoryTint';

export default function ListPage({
  refreshKey,
  onChanged,
}: {
  refreshKey: number;
  onChanged: () => void;
}) {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [typeFilter, setTypeFilter] = useState<TransactionType | 'all'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [editingId, setEditingId] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const [txs, cats] = await Promise.all([getAllTransactions(), getAllCategories()]);
      setTransactions(txs);
      setCategories(cats);
    })();
  }, [refreshKey]);

  const categoryMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const filtered = useMemo(
    () =>
      transactions.filter(
        (t) =>
          (typeFilter === 'all' || t.type === typeFilter) &&
          (categoryFilter === 'all' || t.categoryId === categoryFilter)
      ),
    [transactions, typeFilter, categoryFilter]
  );

  const groups = useMemo(() => {
    const map = new Map<string, Transaction[]>();
    for (const t of filtered) {
      const arr = map.get(t.date) ?? [];
      arr.push(t);
      map.set(t.date, arr);
    }
    return Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [filtered]);

  async function handleDelete(id: string) {
    await deleteTransaction(id);
    setTransactions((ts) => ts.filter((t) => t.id !== id));
    setEditingId(null);
    onChanged();
  }

  async function handleSaveEdit(t: Transaction) {
    await updateTransaction(t);
    setTransactions((ts) => ts.map((x) => (x.id === t.id ? t : x)));
    setEditingId(null);
    onChanged();
  }

  return (
    <div style={{ padding: '12px 16px' }}>
      <div style={{ display: 'flex', gap: 8, marginBottom: 10, flexWrap: 'wrap' }}>
        {(['all', 'expense', 'income'] as const).map((tp) => (
          <button
            key={tp}
            onClick={() => setTypeFilter(tp)}
            style={{
              padding: '4px 12px',
              borderRadius: 16,
              border: '1px solid var(--border)',
              background: typeFilter === tp ? 'var(--accent)' : 'var(--surface)',
              color: typeFilter === tp ? '#fff' : 'var(--text)',
              fontSize: 13,
            }}
          >
            {tp === 'all' ? '全部' : tp === 'expense' ? '支出' : '收入'}
          </button>
        ))}
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          style={{
            marginLeft: 'auto',
            border: '1px solid var(--border)',
            borderRadius: 16,
            padding: '4px 8px',
            background: 'var(--surface)',
            color: 'var(--text)',
            fontSize: 13,
          }}
        >
          <option value="all">所有分類</option>
          {categories
            .filter((c) => typeFilter === 'all' || c.type === typeFilter)
            .map((c) => (
              <option key={c.id} value={c.id}>
                {c.icon} {c.name}
              </option>
            ))}
        </select>
      </div>

      {groups.length === 0 && (
        <p style={{ textAlign: 'center', color: 'var(--text-secondary)', marginTop: 40 }}>
          還沒有任何記錄
        </p>
      )}

      {groups.map(([date, txs]) => {
        const dayTotal = txs.reduce(
          (sum, t) => sum + (t.type === 'expense' ? -t.amount : t.amount),
          0
        );
        return (
          <div key={date} style={{ marginBottom: 14 }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                color: 'var(--text-secondary)',
                fontSize: 12,
                padding: '4px 2px',
              }}
            >
              <span>{date}</span>
              <span>{dayTotal >= 0 ? '+' : ''}{dayTotal.toLocaleString()}</span>
            </div>
            {txs.map((t) => {
              const cat = categoryMap.get(t.categoryId);
              const isEditing = editingId === t.id;
              return (
                <div key={t.id}>
                  <button
                    onClick={() => setEditingId(isEditing ? null : t.id)}
                    style={{
                      width: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      background: 'var(--surface)',
                      border: '1px solid var(--border)',
                      borderRadius: 10,
                      padding: '10px 12px',
                      marginBottom: 4,
                      textAlign: 'left',
                    }}
                  >
                    <span
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: 20,
                        background: categoryTint(t.categoryId),
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 18,
                        flexShrink: 0,
                      }}
                    >
                      {cat?.icon ?? '❓'}
                    </span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 14 }}>{cat?.name ?? '未分類'}</div>
                      {t.note && (
                        <div
                          style={{
                            fontSize: 12,
                            color: 'var(--text-secondary)',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {t.note}
                        </div>
                      )}
                    </div>
                    <span
                      style={{
                        color: t.type === 'expense' ? 'var(--expense)' : 'var(--income)',
                        fontWeight: 600,
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {t.type === 'expense' ? '-' : '+'}
                      {currencySymbol(t.currency)}
                      {t.amount}
                    </span>
                  </button>
                  {isEditing && (
                    <EditRow
                      transaction={t}
                      categories={categories}
                      onSave={handleSaveEdit}
                      onDelete={() => handleDelete(t.id)}
                      onCancel={() => setEditingId(null)}
                    />
                  )}
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

function EditRow({
  transaction,
  categories,
  onSave,
  onDelete,
  onCancel,
}: {
  transaction: Transaction;
  categories: Category[];
  onSave: (t: Transaction) => void;
  onDelete: () => void;
  onCancel: () => void;
}) {
  const [amount, setAmount] = useState(String(transaction.amount));
  const [categoryId, setCategoryId] = useState(transaction.categoryId);
  const [date, setDate] = useState(transaction.date);
  const [note, setNote] = useState(transaction.note);

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
        background: 'var(--surface)',
        border: '1px solid var(--border)',
        borderRadius: 10,
        padding: 10,
        marginBottom: 6,
      }}
    >
      <input
        type="number"
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
        style={inputStyle}
      />
      <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} style={inputStyle}>
        {categories
          .filter((c) => c.type === transaction.type)
          .map((c) => (
            <option key={c.id} value={c.id}>
              {c.icon} {c.name}
            </option>
          ))}
      </select>
      <input type="date" value={date} onChange={(e) => setDate(e.target.value)} style={inputStyle} />
      <input
        type="text"
        placeholder="備註"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        style={inputStyle}
      />
      {transaction.receiptImage && (
        <img
          src={transaction.receiptImage}
          alt="收據"
          style={{ maxWidth: '100%', borderRadius: 8 }}
        />
      )}
      <div style={{ display: 'flex', gap: 8 }}>
        <button
          onClick={() =>
            onSave({ ...transaction, amount: parseFloat(amount) || 0, categoryId, date, note })
          }
          style={{ ...inputStyle, flex: 1, background: 'var(--accent)', color: '#fff' }}
        >
          儲存
        </button>
        <button onClick={onDelete} style={{ ...inputStyle, background: 'var(--expense)', color: '#fff' }}>
          刪除
        </button>
        <button onClick={onCancel} style={inputStyle}>
          取消
        </button>
      </div>
    </div>
  );
}

const inputStyle: React.CSSProperties = {
  border: '1px solid var(--border)',
  borderRadius: 8,
  padding: '8px 10px',
  background: 'var(--bg)',
  color: 'var(--text)',
  fontSize: 14,
};
