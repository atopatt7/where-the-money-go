import { useEffect, useRef, useState } from 'react';
import type { Category, RecurringRule, TransactionType } from '../types';
import {
  addCategory,
  deleteCategory,
  getAllCategories,
  addRecurringRule,
  updateRecurringRule,
  deleteRecurringRule,
  getAllRecurringRules,
  getSettings,
  putSettings,
  exportAllData,
  importAllData,
  type ExportBundle,
} from '../db';
import { newId, todayISO } from '../utils';

export default function SettingsPage({ onChanged }: { onChanged: () => void }) {
  return (
    <div style={{ padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: 24 }}>
      <CategorySection onChanged={onChanged} />
      <RecurringSection onChanged={onChanged} />
      <CurrencySection />
      <BackupSection onChanged={onChanged} />
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h3 style={{ fontSize: 15, margin: '0 0 8px' }}>{children}</h3>;
}

const rowStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  background: 'var(--surface)',
  border: '1px solid var(--border)',
  borderRadius: 10,
  padding: '8px 10px',
  marginBottom: 6,
};

const inputStyle: React.CSSProperties = {
  border: '1px solid var(--border)',
  borderRadius: 8,
  padding: '8px 10px',
  background: 'var(--bg)',
  color: 'var(--text)',
  fontSize: 14,
};

const buttonStyle: React.CSSProperties = {
  ...inputStyle,
  background: 'var(--accent)',
  color: '#fff',
  border: 'none',
};

function CategorySection({ onChanged }: { onChanged: () => void }) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [type, setType] = useState<TransactionType>('expense');
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('🏷️');

  async function refresh() {
    setCategories(await getAllCategories());
  }

  useEffect(() => {
    refresh();
  }, []);

  async function handleAdd() {
    if (!name.trim()) return;
    await addCategory({ id: newId(), name: name.trim(), icon: icon || '🏷️', type, isCustom: true });
    setName('');
    setIcon('🏷️');
    await refresh();
    onChanged();
  }

  async function handleDelete(id: string) {
    await deleteCategory(id);
    await refresh();
    onChanged();
  }

  return (
    <div>
      <SectionTitle>分類管理</SectionTitle>
      <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
        <button
          onClick={() => setType('expense')}
          style={{ ...inputStyle, flex: 1, background: type === 'expense' ? 'var(--expense)' : 'var(--surface)', color: type === 'expense' ? '#fff' : 'var(--text)' }}
        >
          支出分類
        </button>
        <button
          onClick={() => setType('income')}
          style={{ ...inputStyle, flex: 1, background: type === 'income' ? 'var(--income)' : 'var(--surface)', color: type === 'income' ? '#fff' : 'var(--text)' }}
        >
          收入分類
        </button>
      </div>
      {categories
        .filter((c) => c.type === type)
        .map((c) => (
          <div key={c.id} style={rowStyle}>
            <span style={{ fontSize: 20 }}>{c.icon}</span>
            <span style={{ flex: 1 }}>{c.name}</span>
            <button onClick={() => handleDelete(c.id)} style={{ ...inputStyle, padding: '4px 10px' }}>
              刪除
            </button>
          </div>
        ))}
      <div style={{ display: 'flex', gap: 8 }}>
        <input
          value={icon}
          onChange={(e) => setIcon(e.target.value)}
          style={{ ...inputStyle, width: 48, textAlign: 'center' }}
          maxLength={2}
        />
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="新分類名稱"
          style={{ ...inputStyle, flex: 1 }}
        />
        <button onClick={handleAdd} style={buttonStyle}>
          新增
        </button>
      </div>
    </div>
  );
}

