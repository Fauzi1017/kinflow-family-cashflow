import React, { useMemo, useState } from 'react';
import {
  ArrowRightCircle,
  Calendar,
  Check,
  Cloud,
  Copy,
  Pin,
  Plus,
  RotateCcw,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { CURRENCY_META } from '../data/demoData';
import { useCashflow } from '../services/cashflowStore';
import { BudgetRing } from '../components/Charts';
import { CategoryIcon } from '../components/CategoryIcon';
import type { CurrencyCode, HubSubTab } from '../types/cashflow';

interface BudgetsHubViewProps {
  onOpenAdd: (mode?: 'expense' | 'income' | 'note') => void;
  onOpenSupabase: () => void;
  onOpenCreateMember: () => void;
}

export const BudgetsHubView: React.FC<BudgetsHubViewProps> = ({
  onOpenAdd,
  onOpenSupabase,
  onOpenCreateMember,
}) => {
  const {
    state,
    theme,
    toggleTheme,
    supabaseStatus,
    supabaseMessage,
    authUser,
    setCurrency,
    setActiveAccountId,
    formatMoney,
    toggleNoteComplete,
    toggleNotePin,
    deleteNote,
    convertNoteToTransaction,
    updateBudgetLimit,
    addCategory,
    resetDemoData,
  } = useCashflow();

  const [subTab, setSubTab] = useState<HubSubTab>('family');
  const [catSegment, setCatSegment] = useState<'expense' | 'income'>('expense');
  const [editingBudgetCat, setEditingBudgetCat] = useState<string | null>(null);
  const [budgetDraft, setBudgetDraft] = useState('');
  const [newCatName, setNewCatName] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);

  const budgetRows = useMemo(() => {
    return state.budgets
      .map((b) => {
        const cat = state.categories.find((c) => c.id === b.categoryId);
        const spent = state.transactions
          .filter((t) => t.type === 'expense' && t.categoryId === b.categoryId)
          .reduce((sum, t) => sum + t.amount, 0);
        const remaining = b.limitAmount - spent;
        const pct = Math.min(100, Math.round((spent / Math.max(1, b.limitAmount)) * 100));
        return { budget: b, cat, spent, remaining, pct };
      })
      .filter((r) => Boolean(r.cat));
  }, [state.budgets, state.categories, state.transactions]);

  const totalSpent = budgetRows.reduce((s, r) => s + r.spent, 0);
  const totalLimit = budgetRows.reduce((s, r) => s + r.budget.limitAmount, 0) || 2000;
  const totalRemaining = totalLimit - totalSpent;
  const overallPct = (totalSpent / totalLimit) * 100;

  const sortedNotes = useMemo(() => {
    return [...state.notes].sort((a, b) => {
      if (a.isCompleted !== b.isCompleted) return a.isCompleted ? 1 : -1;
      if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [state.notes]);

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    await addCategory({
      name: newCatName.trim(),
      type: catSegment,
      icon: catSegment === 'income' ? 'sparkles' : 'tag',
      color: catSegment === 'income' ? '#16A34A' : '#2563EB',
    });
    setNewCatName('');
  };

  return (
    <div className="pane-column">
      <div className="royal-glass-header">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h1 style={{ fontSize: 18, fontWeight: 800 }}>
            {subTab === 'budgets'
              ? 'Budgets'
              : subTab === 'notes'
                ? 'Family Notes'
                : subTab === 'manage-categories'
                  ? 'Categories'
                  : 'Family Accounts & Cloud'}
          </h1>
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

        <div style={{ display: 'flex', gap: 6, marginTop: 14, overflowX: 'auto', paddingBottom: 2 }}>
          {(
            [
              { id: 'family', label: `Accounts (${state.members.length})` },
              { id: 'budgets', label: 'Budgets' },
              { id: 'notes', label: `Notes (${state.notes.filter((n) => !n.isCompleted).length})` },
              { id: 'manage-categories', label: 'Categories' },
            ] as Array<{ id: HubSubTab; label: string }>
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              style={{
                border: 'none',
                borderRadius: 999,
                padding: '6px 13px',
                fontSize: 12,
                fontWeight: 700,
                whiteSpace: 'nowrap',
                minBlockSize: 32,
                background: subTab === t.id ? '#ffffff' : 'rgba(255,255,255,0.18)',
                color: subTab === t.id ? '#1d4ed8' : '#ffffff',
              }}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* 1. FAMILY MEMBER ACCOUNTS & SUPABASE CLOUD */}
      {subTab === 'family' && (
        <div className="pane-column">
          <section className="glass-card-strong" style={{ padding: 18, marginTop: -18, position: 'relative', zIndex: 2 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
              <h2 style={{ fontSize: 16, fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <Cloud size={18} color="#2563eb" aria-hidden="true" />
                Supabase Family Database
              </h2>
              <span className={`pill-badge ${supabaseStatus === 'connected' ? 'pill-income' : 'pill-brand'}`}>
                {supabaseStatus === 'connected' ? (authUser ? 'Live Synced' : 'DB Ready') : 'Demo Mode'}
              </span>
            </div>
            <p style={{ margin: '0 0 10px', fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
              {supabaseMessage}
            </p>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
                padding: '9px 12px',
                borderRadius: 14,
                background: 'var(--glass-bg-subtle)',
                border: '1px solid var(--glass-border)',
                marginBottom: 12,
              }}
            >
              <span style={{ fontSize: 12, fontWeight: 700 }}>
                Family Invite Code:{' '}
                <strong style={{ color: 'var(--brand-500)', letterSpacing: '0.06em' }}>{state.inviteCode}</strong>
              </span>
              <button
                type="button"
                className="btn-ghost"
                style={{ padding: '4px 10px', minBlockSize: 28, fontSize: 11 }}
                onClick={() => {
                  navigator.clipboard?.writeText(state.inviteCode).catch(() => {});
                  setCopiedCode(true);
                  setTimeout(() => setCopiedCode(false), 1600);
                }}
              >
                <Copy size={12} aria-hidden="true" /> {copiedCode ? 'Copied' : 'Copy'}
              </button>
            </div>
            <button type="button" className="btn-primary" style={{ width: '100%' }} onClick={onOpenSupabase}>
              Connect Supabase DB / Member Login / Join Family
            </button>
          </section>

          <section className="glass-card" style={{ padding: 18 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 12 }}>
              <h2 style={{ fontSize: 16, fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <Users size={18} color="#2563eb" aria-hidden="true" />
                Every Family Member&apos;s Account
              </h2>
              <button type="button" className="btn-primary" style={{ padding: '7px 12px', fontSize: 12 }} onClick={onOpenCreateMember}>
                <UserPlus size={14} aria-hidden="true" /> + New Member
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {state.members.map((m) => {
                const wallet = state.accounts.find((a) => a.ownerMemberId === m.id);
                const spent = state.transactions
                  .filter((t) => t.type === 'expense' && t.memberId === m.id)
                  .reduce((s, t) => s + t.amount, 0);
                return (
                  <div key={m.id} className="tx-row">
                    <span className="cat-badge" style={{ width: 42, height: 42, background: m.avatarColor, fontSize: 20 }}>
                      {m.avatarEmoji}
                    </span>
                    <div style={{ flex: 1, minInlineSize: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <strong style={{ fontSize: 14 }}>{m.displayName}</strong>
                        <span className="member-tag" style={{ textTransform: 'capitalize' }}>{m.role}</span>
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                        {wallet?.name || `${m.displayName}'s Account`} · {m.email || 'Family Profile'}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--expense)', fontWeight: 700, marginTop: 2 }}>
                        Spent: {formatMoney(spent, { compact: true })} / Cap {formatMoney(m.monthlyAllowance, { compact: true })}
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: 15, fontWeight: 800, color: 'var(--brand-500)' }}>
                        {formatMoney(wallet?.balance ?? 0, { compact: true })}
                      </div>
                      {wallet && (
                        <button
                          type="button"
                          className="btn-ghost"
                          style={{ padding: '3px 8px', fontSize: 10, minBlockSize: 24, marginTop: 4 }}
                          onClick={() => setActiveAccountId(wallet.id)}
                        >
                          Select Wallet
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="glass-card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h2 style={{ fontSize: 16, fontWeight: 800 }}>Currency &amp; Liquid Glass Theme</h2>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', justifyContent: 'space-between' }}>
              <div className="segmented-pills">
                {(Object.keys(CURRENCY_META) as CurrencyCode[]).map((code) => (
                  <button
                    key={code}
                    type="button"
                    className="seg-pill"
                    aria-pressed={state.currency === code}
                    onClick={() => setCurrency(code)}
                  >
                    {CURRENCY_META[code].label}
                  </button>
                ))}
              </div>
              <button type="button" className="btn-ghost" onClick={toggleTheme}>
                {theme === 'light' ? 'Dark Smoked Glass' : 'Light Frosted Glass'}
              </button>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button type="button" className="btn-ghost" onClick={resetDemoData}>
                <RotateCcw size={14} aria-hidden="true" />
                Reset Demo Data
              </button>
            </div>
          </section>
        </div>
      )}

      {/* 2. BUDGETS */}
      {subTab === 'budgets' && (
        <>
          <section className="glass-card-strong" style={{ padding: 18, marginTop: -18, position: 'relative', zIndex: 2 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <h2 style={{ fontSize: 16, fontWeight: 800 }}>Budgets Summary</h2>
              <span className="pill-badge pill-brand">Dec 2026</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <BudgetRing percent={overallPct} />
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 15, fontWeight: 800 }}>My Family Budget</div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                  {formatMoney(totalSpent, { compact: true })} from {formatMoney(totalLimit, { compact: true })}
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 17, fontWeight: 800, color: totalRemaining >= 0 ? 'var(--income)' : 'var(--expense)' }}>
                  {formatMoney(totalRemaining, { compact: true })}
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                  {totalRemaining >= 0 ? 'Remaining' : 'Over cap'}
                </div>
              </div>
            </div>
          </section>

          <section style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {budgetRows.map(({ budget, cat, spent, remaining, pct }) => {
              if (!cat) return null;
              const isEditing = editingBudgetCat === cat.id;
              return (
                <article key={budget.id} className="glass-card" style={{ padding: 14 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <CategoryIcon icon={cat.icon} color={cat.color} />
                    <div style={{ flex: 1, minInlineSize: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                        <strong style={{ fontSize: 14, fontWeight: 800 }}>{cat.name}</strong>
                        <span style={{ fontSize: 14, fontWeight: 800, color: remaining >= 0 ? 'var(--income)' : 'var(--expense)' }}>
                          {formatMoney(Math.abs(remaining), { compact: true })}
                        </span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 11, color: 'var(--text-muted)', marginTop: 2, marginBottom: 8 }}>
                        <span>{formatMoney(spent, { compact: true })} from {formatMoney(budget.limitAmount, { compact: true })}</span>
                        <span>{remaining >= 0 ? 'Remaining' : 'Over budget'}</span>
                      </div>
                      <div className="progress-track">
                        <div className="progress-fill" style={{ width: `${pct}%`, background: remaining < 0 ? '#EF4444' : cat.color }} />
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 8 }}>
                    {isEditing ? (
                      <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                        <input type="number" className="glass-input" style={{ width: 100, padding: '6px 10px' }} value={budgetDraft} onChange={(e) => setBudgetDraft(e.target.value)} />
                        <button
                          type="button"
                          className="btn-primary"
                          style={{ padding: '6px 12px', minBlockSize: 32 }}
                          onClick={async () => {
                            await updateBudgetLimit(cat.id, Number.parseFloat(budgetDraft));
                            setEditingBudgetCat(null);
                          }}
                        >
                          Save
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        className="btn-ghost"
                        style={{ padding: '4px 10px', fontSize: 11, minBlockSize: 28 }}
                        onClick={() => {
                          setEditingBudgetCat(cat.id);
                          setBudgetDraft(String(budget.limitAmount));
                        }}
                      >
                        Edit Cap
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </section>
        </>
      )}

      {/* 3. FAMILY NOTES */}
      {subTab === 'notes' && (
        <>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-secondary)' }}>
              Shared household bills, grocery budgets &amp; reminders
            </span>
            <button type="button" className="btn-primary" style={{ padding: '8px 14px', fontSize: 13 }} onClick={() => onOpenAdd('note')}>
              <Plus size={15} aria-hidden="true" /> New Note
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {sortedNotes.map((n) => {
              const author = state.members.find((m) => m.id === n.authorMemberId);
              return (
                <article key={n.id} className={`note-card ${n.isPinned ? 'pinned' : ''} ${n.isCompleted ? 'completed' : ''}`}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <button
                        type="button"
                        aria-label={n.isCompleted ? 'Mark incomplete' : 'Mark complete'}
                        onClick={() => toggleNoteComplete(n.id)}
                        style={{
                          width: 28,
                          height: 28,
                          minBlockSize: 28,
                          minInlineSize: 28,
                          borderRadius: 10,
                          border: `2px solid ${n.isCompleted ? '#16a34a' : 'var(--brand-500)'}`,
                          background: n.isCompleted ? '#16a34a' : 'transparent',
                          color: '#fff',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        {n.isCompleted && <Check size={14} aria-hidden="true" />}
                      </button>
                      <div>
                        <div style={{ fontSize: 14, fontWeight: 800, textDecoration: n.isCompleted ? 'line-through' : 'none' }}>
                          {n.title}
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                          {author?.avatarEmoji} {author?.displayName} · {n.noteType.toUpperCase()}
                          {n.dueDate ? ` · Due ${n.dueDate}` : ''}
                        </div>
                      </div>
                    </div>
                    {n.linkedAmount ? <span className="pill-badge pill-brand">{formatMoney(n.linkedAmount, { compact: true })}</span> : null}
                  </div>
                  {n.body && <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.45 }}>{n.body}</p>}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginTop: 4 }}>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button type="button" className="btn-ghost" style={{ padding: '4px 10px', fontSize: 11, minBlockSize: 30 }} onClick={() => toggleNotePin(n.id)}>
                        <Pin size={12} aria-hidden="true" /> {n.isPinned ? 'Unpin' : 'Pin'}
                      </button>
                      {!n.isCompleted && (
                        <button type="button" className="btn-ghost" style={{ padding: '4px 10px', fontSize: 11, minBlockSize: 30, color: 'var(--brand-500)' }} onClick={() => convertNoteToTransaction(n.id)}>
                          <ArrowRightCircle size={12} aria-hidden="true" /> Log as Expense
                        </button>
                      )}
                    </div>
                    <button type="button" aria-label={`Delete ${n.title}`} onClick={() => deleteNote(n.id)} style={{ border: 'none', background: 'transparent', color: 'var(--text-muted)', minBlockSize: 30, minInlineSize: 30 }}>
                      <Trash2 size={14} aria-hidden="true" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}

      {/* 4. CATEGORIES */}
      {subTab === 'manage-categories' && (
        <section className="glass-card-strong" style={{ padding: 18, marginTop: -18, position: 'relative', zIndex: 2 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', borderBottom: '1px solid var(--divider)', marginBottom: 14 }}>
            {(['expense', 'income'] as const).map((seg) => (
              <button
                key={seg}
                type="button"
                onClick={() => setCatSegment(seg)}
                style={{
                  border: 'none',
                  borderBottom: catSegment === seg ? '3px solid var(--brand-500)' : '3px solid transparent',
                  background: 'transparent',
                  padding: '10px 8px',
                  fontSize: 14,
                  fontWeight: 800,
                  color: catSegment === seg ? 'var(--brand-500)' : 'var(--text-muted)',
                }}
              >
                {seg === 'expense' ? 'Expenses' : 'Income'}
              </button>
            ))}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {state.categories
              .filter((c) => c.type === catSegment)
              .map((cat) => (
                <div key={cat.id} className="tx-row">
                  <CategoryIcon icon={cat.icon} color={cat.color} />
                  <strong style={{ fontSize: 15, fontWeight: 700 }}>{cat.name}</strong>
                </div>
              ))}
          </div>
          <form onSubmit={handleAddCategory} style={{ display: 'flex', gap: 8, marginTop: 14 }}>
            <input type="text" className="glass-input" placeholder={`Add ${catSegment} category...`} value={newCatName} onChange={(e) => setNewCatName(e.target.value)} />
            <button type="submit" className="btn-primary">Add</button>
          </form>
        </section>
      )}
    </div>
  );
};
