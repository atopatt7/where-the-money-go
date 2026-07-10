import { useEffect, useState, useCallback } from 'react';
import { ensureSeeded } from './db';
import { processRecurringRules } from './recurring';
import RecordPage from './pages/RecordPage';
import ListPage from './pages/ListPage';
import StatsPage from './pages/StatsPage';
import SettingsPage from './pages/SettingsPage';

type Tab = 'record' | 'list' | 'stats' | 'settings';

const TABS: { key: Tab; label: string; icon: string }[] = [
  { key: 'record', label: '記帳', icon: '➕' },
  { key: 'list', label: '列表', icon: '📋' },
  { key: 'stats', label: '統計', icon: '📊' },
  { key: 'settings', label: '設定', icon: '⚙️' },
];

function App() {
  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState<Tab>('record');
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    (async () => {
      await ensureSeeded();
      await processRecurringRules();
      setReady(true);
    })();
  }, []);

  const bumpRefresh = useCallback(() => setRefreshKey((k) => k + 1), []);

  if (!ready) {
    return (
      <div className="app">
        <div className="app-content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <p style={{ color: 'var(--text-secondary)' }}>載入中…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="app">
      <div className="app-content">
        {tab === 'record' && <RecordPage onSaved={bumpRefresh} onNavigate={() => setTab('list')} />}
        {tab === 'list' && <ListPage refreshKey={refreshKey} onChanged={bumpRefresh} />}
        {tab === 'stats' && <StatsPage refreshKey={refreshKey} />}
        {tab === 'settings' && <SettingsPage onChanged={bumpRefresh} />}
      </div>
      <nav className="tab-bar">
        {TABS.map((t) => (
          <button
            key={t.key}
            className={`tab-button ${tab === t.key ? 'active' : ''}`}
            onClick={() => setTab(t.key)}
          >
            <span className="tab-icon">{t.icon}</span>
            <span>{t.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}

export default App;
