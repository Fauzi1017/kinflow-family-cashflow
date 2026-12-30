import React, { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { TimeRange } from '../types/cashflow';

interface TrendPoint {
  label: string;
  value: number;
}

interface SpendingAreaChartProps {
  points: TrendPoint[];
  periodLabel: string;
  periodDelta: string;
  range: TimeRange;
  onRangeChange: (r: TimeRange) => void;
  formatValue: (v: number) => string;
}

function buildSmoothPath(coords: Array<{ x: number; y: number }>): string {
  if (coords.length === 0) return '';
  if (coords.length === 1) return `M ${coords[0].x} ${coords[0].y}`;
  let d = `M ${coords[0].x} ${coords[0].y}`;
  for (let i = 0; i < coords.length - 1; i++) {
    const p0 = coords[i];
    const p1 = coords[i + 1];
    const cx = (p0.x + p1.x) / 2;
    d += ` C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`;
  }
  return d;
}

export const SpendingAreaChart: React.FC<SpendingAreaChartProps> = ({
  points,
  periodLabel,
  periodDelta,
  range,
  onRangeChange,
  formatValue,
}) => {
  const [selectedIndex, setSelectedIndex] = useState(1);
  const safeIndex = Math.min(selectedIndex, Math.max(0, points.length - 1));

  const width = 340;
  const height = 148;
  const padX = 28;
  const padTop = 34;
  const padBottom = 24;
  const maxVal = Math.max(...points.map((p) => p.value), 100) * 1.12;
  const minVal = Math.min(...points.map((p) => p.value), 0) * 0.7;
  const span = Math.max(1, maxVal - minVal);

  const coords = points.map((p, idx) => {
    const x = padX + (idx / Math.max(1, points.length - 1)) * (width - padX * 2);
    const y = padTop + (1 - (p.value - minVal) / span) * (height - padTop - padBottom);
    return { x, y, ...p };
  });

  const linePath = buildSmoothPath(coords);
  const areaPath =
    coords.length > 0
      ? `${linePath} L ${coords[coords.length - 1].x} ${height - padBottom} L ${coords[0].x} ${height - padBottom} Z`
      : '';

  const active = coords[safeIndex];

  return (
    <div className="glass-card" style={{ padding: '16px 16px 14px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
        <button
          type="button"
          className="icon-btn"
          style={{ width: 32, height: 32, minBlockSize: 32, minInlineSize: 32 }}
          aria-label="Previous period"
          onClick={() => setSelectedIndex((i) => (i > 0 ? i - 1 : points.length - 1))}
        >
          <ChevronLeft size={16} aria-hidden="true" />
        </button>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 13, fontWeight: 700 }}>{periodLabel}</div>
          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--expense)' }}>{periodDelta}</div>
        </div>
        <button
          type="button"
          className="icon-btn"
          style={{ width: 32, height: 32, minBlockSize: 32, minInlineSize: 32 }}
          aria-label="Next period"
          onClick={() => setSelectedIndex((i) => (i + 1) % points.length)}
        >
          <ChevronRight size={16} aria-hidden="true" />
        </button>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        style={{ width: '100%', height: 'auto', display: 'block', overflow: 'visible' }}
        role="img"
        aria-label="Family spending trend chart"
      >
        <defs>
          <linearGradient id="kinflowAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2563EB" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#2563EB" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {[0.25, 0.55, 0.85].map((ratio, idx) => {
          const y = padTop + ratio * (height - padTop - padBottom);
          return (
            <line
              key={idx}
              x1={padX}
              x2={width - padX}
              y1={y}
              y2={y}
              stroke="var(--divider)"
              strokeDasharray="3 4"
            />
          );
        })}

        <path d={areaPath} fill="url(#kinflowAreaGrad)" />
        <path
          d={linePath}
          fill="none"
          stroke="#2563EB"
          strokeWidth="2.6"
          strokeLinecap="round"
        />

        {active && (
          <>
            <line
              x1={active.x}
              x2={active.x}
              y1={active.y}
              y2={height - padBottom}
              stroke="#2563EB"
              strokeDasharray="3 3"
              strokeOpacity="0.55"
            />
            <g transform={`translate(${Math.min(Math.max(active.x, 56), width - 56)}, ${Math.max(active.y - 16, 18)})`}>
              <rect
                x="-46"
                y="-19"
                width="92"
                height="28"
                rx="10"
                fill="var(--glass-bg-strong)"
                stroke="var(--glass-border)"
              />
              <text
                x="0"
                y="-8"
                textAnchor="middle"
                fontSize="8.5"
                fill="var(--text-muted)"
                fontWeight="600"
              >
                {active.label}
              </text>
              <text
                x="0"
                y="4"
                textAnchor="middle"
                fontSize="10.5"
                fill="var(--text-primary)"
                fontWeight="800"
              >
                {formatValue(active.value)}
              </text>
            </g>
          </>
        )}

        {coords.map((pt, idx) => (
          <g key={pt.label} style={{ cursor: 'pointer' }} onClick={() => setSelectedIndex(idx)}>
            <circle cx={pt.x} cy={pt.y} r="12" fill="transparent" />
            <circle
              cx={pt.x}
              cy={pt.y}
              r={idx === safeIndex ? 5 : 2.8}
              fill={idx === safeIndex ? '#ffffff' : '#2563EB'}
              stroke="#2563EB"
              strokeWidth={idx === safeIndex ? 2.8 : 0}
              opacity={idx === safeIndex ? 1 : 0.45}
            />
            {idx % 2 === 0 && (
              <text
                x={pt.x}
                y={height - 6}
                textAnchor="middle"
                fontSize="9.5"
                fill="var(--text-muted)"
                fontWeight="600"
              >
                {pt.label}
              </text>
            )}
          </g>
        ))}
      </svg>

      <div style={{ display: 'flex', justifyContent: 'center', marginTop: 8 }}>
        <div className="segmented-pills" role="group" aria-label="Time range">
          {(['week', 'month', 'year', 'all'] as TimeRange[]).map((item) => (
            <button
              key={item}
              type="button"
              className="seg-pill"
              aria-pressed={range === item}
              onClick={() => onRangeChange(item)}
            >
              {item[0].toUpperCase() + item.slice(1)}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

interface ComparisonPoint {
  month: string;
  income: number;
  expenses: number;
}

interface ComparisonLineChartProps {
  data: ComparisonPoint[];
  formatValue: (v: number) => string;
}

export const ComparisonLineChart: React.FC<ComparisonLineChartProps> = ({ data, formatValue }) => {
  const [activeIdx, setActiveIdx] = useState(3);
  const width = 340;
  const height = 165;
  const padX = 24;
  const padTop = 36;
  const padBottom = 26;

  const maxVal = Math.max(...data.flatMap((d) => [d.income, d.expenses]), 1000) * 1.1;
  const minVal = Math.min(...data.flatMap((d) => [d.income, d.expenses]), 0) * 0.7;
  const span = Math.max(1, maxVal - minVal);

  const mapY = (v: number) => padTop + (1 - (v - minVal) / span) * (height - padTop - padBottom);
  const incomeCoords = data.map((d, i) => ({
    x: padX + (i / Math.max(1, data.length - 1)) * (width - padX * 2),
    y: mapY(d.income),
  }));
  const expenseCoords = data.map((d, i) => ({
    x: padX + (i / Math.max(1, data.length - 1)) * (width - padX * 2),
    y: mapY(d.expenses),
  }));

  const selected = data[activeIdx] ?? data[0];
  const activeExp = expenseCoords[activeIdx] ?? expenseCoords[0];

  return (
    <div className="glass-card" style={{ padding: 18 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
        <h2 style={{ fontSize: 16, fontWeight: 800 }}>Comparison Chart</h2>
        <div style={{ display: 'flex', gap: 6 }}>
          <span className="pill-badge pill-income">Income</span>
          <span className="pill-badge pill-expense">Expenses</span>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        style={{ width: '100%', height: 'auto', display: 'block', overflow: 'visible' }}
        role="img"
        aria-label="Income versus expenses comparison chart"
      >
        {[0.2, 0.5, 0.8].map((r, i) => {
          const y = padTop + r * (height - padTop - padBottom);
          return <line key={i} x1={padX} x2={width - padX} y1={y} y2={y} stroke="var(--divider)" strokeDasharray="3 4" />;
        })}

        <path d={buildSmoothPath(incomeCoords)} fill="none" stroke="#16A34A" strokeWidth="2.6" strokeLinecap="round" />
        <path d={buildSmoothPath(expenseCoords)} fill="none" stroke="#EF4444" strokeWidth="2.6" strokeLinecap="round" />

        {selected && activeExp && (
          <>
            <line
              x1={activeExp.x}
              x2={activeExp.x}
              y1={padTop}
              y2={height - padBottom}
              stroke="var(--text-muted)"
              strokeDasharray="3 3"
              strokeOpacity="0.4"
            />
            <g transform={`translate(${Math.min(Math.max(activeExp.x, 60), width - 60)}, 18)`}>
              <rect
                x="-54"
                y="-15"
                width="108"
                height="30"
                rx="10"
                fill="var(--glass-bg-strong)"
                stroke="var(--glass-border)"
              />
              <text x="0" y="-4" textAnchor="middle" fontSize="9" fill="var(--text-muted)" fontWeight="600">
                {selected.month} · Exp / Inc
              </text>
              <text x="0" y="9" textAnchor="middle" fontSize="10" fill="var(--expense)" fontWeight="800">
                {formatValue(selected.expenses)}
              </text>
            </g>
          </>
        )}

        {data.map((d, i) => (
          <g key={d.month} style={{ cursor: 'pointer' }} onClick={() => setActiveIdx(i)}>
            <circle cx={incomeCoords[i].x} cy={incomeCoords[i].y} r={i === activeIdx ? 4.5 : 2.5} fill="#16A34A" />
            <circle cx={expenseCoords[i].x} cy={expenseCoords[i].y} r={i === activeIdx ? 5 : 2.5} fill="#EF4444" />
            <circle cx={expenseCoords[i].x} cy={height / 2} r="16" fill="transparent" />
            <text
              x={incomeCoords[i].x}
              y={height - 6}
              textAnchor="middle"
              fontSize="10"
              fill={i === activeIdx ? 'var(--brand-500)' : 'var(--text-muted)'}
              fontWeight={i === activeIdx ? '800' : '600'}
            >
              {d.month}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
};

export interface DonutSlice {
  id: string;
  label: string;
  value: number;
  color: string;
}

interface CategoryDonutChartProps {
  slices: DonutSlice[];
  totalFormatted: string;
  centerLabel?: string;
  selectedId?: string | null;
  onSelect?: (id: string | null) => void;
}

export const CategoryDonutChart: React.FC<CategoryDonutChartProps> = ({
  slices,
  totalFormatted,
  centerLabel = 'Amount',
  selectedId,
  onSelect,
}) => {
  const total = slices.reduce((sum, s) => sum + s.value, 0) || 1;
  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  let cumulative = 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
      <div style={{ position: 'relative', width: 176, height: 176 }}>
        <svg viewBox="0 0 176 176" style={{ width: '100%', height: '100%', transform: 'rotate(-90deg)' }}>
          <circle cx="88" cy="88" r={radius} fill="none" stroke="var(--divider)" strokeWidth="20" />
          {slices.map((slice) => {
            const pct = slice.value / total;
            const dash = Math.max(2, pct * circumference - 3);
            const offset = -cumulative * circumference;
            cumulative += pct;
            const isSelected = selectedId === slice.id;
            return (
              <circle
                key={slice.id}
                cx="88"
                cy="88"
                r={radius}
                fill="none"
                stroke={slice.color}
                strokeWidth={isSelected ? 24 : 20}
                strokeDasharray={`${dash} ${circumference}`}
                strokeDashoffset={offset}
                strokeLinecap="butt"
                style={{ cursor: 'pointer', transition: 'stroke-width 0.2s ease' }}
                onClick={() => onSelect?.(isSelected ? null : slice.id)}
              />
            );
          })}
        </svg>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            pointerEvents: 'none',
            textAlign: 'center',
          }}
        >
          <span style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>{centerLabel}</span>
          <span style={{ fontSize: 21, fontWeight: 800, letterSpacing: '-0.02em' }}>{totalFormatted}</span>
        </div>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '6px 14px' }}>
        {slices.slice(0, 6).map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => onSelect?.(selectedId === s.id ? null : s.id)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              border: 'none',
              background: 'transparent',
              fontSize: 12,
              fontWeight: selectedId === s.id ? 800 : 600,
              color: selectedId === s.id ? 'var(--text-primary)' : 'var(--text-secondary)',
              minBlockSize: 24,
              minInlineSize: 24,
              padding: '2px 4px',
            }}
          >
            <span
              style={{
                width: 9,
                height: 9,
                borderRadius: '50%',
                background: s.color,
                display: 'inline-block',
              }}
            />
            {s.label}
          </button>
        ))}
      </div>
    </div>
  );
};

interface BudgetRingProps {
  percent: number;
}

export const BudgetRing: React.FC<BudgetRingProps> = ({ percent }) => {
  const clamped = Math.min(100, Math.max(0, Math.round(percent)));
  const r = 28;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - clamped / 100);
  const stroke = clamped >= 95 ? '#EF4444' : clamped >= 80 ? '#F59E0B' : '#2563EB';

  return (
    <div style={{ position: 'relative', width: 70, height: 70, flexShrink: 0 }}>
      <svg viewBox="0 0 70 70" style={{ width: '100%', height: '100%', transform: 'rotate(-90deg)' }}>
        <circle cx="35" cy="35" r={r} fill="none" stroke="var(--divider)" strokeWidth="7" />
        <circle
          cx="35"
          cy="35"
          r={r}
          fill="none"
          stroke={stroke}
          strokeWidth="7"
          strokeDasharray={c}
          strokeDashoffset={offset}
          strokeLinecap="round"
        />
      </svg>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 13,
          fontWeight: 800,
          color: stroke,
        }}
      >
        {clamped}%
      </div>
    </div>
  );
};