function RecurringSection({ onChanged }: { onChanged: () => void }) {
  const [rules, setRules] = useState<RecurringRule[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [type, setType] = useState<TransactionType>('expense');
  const [amount, setAmount] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [period, setPeriod] = useState<'monthly' | 'weekly'>('monthly');
  const [note, setNote] = useState('');
  const [nextDueDate, setNextDueDate] = useState(todayISO());

  async function refresh() {
    const [r, c] = await Promise.all([getAllRecurringRules(), getAllCategories()]);
    setRules(r);
    setCategories(c);
    if (!categoryId && c.length) setCategoryId(c.find((x) => x.type === type)?.id ?? '');
  }

  useEffect(() => {
    refresh();
  }, []);

  async function handleAdd() {
    const numericAmount = parseFloat(amount);
    if (!numericAmount || !categoryId) return;
    const settings = await getSettings();
    await addRecurringRule({
      id: newId(),
      type,
      amount: numericAmount,
      currency: settings.defaultCurrency,
      categoryId,
      note,
      period,
      dayOfMonth: period === 'monthly' ? new Date(nextDueDate).getDate() : undefined,
      nextDueDate,
      active: true,
    });
    setAmount('');
    setNote('');
    setShowForm(false);
    await refresh();
    onChanged();
  }

  async function toggleActive(r: RecurringRule) {
    await updateRecurringRule({ ...r, active: !r.active });
    await refresh();
  }

  async function handleDelete(id: string) {
    await deleteRecurringRule(id);
    await refresh();
    onChanged();
  }

  const categoryMap = new Map(categories.map((c) => [c.id, c]));

  return (
    <div>
      <SectionTitle>定期交易</SectionTitle>
      {rules.map((r) => (
        <div key={r.id} style={rowStyle}>
          <span style={{ fontSize: 20 }}>{categoryMap.get(r.categoryId)?.icon ?? '❓'}</span>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 13 }}>
              {categoryMap.get(r.categoryId)?.name ?? '未分類'} · {r.amount} {r.currency}
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
              每{r.period === 'monthly' ? '月' : '週'} · 下次 {r.nextDueDate}
            </div>
          </div>
          <button onClick={() => toggleActive(r)} style={{ ...inputStyle, padding: '4px 10px' }}>
            {r.active ? '暫停' : '啟用'}
          </button>
          <button onClick={() => handleDelete(r.id)} style={{ ...inputStyle, padding: '4px 10px' }}>
            刪除
          </button>
        </div>
      ))}

      {!showForm ? (
        <button onClick={() => setShowForm(true)} style={buttonStyle}>
          + 新增定期交易
        </button>
      ) : (
        <div style={{ ...rowStyle, flexDirection: 'column', alignItems: 'stretch' }}>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              onClick={() => setType('expense')}
              style={{ ...inputStyle, flex: 1, background: type === 'expense' ? 'var(--expense)' : 'var(--bg)', color: type === 'expense' ? '#fff' : 'var(--text)' }}
            >
              支出
            </button>
            <button
              onClick={() => setType('income')}
              style={{ ...inputStyle, flex: 1, background: type === 'income' ? 'var(--income)' : 'var(--bg)', color: type === 'income' ? '#fff' : 'var(--text)' }}
            >
              收入
            </button>
          </div>
          <input
            type="number"
            placeholder="金額"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            style={inputStyle}
          />
          <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} style={inputStyle}>
            {categories
              .filter((c) => c.type === type)
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {c.icon} {c.name}
                </option>
              ))}
          </select>
          <select value={period} onChange={(e) => setPeriod(e.target.value as 'monthly' | 'weekly')} style={inputStyle}>
            <option value="monthly">每月</option>
            <option value="weekly">每週</option>
          </select>
          <div>
            <label style={{ fontSize: 12, color: 'var(--text-secondary)' }}>下次執行日期</label>
            <input
              type="date"
              value={nextDueDate}
              onChange={(e) => setNextDueDate(e.target.value)}
              style={{ ...inputStyle, width: '100%' }}
            />
          </div>
          <input
            placeholder="備註"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            style={inputStyle}
          />
          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={handleAdd} style={{ ...buttonStyle, flex: 1 }}>
              儲存
            </button>
            <button onClick={() => setShowForm(false)} style={inputStyle}>
              取消
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function CurrencySection() {
  const [currencies, setCurrencies] = useState<string[]>([]);
  const [defaultCurrency, setDefaultCurrency] = useState('TWD');
  const [newCurrency, setNewCurrency] = useState('');

  useEffect(() => {
    (async () => {
      const s = await getSettings();
      setCurrencies(s.currencies);
      setDefaultCurrency(s.defaultCurrency);
    })();
  }, []);

  async function persist(next: { currencies: string[]; defaultCurrency: string }) {
    await putSettings({ id: 'settings', ...next });
  }

  async function handleAddCurrency() {
    const code = newCurrency.trim().toUpperCase();
    if (!code || currencies.includes(code)) return;
    const next = [...currencies, code];
    setCurrencies(next);
    setNewCurrency('');
    await persist({ currencies: next, defaultCurrency });
  }

  async function handleRemoveCurrency(code: string) {
    if (code === defaultCurrency) return;
    const next = currencies.filter((c) => c !== code);
    setCurrencies(next);
    await persist({ currencies: next, defaultCurrency });
  }

  async function handleSetDefault(code: string) {
    setDefaultCurrency(code);
    await persist({ currencies, defaultCurrency: code });
  }

  return (
    <div>
      <SectionTitle>幣別設定</SectionTitle>
      {currencies.map((c) => (
        <div key={c} style={rowStyle}>
          <span style={{ flex: 1 }}>
            {c} {c === defaultCurrency && '（預設）'}
          </span>
          {c !== defaultCurrency && (
            <>
              <button onClick={() => handleSetDefault(c)} style={{ ...inputStyle, padding: '4px 10px' }}>
                設為預設
              </button>
              <button onClick={() => handleRemoveCurrency(c)} style={{ ...inputStyle, padding: '4px 10px' }}>
                刪除
              </button>
            </>
          )}
        </div>
      ))}
      <div style={{ display: 'flex', gap: 8 }}>
        <input
          value={newCurrency}
          onChange={(e) => setNewCurrency(e.target.value)}
          placeholder="例如 EUR"
          style={{ ...inputStyle, flex: 1 }}
        />
        <button onClick={handleAddCurrency} style={buttonStyle}>
          新增
        </button>
      </div>
    </div>
  );
}

function BackupSection({ onChanged }: { onChanged: () => void }) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState('');

  async function handleExport() {
    const bundle = await exportAllData();
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `where-the-money-go-backup-${bundle.exportedAt.slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleImportFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const bundle = JSON.parse(text) as ExportBundle;
      await importAllData(bundle);
      setMessage('匯入成功');
      onChanged();
    } catch {
      setMessage('匯入失敗，檔案格式不正確');
    } finally {
      e.target.value = '';
      window.setTimeout(() => setMessage(''), 3000);
    }
  }

  return (
    <div>
      <SectionTitle>資料備份</SectionTitle>
      <div style={{ display: 'flex', gap: 8 }}>
        <button onClick={handleExport} style={{ ...buttonStyle, flex: 1 }}>
          匯出 JSON
        </button>
        <button onClick={() => fileInputRef.current?.click()} style={{ ...inputStyle, flex: 1 }}>
          匯入 JSON
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="application/json"
          onChange={handleImportFile}
          style={{ display: 'none' }}
        />
      </div>
      {message && <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 6 }}>{message}</p>}
      <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 8 }}>
        資料只存在這台裝置的瀏覽器裡，換手機或清除瀏覽器資料前，記得先匯出備份。
      </p>
    </div>
  );
}
