import React, { useMemo, useState } from 'react';
import { MONTHLY_COMPARISON_SERIES } from '../data/demoData';
import { useCashflow } from '../services/cashflowStore';
import { CategoryDonutChart, ComparisonLineChart } from '../components/Charts';

export const AnalyticsView: React.FC = () => {
  const { state, formatMoney } = useCashflow();
  const [pieMode, setPieMode] = useState<'income' | 'expense'>('expense');
  const [selectedSlice, setSelectedSlice] = useState<string | null>(null);

  const pieSlices = useMemo(() => {
    const txs = state.transactions.filter((t) => t.type === pieMode);
    const sums = new Map<string, number>();
    for (const tx of txs) {
      sums.set(tx.categoryId, (sums.get(tx.categoryId) ?? 0) + tx.amount);
    }
    return state.categories
      .filter((c) => c.type === pieMode && sums.has(c.id))
      .map((c) => ({
        id: c.id,
        label: c.name,
        value: sums.get(c.id) ?? 0,
        color: c.color,
      }))
      .sort((a, b) => b.value - a.value);
  }, [state.transactions, state.categories, pieMode]);

  const pieTotal = pieSlices.reduce((s, x) => s + x.value, 0);

  const memberSpend = useMemo(() => {
    const map = new Map<string, { spent: number; income: number; count: number }>();
    for (const tx of state.transactions) {
      const cur = map.get(tx.memberId) ?? { spent: 0, income: 0, count: 0 };
      if (tx.type === 'expense') cur.spent += tx.amount;
      else cur.income += tx.amount;
      cur.count += 1;
      map.set(tx.memberId, cur);
    }
    const maxSpent = Math.max(1, ...Array.from(map.values()).map((v) => v.spent));
    return state.members.map((m) => ({
      member: m,
      spent: map.get(m.id)?.spent ?? 0,
      income: map.get(m.id)?.income ?? 0,
      count: map.get(m.id)?.count ?? 0,
      pct: ((map.get(m.id)?.spent ?? 0) / maxSpent) * 100,
    }));
  }, [state.members, state.transactions]);

  return (
    <div className="pane-column">
      {/* Comparison Dual-Line Chart matching top-center-right reference */}
      <ComparisonLineChart data={MONTHLY_COMPARISON_SERIES} formatValue={(v) => formatMoney(v, { compact: true })} />

      {/* Pie Chart Categories with Income / Expenses pill toggle */}
      <section className="glass-card" style={{ padding: 18 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
          <h2 style={{ fontSize: 16, fontWeight: 800 }}>Pie Chart Categories</h2>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              className="pill-badge"
              onClick={() => {
                setPieMode('income');
                setSelectedSlice(null);
              }}
              style={{
                border: 'none',
                background: pieMode === 'income' ? '#16A34A' : 'var(--income-soft)',
                color: pieMode === 'income' ? '#fff' : 'var(--income)',
                minBlockSize: 30,
              }}
            >
              Income
            </button>
            <button
              type="button"
              className="pill-badge"
              onClick={() => {
                setPieMode('expense');
                setSelectedSlice(null);
              }}
              style={{
                border: 'none',
                background: pieMode === 'expense' ? '#EF4444' : 'var(--expense-soft)',
                color: pieMode === 'expense' ? '#fff' : 'var(--expense)',
                minBlockSize: 30,
              }}
            >
              Expenses
            </button>
          </div>
        </div>

        <CategoryDonutChart
          slices={pieSlices}
          centerLabel={pieMode === 'income' ? 'Income' : 'Expenses'}
          totalFormatted={formatMoney(pieTotal, { compact: true })}
          selectedId={selectedSlice}
          onSelect={setSelectedSlice}
        />
      </section>

      {/* Family Member Contribution Breakdown */}
      <section className="glass-card" style={{ padding: 18 }}>
        <h2 style={{ fontSize: 16, fontWeight: 800, marginBottom: 12 }}>Family Member Activity</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {memberSpend.map(({ member, spent, income, count, pct }) => (
            <div key={member.id} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 13 }}>
                <span style={{ fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <span>{member.avatarEmoji}</span>
                  <span>{member.displayName}</span>
                  <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600 }}>({count} entries)</span>
                </span>
                <span style={{ fontWeight: 800 }}>
                  {formatMoney(spent, { compact: true })}
                  {income > 0 && (
                    <span style={{ color: 'var(--income)', marginLeft: 8, fontSize: 12 }}>
                      +{formatMoney(income, { compact: true })}
                    </span>
                  )}
                </span>
              </div>
              <div className="progress-track">
                <div className="progress-fill" style={{ width: `${Math.max(6, pct)}%`, background: member.avatarColor }} />
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
