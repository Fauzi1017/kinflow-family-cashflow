import React, { useMemo, useState } from 'react';
import { ChevronLeft, Search, Trash2 } from 'lucide-react';
import { useCashflow } from '../services/cashflowStore';
import { CategoryIcon } from '../components/CategoryIcon';
import type { TabId, Transaction } from '../types/cashflow';

interface TransactionsViewProps {
  onBack?: () => void;
  onNavigate?: (tab: TabId) => void;
}

export const TransactionsView: React.FC<TransactionsViewProps> = ({ onBack }) => {
  const { state, formatMoney, deleteTransaction } = useCashflow();
  const [search, setSearch] = useState('');
  const [memberFilter, setMemberFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | 'expense' | 'income'>('all');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.transactions
      .filter((tx) => {
        if (memberFilter !== 'all' && tx.memberId !== memberFilter) return false;
        if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
        if (!q) return true;
        const cat = state.categories.find((c) => c.id === tx.categoryId);
        return (
          tx.title.toLowerCase().includes(q) ||
          tx.note.toLowerCase().includes(q) ||
          (cat?.name.toLowerCase().includes(q) ?? false)
        );
      })
      .sort((a, b) => new Date(b.occurredAt).getTime() - new Date(a.occurredAt).getTime());
  }, [state.transactions, state.categories, search, memberFilter, typeFilter]);

  // Group by YYYY-MM-DD for signature floating date headers
  const grouped = useMemo(() => {
    const map = new Map<string, Transaction[]>();
    for (const tx of filtered) {
      const key = tx.occurredAt.slice(0, 10);
      const list = map.get(key) ?? [];
      list.push(tx);
      map.set(key, list);
    }
    return Array.from(map.entries());
  }, [filtered]);

  return (
    <div className="pane-column">
      {/* Curved Royal-Blue Glass Header matching View Transactions screen */}
      <div className="royal-glass-header">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          {onBack ? (
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to overview"
              style={{
                background: 'rgba(255,255,255,0.18)',
                border: '1px solid rgba(255,255,255,0.28)',
                color: '#fff',
                borderRadius: 12,
                width: 38,
                height: 38,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <ChevronLeft size={20} aria-hidden="true" />
            </button>
          ) : (
            <span style={{ width: 38 }} />
          )}
          <h1 style={{ fontSize: 18, fontWeight: 800 }}>View Transactions</h1>
          <span className="pill-badge" style={{ background: 'rgba(255,255,255,0.2)', color: '#fff' }}>
            {filtered.length} logs
          </span>
        </div>

        <div style={{ marginTop: 14, display: 'flex', gap: 8 }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <Search
              size={15}
              aria-hidden="true"
              style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', opacity: 0.75, color: '#0f172a' }}
            />
            <input
              type="search"
              className="glass-input"
              style={{ paddingLeft: 34, background: 'rgba(255,255,255,0.92)', color: '#0f172a' }}
              placeholder="Search notes, groceries, bills..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Member & Type Filter Chips */}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="posture-chip glass-pill"
            aria-pressed={memberFilter === 'all'}
            onClick={() => setMemberFilter('all')}
          >
            All Family
          </button>
          {state.members.map((m) => (
            <button
              key={m.id}
              type="button"
              className="posture-chip glass-pill"
              aria-pressed={memberFilter === m.id}
              onClick={() => setMemberFilter(m.id)}
            >
              {m.avatarEmoji} {m.displayName}
            </button>
          ))}
        </div>

        <div className="segmented-pills">
          {(['all', 'expense', 'income'] as const).map((tp) => (
            <button
              key={tp}
              type="button"
              className="seg-pill"
              aria-pressed={typeFilter === tp}
              onClick={() => setTypeFilter(tp)}
            >
              {tp[0].toUpperCase() + tp.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Date-Grouped Transactions */}
      {grouped.length === 0 ? (
        <div className="glass-card" style={{ padding: 28, textAlign: 'center', color: 'var(--text-muted)' }}>
          No matching family cashflow entries found.
        </div>
      ) : (
        grouped.map(([dateKey, items], groupIdx) => {
          const dateObj = new Date(`${dateKey}T12:00:00Z`);
          const dayNum = String(dateObj.getUTCDate()).padStart(2, '0');
          const weekday = dateObj.toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' });
          const monthYear = dateObj.toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
          const dayNet = items.reduce((sum, tx) => sum + (tx.type === 'income' ? tx.amount : -tx.amount), 0);

          return (
            <section key={dateKey} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div
                className={`glass-card-strong ${groupIdx === 0 ? 'floating-date-card' : ''}`}
                style={
                  groupIdx === 0
                    ? { marginTop: 0 }
                    : { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px' }
                }
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span className="date-big-num">{dayNum}</span>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 800 }}>{weekday}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>{monthYear}</div>
                  </div>
                </div>
                <div
                  style={{
                    fontSize: 16,
                    fontWeight: 800,
                    color: dayNet >= 0 ? 'var(--income)' : 'var(--expense)',
                  }}
                >
                  {formatMoney(dayNet, { signed: true })}
                </div>
              </div>

              {items.map((tx) => {
                const cat = state.categories.find((c) => c.id === tx.categoryId);
                const member = state.members.find((m) => m.id === tx.memberId);
                const timeStr = new Date(tx.occurredAt).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                });

                return (
                  <article key={tx.id} className="tx-row">
                    <CategoryIcon icon={cat?.icon ?? 'tag'} color={cat?.color ?? '#2563EB'} />
                    <div style={{ flex: 1, minInlineSize: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <strong style={{ fontSize: 14, fontWeight: 800 }}>{tx.title}</strong>
                        {member && (
                          <span className="member-tag">
                            {member.avatarEmoji} {member.displayName}
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                        {cat?.name ?? 'General'} · {timeStr}
                      </div>
                      {tx.note && (
                        <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4, lineHeight: 1.35 }}>
                          “{tx.note}”
                        </div>
                      )}
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6 }}>
                      <span
                        style={{
                          fontSize: 15,
                          fontWeight: 800,
                          color: tx.type === 'income' ? 'var(--income)' : 'var(--text-primary)',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {tx.type === 'income' ? '+' : ''}
                        {formatMoney(tx.amount)}
                      </span>
                      <button
                        type="button"
                        aria-label={`Delete ${tx.title}`}
                        onClick={() => deleteTransaction(tx.id)}
                        style={{
                          border: 'none',
                          background: 'transparent',
                          color: 'var(--text-muted)',
                          padding: 4,
                          minBlockSize: 26,
                          minInlineSize: 26,
                        }}
                      >
                        <Trash2 size={14} aria-hidden="true" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </section>
          );
        })
      )}
    </div>
  );
};
