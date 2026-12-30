import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Cloud,
  Columns2,
  LayoutGrid,
  Monitor,
  Moon,
  PieChart,
  Plus,
  ReceiptText,
  Smartphone,
  Sun,
  Tablet,
  UserPlus,
  Wallet,
} from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';
import { CashflowProvider, useCashflow } from './services/cashflowStore';
import { useFoldableLayout } from './hooks/useFoldableLayout';
import { OverviewView } from './views/OverviewView';
import { TransactionsView } from './views/TransactionsView';
import { CategorySummaryView } from './views/CategorySummaryView';
import { AnalyticsView } from './views/AnalyticsView';
import { BudgetsHubView } from './views/BudgetsHubView';
import { AddEntryModal } from './components/AddEntryModal';
import { SupabaseModal } from './components/SupabaseModal';
import { CreateFamilyAccountModal } from './components/CreateFamilyAccountModal';
import type { DevicePosture, TabId } from './types/cashflow';

const KinFlowShell: React.FC = () => {
  const { theme, toggleTheme, supabaseStatus, authUser, state } = useCashflow();
  const [activeTab, setActiveTab] = useState<TabId>('overview');
  const [postureOverride, setPostureOverride] = useState<DevicePosture>('auto');
  const [addOpen, setAddOpen] = useState(false);
  const [addInitialMode, setAddInitialMode] = useState<'expense' | 'income' | 'note'>('expense');
  const [supabaseOpen, setSupabaseOpen] = useState(false);
  const [createMemberOpen, setCreateMemberOpen] = useState(false);

  const fold = useFoldableLayout(postureOverride);

  useEffect(() => {
    if (Capacitor.isNativePlatform()) {
      StatusBar.setStyle({ style: theme === 'dark' ? Style.Dark : Style.Light }).catch(() => {});
    }
  }, [theme]);

  const openAddModal = (mode: 'expense' | 'income' | 'note' = 'expense') => {
    setAddInitialMode(mode);
    setAddOpen(true);
  };

  const renderPrimaryPane = () => {
    switch (activeTab) {
      case 'overview':
        return (
          <OverviewView
            onNavigate={setActiveTab}
            onOpenAdd={openAddModal}
            onOpenSupabase={() => setSupabaseOpen(true)}
            onOpenCreateMember={() => setCreateMemberOpen(true)}
          />
        );
      case 'transactions':
        return <TransactionsView onBack={() => setActiveTab('overview')} onNavigate={setActiveTab} />;
      case 'categories':
        return <CategorySummaryView onBack={() => setActiveTab('overview')} />;
      case 'analytics':
        return <AnalyticsView />;
      case 'hub':
        return (
          <BudgetsHubView
            onOpenAdd={openAddModal}
            onOpenSupabase={() => setSupabaseOpen(true)}
            onOpenCreateMember={() => setCreateMemberOpen(true)}
          />
        );
    }
  };

  const renderCompanionPane = () => {
    switch (activeTab) {
      case 'overview':
        return <TransactionsView />;
      case 'transactions':
        return <CategorySummaryView />;
      case 'categories':
        return <AnalyticsView />;
      case 'analytics':
        return (
          <BudgetsHubView
            onOpenAdd={openAddModal}
            onOpenSupabase={() => setSupabaseOpen(true)}
            onOpenCreateMember={() => setCreateMemberOpen(true)}
          />
        );
      case 'hub':
        return (
          <OverviewView
            onNavigate={setActiveTab}
            onOpenAdd={openAddModal}
            onOpenSupabase={() => setSupabaseOpen(true)}
            onOpenCreateMember={() => setCreateMemberOpen(true)}
          />
        );
    }
  };

  const showDualCompanion =
    fold.effectivePosture === 'fold' ||
    fold.effectivePosture === 'duo' ||
    fold.effectivePosture === 'desktop';

  return (
    <>
      <div className="ambient-canvas" aria-hidden="true">
        <div className="ambient-orb ambient-orb-1" />
        <div className="ambient-orb ambient-orb-2" />
      </div>

      <div className="app-outer">
        <div className="posture-bar glass-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span
              className="cat-badge"
              style={{
                width: 34,
                height: 34,
                borderRadius: 11,
                background: 'linear-gradient(135deg,#3b82f6,#1d4ed8)',
              }}
            >
              <Wallet size={17} aria-hidden="true" />
            </span>
            <div>
              <div style={{ fontSize: 14, fontWeight: 800, letterSpacing: '-0.02em' }}>
                KinFlow · {state.householdName}
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600 }}>
                {state.members.length} Family Accounts · {authUser ? authUser.email : 'Demo Mode'} · {fold.effectivePosture.toUpperCase()}
              </div>
            </div>
          </div>

          <div className="posture-chip-group" role="group" aria-label="Device posture preview">
            {(
              [
                { id: 'auto', label: 'Auto', icon: <LayoutGrid size={13} aria-hidden="true" /> },
                { id: 'phone', label: 'Phone', icon: <Smartphone size={13} aria-hidden="true" /> },
                { id: 'fold', label: 'Z Fold', icon: <Tablet size={13} aria-hidden="true" /> },
                { id: 'duo', label: 'Surface Duo', icon: <Columns2 size={13} aria-hidden="true" /> },
                { id: 'desktop', label: 'Desktop', icon: <Monitor size={13} aria-hidden="true" /> },
              ] as Array<{ id: DevicePosture; label: string; icon: React.ReactNode }>
            ).map((p) => (
              <button
                key={p.id}
                type="button"
                className="posture-chip"
                aria-pressed={postureOverride === p.id}
                onClick={() => setPostureOverride(p.id)}
              >
                {p.icon}
                {p.label}
              </button>
            ))}

            <button type="button" className="posture-chip" onClick={() => setCreateMemberOpen(true)}>
              <UserPlus size={13} aria-hidden="true" /> + Member
            </button>

            <button type="button" className="posture-chip" onClick={toggleTheme} aria-label="Toggle glass theme">
              {theme === 'light' ? <Moon size={13} aria-hidden="true" /> : <Sun size={13} aria-hidden="true" />}
              {theme === 'light' ? 'Dark' : 'Light'}
            </button>

            <button
              type="button"
              className="posture-chip"
              onClick={() => setSupabaseOpen(true)}
              style={{ color: supabaseStatus === 'connected' ? '#16a34a' : 'var(--brand-500)' }}
            >
              <Cloud size={13} aria-hidden="true" />
              {supabaseStatus === 'connected' ? 'Supabase Live' : 'Connect Supabase'}
            </button>
          </div>
        </div>

        <main className="workspace-stage">
          <div className="device-frame" data-posture={fold.effectivePosture} data-override={postureOverride}>
            <div className="adaptive-shell">
              <aside className="desktop-rail glass-card" aria-label="Primary navigation">
                <button type="button" className="rail-btn" aria-current={activeTab === 'overview' ? 'page' : undefined} onClick={() => setActiveTab('overview')}>
                  <Wallet size={18} aria-hidden="true" /> Overview
                </button>
                <button type="button" className="rail-btn" aria-current={activeTab === 'transactions' ? 'page' : undefined} onClick={() => setActiveTab('transactions')}>
                  <ReceiptText size={18} aria-hidden="true" /> Transactions
                </button>
                <button type="button" className="rail-btn" aria-current={activeTab === 'categories' ? 'page' : undefined} onClick={() => setActiveTab('categories')}>
                  <PieChart size={18} aria-hidden="true" /> Categories
                </button>
                <button type="button" className="rail-btn" aria-current={activeTab === 'analytics' ? 'page' : undefined} onClick={() => setActiveTab('analytics')}>
                  <BarChart3 size={18} aria-hidden="true" /> Analytics
                </button>
                <button type="button" className="rail-btn" aria-current={activeTab === 'hub' ? 'page' : undefined} onClick={() => setActiveTab('hub')}>
                  <BookOpen size={18} aria-hidden="true" /> Accounts &amp; Budgets
                </button>

                <hr style={{ width: '100%', border: 'none', borderTop: '1px solid var(--divider)', margin: '6px 0' }} />

                <button type="button" className="btn-primary" style={{ width: '100%' }} onClick={() => openAddModal('expense')}>
                  <Plus size={18} aria-hidden="true" /> Add Expense / Note
                </button>
                <button type="button" className="btn-ghost" style={{ width: '100%' }} onClick={() => setCreateMemberOpen(true)}>
                  <UserPlus size={16} aria-hidden="true" /> New Member Account
                </button>
              </aside>

              <div className="pane-column">{renderPrimaryPane()}</div>

              <div className="duo-hinge-seam" aria-hidden="true">
                <div className="duo-hinge-line" />
              </div>

              {showDualCompanion && <div className="pane-column">{renderCompanionPane()}</div>}
            </div>
          </div>

          <nav
            className={`bottom-dock-wrap ${fold.effectivePosture === 'desktop' ? 'hide-bottom-dock' : ''}`}
            aria-label="Mobile navigation"
          >
            <div className="bottom-dock">
              <button type="button" className="dock-btn" aria-current={activeTab === 'overview' ? 'page' : undefined} onClick={() => setActiveTab('overview')}>
                <Wallet size={20} aria-hidden="true" />
                <span>Home</span>
              </button>
              <button type="button" className="dock-btn" aria-current={activeTab === 'categories' ? 'page' : undefined} onClick={() => setActiveTab('categories')}>
                <PieChart size={20} aria-hidden="true" />
                <span>Summary</span>
              </button>
              <button type="button" className="dock-fab" aria-label="Add expense or family note" onClick={() => openAddModal('expense')}>
                <Plus size={26} strokeWidth={2.6} aria-hidden="true" />
              </button>
              <button type="button" className="dock-btn" aria-current={activeTab === 'analytics' ? 'page' : undefined} onClick={() => setActiveTab('analytics')}>
                <BarChart3 size={20} aria-hidden="true" />
                <span>Charts</span>
              </button>
              <button type="button" className="dock-btn" aria-current={activeTab === 'hub' ? 'page' : undefined} onClick={() => setActiveTab('hub')}>
                <LayoutGrid size={20} aria-hidden="true" />
                <span>Accounts</span>
              </button>
            </div>
          </nav>
        </main>
      </div>

      <AddEntryModal open={addOpen} initialMode={addInitialMode} onClose={() => setAddOpen(false)} />
      <SupabaseModal open={supabaseOpen} onClose={() => setSupabaseOpen(false)} />
      <CreateFamilyAccountModal open={createMemberOpen} onClose={() => setCreateMemberOpen(false)} />
    </>
  );
};

export const App: React.FC = () => (
  <CashflowProvider>
    <KinFlowShell />
  </CashflowProvider>
);

export default App;
