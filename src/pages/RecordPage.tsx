import { useEffect, useMemo, useState, useRef } from 'react';
import type { Category, Transaction, TransactionType } from '../types';
import { addTransaction, getAllCategories, getSettings } from '../db';
import { currencySymbol, newId, todayISO } from '../utils';
import { categoryTint } from '../data/categoryTint';

const KEYS = ['7', '8', '9', '4', '5', '6', '1', '2', '3', '.', '0', '⌫'];

export default function RecordPage({
  onSaved,
  onNavigate,
}: {
  onSaved: () => void;
  onNavigate: () => void;
}) {
  const [type, setType] = useState<TransactionType>('expense');
  const [amount, setAmount] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);
  const [currency, setCurrency] = useState('TWD');
  const [currencies, setCurrencies] = useState<string[]>(['TWD']);
  const [date, setDate] = useState(todayISO());
  const [note, setNote] = useState('');
  const [receiptImage, setReceiptImage] = useState<string | undefined>();
  const [pendingCategory, setPendingCategory] = useState<Category | null>(null);
  const [lastSaved, setLastSaved] = useState<Transaction | null>(null);
  const [lastCategory, setLastCategory] = useState<Category | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    (async () => {
      const [cats, settings] = await Promise.all([getAllCategories(), getSettings()]);
      setCategories(cats);
      setCurrencies(settings.currencies.length ? settings.currencies : ['TWD']);
      setCurrency(settings.defaultCurrency);
    })();
  }, []);

  const visibleCategories = useMemo(
    () => categories.filter((c) => c.type === type),
    [categories, type]
  );

  function pressKey(k: string) {
    if (k === '⌫') {
      setAmount((a) => a.slice(0, -1));
      return;
    }
    if (k === '.' && amount.includes('.')) return;
    if (amount.replace('.', '').length >= 9) return;
    setAmount((a) => (a === '0' ? (k === '.' ? '0.' : k) : a + k));
  }

  async function confirmSave() {
    if (!pendingCategory) return;
    const numericAmount = parseFloat(amount);
    if (!numericAmount || numericAmount <= 0) return;

    const t: Transaction = {
      id: newId(),
      type,
      amount: numericAmount,
      currency,
      categoryId: pendingCategory.id,
      date,
      note,
      receiptImage,
      createdAt: Date.now(),
    };
    await addTransaction(t);
    onSaved();

    setLastSaved(t);
    setLastCategory(pendingCategory);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setLastSaved(null), 3000);

    setPendingCategory(null);
    setAmount('');
    setDate(todayISO());
    setNote('');
    setReceiptImage(undefined);
  }

  function onPhotoChosen(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setReceiptImage(reader.result as string);
    reader.readAsDataURL(file);
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', position: 'relative' }}>
      <div style={{ display: 'flex', padding: '12px 16px 0', gap: 8 }}>
        <button
          onClick={() => setType('expense')}
          style={segStyle(type === 'expense', 'var(--expense)')}
        >
          支出
        </button>
        <button
          onClick={() => setType('income')}
          style={segStyle(type === 'income', 'var(--income)')}
        >
          收入
        </button>
        <div style={{ flex: 1 }} />
        <select
          value={currency}
          onChange={(e) => setCurrency(e.target.value)}
          style={{
            border: 'none',
            background: 'var(--surface)',
            borderRadius: 8,
            padding: '0 8px',
            color: 'var(--text)',
          }}
        >
          {currencies.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      <div
        style={{
          textAlign: 'center',
          padding: '18px 16px',
          fontSize: 44,
          fontWeight: 600,
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        {currencySymbol(currency)}
        {amount || '0'}
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: 8,
          padding: '12px 16px',
          overflowY: 'auto',
        }}
      >
        {visibleCategories.map((c) => (
          <button
            key={c.id}
            onClick={() => setPendingCategory(c)}
            disabled={!amount || parseFloat(amount) <= 0}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 6,
              padding: '4px 4px 6px',
              background: 'none',
              border: 'none',
              opacity: !amount || parseFloat(amount) <= 0 ? 0.4 : 1,
            }}
          >
            <span
              style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                background: categoryTint(c.id),
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 20,
              }}
            >
              {c.icon}
            </span>
            <span style={{ fontSize: 12, color: 'var(--text)' }}>{c.name}</span>
          </button>
        ))}
      </div>

      <div style={{ flex: 1 }} />

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: 1,
          background: 'var(--border)',
          borderTop: '1px solid var(--border)',
        }}
      >
        {KEYS.map((k) => (
          <button
            key={k}
            onClick={() => pressKey(k)}
            style={{
              background: 'var(--surface)',
              border: 'none',
              padding: '18px 0',
              fontSize: 24,
              color: 'var(--text)',
            }}
          >
            {k}
          </button>
        ))}
      </div>

      {pendingCategory && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.5)',
            display: 'flex',
            alignItems: 'flex-end',
            zIndex: 10,
          }}
          onClick={() => setPendingCategory(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              background: 'var(--surface)',
              borderRadius: '20px 20px 0 0',
              padding: 20,
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
              <span
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  background: categoryTint(pendingCategory.id),
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 18,
                }}
              >
                {pendingCategory.icon}
              </span>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 15, fontWeight: 600 }}>{pendingCategory.name}</div>
                <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                  {type === 'expense' ? '支出' : '收入'}
                </div>
              </div>
              <div style={{ fontSize: 20, fontWeight: 700 }}>
                {currencySymbol(currency)}
                {amount}
              </div>
            </div>

            <label style={{ fontSize: 12, color: 'var(--text-secondary)' }}>日期</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              style={inputStyle}
            />

            <label style={{ fontSize: 12, color: 'var(--text-secondary)' }}>備註</label>
            <input
              type="text"
              placeholder="輸入備註（選填）"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              style={inputStyle}
            />

            <label style={{ fontSize: 12, color: 'var(--text-secondary)' }}>收據照片</label>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <button
                onClick={() => fileInputRef.current?.click()}
                style={{ ...inputStyle, flex: 1 }}
              >
                🧾 {receiptImage ? '已選擇收據照片' : '附加收據照片'}
              </button>
              {receiptImage && (
                <button onClick={() => setReceiptImage(undefined)} style={{ ...inputStyle, width: 'auto' }}>
                  ✕
                </button>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={onPhotoChosen}
                style={{ display: 'none' }}
              />
            </div>

            <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
              <button
                onClick={() => setPendingCategory(null)}
                style={{ ...inputStyle, flex: 1, padding: '12px 0', fontSize: 15 }}
              >
                取消
              </button>
              <button
                onClick={confirmSave}
                style={{
                  ...inputStyle,
                  flex: 1,
                  padding: '12px 0',
                  fontSize: 15,
                  fontWeight: 700,
                  background: 'var(--accent)',
                  color: '#fff',
                  border: 'none',
                }}
              >
                確認記帳
              </button>
            </div>
          </div>
        </div>
      )}

      {lastSaved && lastCategory && (
        <div
          style={{
            position: 'absolute',
            bottom: 70,
            left: 16,
            right: 16,
            background: 'var(--text)',
            color: 'var(--bg)',
            borderRadius: 12,
            padding: '10px 14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: 14,
          }}
        >
          <span>
            已記錄 {lastCategory.icon} {lastCategory.name} {currencySymbol(lastSaved.currency)}
            {lastSaved.amount}
          </span>
          <button
            onClick={onNavigate}
            style={{ background: 'none', border: 'none', color: 'var(--bg)', fontWeight: 600 }}
          >
            查看列表
          </button>
        </div>
      )}
    </div>
  );
}

function segStyle(active: boolean, color: string): React.CSSProperties {
  return {
    padding: '6px 16px',
    borderRadius: 20,
    border: 'none',
    background: active ? color : 'var(--surface)',
    color: active ? '#fff' : 'var(--text-secondary)',
    fontSize: 14,
    fontWeight: 600,
  };
}

const inputStyle: React.CSSProperties = {
  border: '1px solid var(--border)',
  borderRadius: 8,
  padding: '8px 10px',
  background: 'var(--bg)',
  color: 'var(--text)',
  fontSize: 14,
};
