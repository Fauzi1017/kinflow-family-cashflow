import React, { useMemo, useState } from 'react';
import { Calendar, ChevronLeft } from 'lucide-react';
import { useCashflow } from '../services/cashflowStore';
import { CategoryDonutChart } from '../components/Charts';
import { CategoryIcon } from '../components/CategoryIcon';

interface CategorySummaryViewProps {
  onBack?: () => void;
}

export const CategorySummaryView: React.FC<CategorySummaryViewProps> = ({ onBack }) => {
  const { state, formatMoney } = useCashflow();
  const [selectedCatId, setSelectedCatId] = useState<string | null>(null);
  const [entryType, setEntryType] = useState<'expense' | 'income'>('expense');

  const summaryRows = useMemo(() => {
    const txs = state.transactions.filter((t) => t.type === entryType);
    const map = new Map<string, { total: number; count: number }>();
    for (const tx of txs) {
      const prev = map.get(tx.categoryId) ?? { total: 0, count: 0 };
      map.set(tx.categoryId, { total: prev.total + tx.amount, count: prev.count + 1 });
    }
    return state.categories
      .filter((c) => c.type === entryType && map.has(c.id))
      .map((cat) => ({
        cat,
        total: map.get(cat.id)?.total ?? 0,
        count: map.get(cat.id)?.count ?? 0,
      }))
      .sort((a, b) => b.total - a.total);
  }, [state.transactions, state.categories, entryType]);

  const grandTotal = summaryRows.reduce((s, r) => s + r.total, 0);
  const selectedRow = summaryRows.find((r) => r.cat.id === selectedCatId);

  const slices = summaryRows.map((r) => ({
    id: r.cat.id,
    label: r.cat.name,
    value: r.total,
    color: r.cat.color,
  }));

  return (
    <div className="pane-column">
      <div className="royal-glass-header">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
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
          <h1 style={{ fontSize: 18, fontWeight: 800 }}>Category summary</h1>
          <span
            style={{
              background: 'rgba(255,255,255,0.18)',
              borderRadius: 12,
              width: 38,
              height: 38,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Calendar size={18} aria-hidden="true" />
          </span>
        </div>
      </div>

      {/* Floating Summary Donut Card */}
      <section className="glass-card-strong" style={{ padding: 20, marginTop: -18, position: 'relative', zIndex: 2 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
          <h2 style={{ fontSize: 16, fontWeight: 800 }}>Summary</h2>
          <div className="segmented-pills">
            <button
              type="button"
              className="seg-pill"
              aria-pressed={entryType === 'expense'}
              onClick={() => {
                setEntryType('expense');
                setSelectedCatId(null);
              }}
            >
              Expenses
            </button>
            <button
              type="button"
              className="seg-pill"
              aria-pressed={entryType === 'income'}
              onClick={() => {
                setEntryType('income');
                setSelectedCatId(null);
              }}
            >
              Income
            </button>
          </div>
        </div>

        <CategoryDonutChart
          slices={slices}
          centerLabel={selectedRow ? selectedRow.cat.name : 'Amount'}
          totalFormatted={formatMoney(selectedRow ? selectedRow.total : grandTotal, { compact: true })}
          selectedId={selectedCatId}
          onSelect={setSelectedCatId}
        />
      </section>

      {/* Ranked Category Rows matching reference */}
      <section style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {summaryRows.map(({ cat, total, count }) => {
          const share = grandTotal > 0 ? Math.round((total / grandTotal) * 100) : 0;
          const isSelected = selectedCatId === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCatId(isSelected ? null : cat.id)}
              className="tx-row"
              style={{
                width: '100%',
                textAlign: 'left',
                borderColor: isSelected ? cat.color : undefined,
              }}
            >
              <CategoryIcon icon={cat.icon} color={cat.color} />
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 14, fontWeight: 800 }}>{cat.name}</div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                  {count} {count === 1 ? 'Transaction' : 'Transactions'} · {share}%
                </div>
              </div>
              <div style={{ fontSize: 15, fontWeight: 800 }}>{formatMoney(total)}</div>
            </button>
          );
        })}
      </section>
    </div>
  );
};
