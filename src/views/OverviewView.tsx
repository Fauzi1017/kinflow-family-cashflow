import React, { useMemo, useState } from 'react';
import {
  ArrowDownCircle,
  ArrowUpCircle,
  ChevronDown,
  ChevronRight,
  Cloud,
  Menu,
  Moon,
  Pin,
  Search,
  Sun,
  TrendingUp,
  UserPlus,
} from 'lucide-react';
import { DAILY_TREND_SERIES } from '../data/demoData';
import { useCashflow } from '../services/cashflowStore';
import { BudgetRing, SpendingAreaChart } from '../components/Charts';
import type { TabId, TimeRange } from '../types/cashflow';

interface OverviewViewProps {
  onNavigate: (tab: TabId) => void;
  onOpenAdd: (mode?: 'expense' | 'income' | 'note') => void;
  onOpenSupabase: () => void;
  onOpenCreateMember: () => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  onNavigate,
  onOpenAdd,
  onOpenSupabase,
  onOpenCreateMember,
}) => {
  const {
    state,
    theme,
    toggleTheme,
    supabaseStatus,
    setActiveAccountId,
    setActiveMemberId,
    formatMoney,
  } = useCashflow();
  const [range, setRange] = useState<TimeRange>('month');
  const [showAccountPicker, setShowAccountPicker] = useState(false);

  const activeAccount =
    state.accounts.find((a) => a.id === state.activeAccountId) ?? state.accounts[0];
  const sharedAccounts = state.accounts.filter((a) => !a.ownerMemberId);
  const memberWalletCards = useMemo(() => {
    return state.members.map((member) => {
      const wallet = state.accounts.find((a) => a.ownerMemberId === member.id);
      const memberExpenses = state.transactions
        .filter((t) => t.type === 'expense' && t.memberId === member.id)
        .reduce((sum, t) => sum + t.amount, 0);
      return { member, wallet, memberExpenses };
    });
  }, [state.members, state.accounts, state.transactions]);

  const secondaryPreviewAccounts = state.accounts
    .filter((a) => a.id !== activeAccount?.id)
    .slice(0, 2);

  const { totalIncome, totalExpenses, netTotal, budgetSpent, budgetLimit } = useMemo(() => {
    const inc = state.transactions
      .filter((t) => t.type === 'income')
      .reduce((s, t) => s + t.amount, 0);
    const exp = state.transactions
      .filter((t) => t.type === 'expense')
      .reduce((s, t) => s + t.amount, 0);
    const bLim = state.budgets.reduce((s, b) => s + b.limitAmount, 0);
    const bSpent = state.budgets.reduce((sum, b) => {
      const spent = state.transactions
        .filter((t) => t.type === 'expense' && t.categoryId === b.categoryId)
        .reduce((a, t) => a + t.amount, 0);
      return sum + spent;
    }, 0);
    return {
      totalIncome: inc,
      totalExpenses: exp,
      netTotal: inc - exp,
      budgetSpent: bSpent,
      budgetLimit: bLim || 2000,
    };
  }, [state.transactions, state.budgets]);

  const pinnedNotes = state.notes.filter((n) => !n.isCompleted).slice(0, 2);

  const rangeMultiplier = range === 'week' ? 0.32 : range === 'year' ? 11.4 : range === 'all' ? 24 : 1;
  const chartPoints = DAILY_TREND_SERIES.map((p) => ({
    label: p.label,
    value: Number((p.value * rangeMultiplier).toFixed(2)),
  }));

  const periodLabel =
    range === 'week'
      ? 'Dec 22 – 29, 2026'
      : range === 'month'
        ? 'Dec 01 – 31, 2026'
        : range === 'year'
          ? 'Jan – Dec 2026'
          : 'All-Time Family Flow';

  const budgetPct = (budgetSpent / budgetLimit) * 100;

  return (
    <div className="pane-column">
      {/* Top Bar: Supabase Cloud, Account Switcher, Glass Theme & Search */}
      <header className="top-bar">
        <button
          type="button"
          className="icon-btn"
          aria-label="Open Supabase & Family Sync"
          onClick={onOpenSupabase}
          title={supabaseStatus === 'connected' ? 'Supabase Connected' : 'Connect Supabase'}
        >
          {supabaseStatus === 'connected' ? <Cloud size={18} color="#16a34a" aria-hidden="true" /> : <Menu size={19} aria-hidden="true" />}
        </button>

        <div style={{ position: 'relative' }}>
          <button
            type="button"
            className="account-trigger"
            onClick={() => setShowAccountPicker((v) => !v)}
            aria-expanded={showAccountPicker}
          >
            <span>{activeAccount?.name ?? 'Family Main Account'}</span>
            <ChevronDown size={16} aria-hidden="true" />
          </button>

          {showAccountPicker && (
            <div
              className="glass-card-strong"
              style={{
                position: 'absolute',
                top: 'calc(100% + 8px)',
                left: '50%',
                transform: 'translateX(-50%)',
                minWidth: 250,
                padding: 8,
                zIndex: 30,
                display: 'flex',
                flexDirection: 'column',
                gap: 4,
              }}
            >
              <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--text-muted)', padding: '4px 10px' }}>
                SHARED &amp; MEMBER ACCOUNTS
              </div>
              {state.accounts.map((acc) => {
                const owner = state.members.find((m) => m.id === acc.ownerMemberId);
                return (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => {
                      setActiveAccountId(acc.id);
                      setShowAccountPicker(false);
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '8px 10px',
                      borderRadius: 12,
                      border: 'none',
                      background: acc.id === activeAccount?.id ? 'rgba(37,99,235,0.14)' : 'transparent',
                      fontSize: 13,
                      fontWeight: 700,
                      gap: 8,
                    }}
                  >
                    <span>{owner ? `${owner.avatarEmoji} ` : '🏦 '}{acc.name}</span>
                    <span style={{ color: 'var(--brand-500)' }}>{formatMoney(acc.balance, { compact: true })}</span>
                  </button>
                );
              })}
              <button
                type="button"
                className="btn-primary"
                style={{ marginTop: 4, padding: '8px 12px', fontSize: 12 }}
                onClick={() => {
                  setShowAccountPicker(false);
                  onOpenCreateMember();
                }}
              >
                <UserPlus size={14} aria-hidden="true" /> + Create Family Member Account
              </button>
            </div>
          )}
        </div>

        <div style={{ display: 'flex', gap: 6 }}>
          <button
            type="button"
            className="icon-btn"
            aria-label={theme === 'light' ? 'Switch to dark smoked glass' : 'Switch to light frosted glass'}
            onClick={toggleTheme}
          >
            {theme === 'light' ? <Moon size={18} aria-hidden="true" /> : <Sun size={18} aria-hidden="true" />}
          </button>
          <button
            type="button"
            className="icon-btn"
            aria-label="Search transactions"
            onClick={() => onNavigate('transactions')}
          >
            <Search size={18} aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Signature Royal Blue Frosted Glass Hero Balance Card with Ticket Notches */}
      <section className="hero-balance-card" aria-label="Account balance summary">
        <div className="hero-glass-sheen" />
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
          <div>
            <div style={{ fontSize: 12, opacity: 0.85, fontWeight: 600 }}>
              {activeAccount?.ownerMemberId ? 'Personal Member Wallet' : 'Family Account Balance'}
            </div>
            <div style={{ fontSize: 30, fontWeight: 800, letterSpacing: '-0.03em', marginTop: 4 }}>
              {formatMoney(activeAccount?.balance ?? 0, { compact: true })}
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 12, opacity: 0.85, fontWeight: 600 }}>This month</div>
            <div style={{ fontSize: 22, fontWeight: 800, marginTop: 6, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              {formatMoney(activeAccount?.monthlyDelta ?? 0, { signed: true, compact: true })}
              <TrendingUp size={16} aria-hidden="true" />
            </div>
          </div>
        </div>

        <hr className="hero-divider" />

        <div style={{ fontSize: 11, opacity: 0.82, fontWeight: 600, marginBottom: 8 }}>Quick Switch Accounts</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {secondaryPreviewAccounts.map((acc) => {
            const owner = state.members.find((m) => m.id === acc.ownerMemberId);
            return (
              <button
                key={acc.id}
                type="button"
                onClick={() => setActiveAccountId(acc.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  border: 'none',
                  background: 'rgba(255,255,255,0.13)',
                  padding: '7px 12px',
                  borderRadius: 12,
                  color: '#fff',
                  fontSize: 13,
                  fontWeight: 600,
                  minBlockSize: 34,
                }}
              >
                <span>{owner ? `${owner.avatarEmoji} ` : ''}{acc.name}</span>
                <span style={{ display: 'inline-flex', gap: 10, fontWeight: 700 }}>
                  <span>{formatMoney(acc.balance, { compact: true })}</span>
                  <span style={{ opacity: 0.9 }}>{formatMoney(acc.monthlyDelta, { signed: true, compact: true })}</span>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Dedicated Per-Family-Member Accounts Carousel */}
      <section className="glass-card" style={{ padding: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
          <div>
            <h2 style={{ fontSize: 15, fontWeight: 800 }}>Family Member Accounts</h2>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600 }}>
              Every family member has their own wallet &amp; expense tracking
            </div>
          </div>
          <button
            type="button"
            className="btn-primary"
            style={{ padding: '6px 11px', fontSize: 12, minBlockSize: 32 }}
            onClick={onOpenCreateMember}
          >
            <UserPlus size={14} aria-hidden="true" /> + Member
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(138px, 1fr))', gap: 8 }}>
          {sharedAccounts.slice(0, 1).map((acc) => {
            const isSelected = activeAccount?.id === acc.id;
            return (
              <button
                key={acc.id}
                type="button"
                onClick={() => setActiveAccountId(acc.id)}
                style={{
                  textAlign: 'left',
                  padding: '10px 12px',
                  borderRadius: 16,
                  border: isSelected ? '2px solid var(--brand-500)' : '1px solid var(--glass-border)',
                  background: isSelected ? 'rgba(37,99,235,0.12)' : 'var(--glass-bg-subtle)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 4,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: 18 }}>🏦</span>
                  <span style={{ fontSize: 10, fontWeight: 800, color: 'var(--brand-500)' }}>SHARED</span>
                </div>
                <div style={{ fontSize: 12, fontWeight: 800 }}>Family Main</div>
                <div style={{ fontSize: 14, fontWeight: 800 }}>{formatMoney(acc.balance, { compact: true })}</div>
              </button>
            );
          })}

          {memberWalletCards.map(({ member, wallet, memberExpenses }) => {
            const isSelected = wallet ? activeAccount?.id === wallet.id : false;
            return (
              <button
                key={member.id}
                type="button"
                onClick={() => {
                  setActiveMemberId(member.id);
                  if (wallet) setActiveAccountId(wallet.id);
                }}
                style={{
                  textAlign: 'left',
                  padding: '10px 12px',
                  borderRadius: 16,
                  border: isSelected ? `2px solid ${member.avatarColor}` : '1px solid var(--glass-border)',
                  background: isSelected ? `${member.avatarColor}18` : 'var(--glass-bg-subtle)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 3,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: 18 }}>{member.avatarEmoji}</span>
                  <span style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                    {member.role}
                  </span>
                </div>
                <div style={{ fontSize: 12, fontWeight: 800 }}>{member.displayName}&apos;s Wallet</div>
                <div style={{ fontSize: 14, fontWeight: 800 }}>
                  {formatMoney(wallet?.balance ?? 0, { compact: true })}
                </div>
                <div style={{ fontSize: 10, color: 'var(--expense)', fontWeight: 700 }}>
                  Spent: {formatMoney(memberExpenses, { compact: true })}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Interactive Spending Area Chart */}
      <SpendingAreaChart
        points={chartPoints}
        periodLabel={periodLabel}
        periodDelta={formatMoney(totalExpenses * rangeMultiplier, { signed: true })}
        range={range}
        onRangeChange={setRange}
        formatValue={(v) => formatMoney(v)}
      />

      {/* Cash Flow Summary Card */}
      <section className="glass-card" style={{ padding: 18 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <div>
            <h2 style={{ fontSize: 16, fontWeight: 800 }}>Family Cash Flow</h2>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>
              {state.householdName} · Dec 2026
            </div>
          </div>
          <button
            type="button"
            className="btn-ghost"
            style={{ padding: '5px 10px', fontSize: 12 }}
            onClick={() => onNavigate('transactions')}
          >
            Ledger <ChevronRight size={14} aria-hidden="true" />
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 14, fontWeight: 600 }}>
              <ArrowUpCircle size={18} color="#16a34a" aria-hidden="true" />
              Income
            </span>
            <span style={{ fontSize: 15, fontWeight: 800, color: 'var(--income)' }}>
              {formatMoney(totalIncome)}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 14, fontWeight: 600 }}>
              <ArrowDownCircle size={18} color="#ef4444" aria-hidden="true" />
              Expenses
            </span>
            <span style={{ fontSize: 15, fontWeight: 800, color: 'var(--expense)' }}>
              {formatMoney(totalExpenses)}
            </span>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingTop: 10,
              borderTop: '1px solid var(--divider)',
            }}
          >
            <span style={{ fontSize: 14, fontWeight: 800 }}>Total Net:</span>
            <span style={{ fontSize: 16, fontWeight: 800, color: netTotal >= 0 ? 'var(--text-primary)' : 'var(--expense)' }}>
              {formatMoney(netTotal, { signed: true })}
            </span>
          </div>
        </div>
      </section>

      {/* Compact Budgets Preview + Pinned Family Notes */}
      <section className="glass-card" style={{ padding: 18 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <h2 style={{ fontSize: 16, fontWeight: 800 }}>Family Budget</h2>
          <button type="button" className="btn-ghost" style={{ padding: '5px 10px', fontSize: 12 }} onClick={() => onNavigate('hub')}>
            Manage <ChevronRight size={14} aria-hidden="true" />
          </button>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <BudgetRing percent={budgetPct} />
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 14, fontWeight: 800 }}>Monthly Family Cap</div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
              {formatMoney(budgetSpent, { compact: true })} spent of {formatMoney(budgetLimit, { compact: true })}
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--income)' }}>
              {formatMoney(Math.max(0, budgetLimit - budgetSpent), { compact: true })}
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Remaining</div>
          </div>
        </div>
      </section>

      <section className="glass-card" style={{ padding: 18 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
          <h2 style={{ fontSize: 16, fontWeight: 800 }}>Pinned Family Notes</h2>
          <button type="button" className="btn-ghost" style={{ padding: '5px 10px', fontSize: 12 }} onClick={() => onOpenAdd('note')}>
            + Note
          </button>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {pinnedNotes.map((n) => {
            const author = state.members.find((m) => m.id === n.authorMemberId);
            return (
              <div key={n.id} className={`note-card ${n.isPinned ? 'pinned' : ''}`}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <span style={{ fontSize: 13, fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    {n.isPinned && <Pin size={13} color="#2563eb" aria-hidden="true" />}
                    {n.title}
                  </span>
                  {n.linkedAmount ? (
                    <span className="pill-badge pill-brand">{formatMoney(n.linkedAmount, { compact: true })}</span>
                  ) : null}
                </div>
                <p style={{ margin: 0, fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.45 }}>{n.body}</p>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--text-muted)' }}>
                  <span>{author?.avatarEmoji} {author?.displayName}</span>
                  {n.dueDate && <span>Due {n.dueDate}</span>}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
