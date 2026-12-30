import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { Capacitor } from '@capacitor/core';
import { CURRENCY_META, INITIAL_DEMO_STATE } from '../data/demoData';
import {
  getSupabaseClient,
  loadSupabaseConfig,
  saveSupabaseConfig,
  testSupabaseConnection,
} from '../lib/supabase';
import {
  fetchUserHouseholdBundle,
  rpcAddFamilyMemberWithAccount,
  rpcCreateFamilyHousehold,
  rpcJoinFamilyHousehold,
  signInFamilyUser,
  signOutFamilyUser,
  signUpFamilyUser,
  type CreateHouseholdInput,
  type JoinHouseholdInput,
} from './supabaseSync';
import type {
  Account,
  AuthUserSummary,
  Budget,
  Category,
  CurrencyCode,
  FamilyMember,
  FamilyNote,
  KinFlowState,
  MemberRole,
  SupabaseConfig,
  ThemeMode,
  Transaction,
} from '../types/cashflow';

const STATE_STORAGE_KEY = 'kinflow_family_state_v2';
const THEME_STORAGE_KEY = 'kinflow_theme_v1';

export interface NewFamilyMemberInput {
  displayName: string;
  role: MemberRole;
  avatarEmoji: string;
  avatarColor: string;
  monthlyAllowance: number;
  initialBalance: number;
  email?: string;
}

interface CashflowContextValue {
  state: KinFlowState;
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  supabaseConfig: SupabaseConfig;
  supabaseStatus: 'offline' | 'connected' | 'error';
  supabaseMessage: string;
  authUser: AuthUserSummary | null;
  syncingCloud: boolean;
  updateSupabaseConfig: (cfg: SupabaseConfig) => Promise<{ ok: boolean; message: string }>;
  signUpWithSupabase: (email: string, password: string) => Promise<{ ok: boolean; message: string }>;
  signInWithSupabase: (email: string, password: string) => Promise<{ ok: boolean; message: string }>;
  signOutFromSupabase: () => Promise<void>;
  createFamilyHousehold: (input: CreateHouseholdInput) => Promise<{ ok: boolean; message: string; inviteCode?: string }>;
  joinFamilyHousehold: (input: JoinHouseholdInput) => Promise<{ ok: boolean; message: string }>;
  refreshFromSupabase: () => Promise<void>;
  setActiveAccountId: (accountId: string) => void;
  setActiveMemberId: (memberId: string) => void;
  setCurrency: (currency: CurrencyCode) => void;
  formatMoney: (amountUsd: number, opts?: { signed?: boolean; compact?: boolean }) => string;
  addTransaction: (tx: Omit<Transaction, 'id'>) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;
  addNote: (note: Omit<FamilyNote, 'id' | 'createdAt'>) => Promise<void>;
  toggleNoteComplete: (id: string) => Promise<void>;
  toggleNotePin: (id: string) => Promise<void>;
  deleteNote: (id: string) => Promise<void>;
  convertNoteToTransaction: (noteId: string) => Promise<void>;
  updateBudgetLimit: (categoryId: string, limitAmount: number) => Promise<void>;
  addCategory: (cat: Omit<Category, 'id' | 'sortOrder'>) => Promise<void>;
  addFamilyMemberWithAccount: (input: NewFamilyMemberInput) => Promise<void>;
  addSharedAccount: (name: string, type: Account['accountType'], balance: number, color: string) => Promise<void>;
  resetDemoData: () => void;
}

const CashflowContext = createContext<CashflowContextValue | null>(null);

function triggerHaptic(style: ImpactStyle = ImpactStyle.Light) {
  if (Capacitor.isNativePlatform()) {
    Haptics.impact({ style }).catch(() => {});
  }
}

function loadInitialState(): KinFlowState {
  try {
    const raw = localStorage.getItem(STATE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as KinFlowState;
      if (parsed?.accounts?.length && parsed?.categories?.length && parsed?.members?.length) {
        return parsed;
      }
    }
  } catch {
    // fallback
  }
  return INITIAL_DEMO_STATE;
}

function loadInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // ignore
  }
  return 'light';
}

export const CashflowProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<KinFlowState>(loadInitialState);
  const [theme, setThemeState] = useState<ThemeMode>(loadInitialTheme);
  const [supabaseConfig, setSupabaseConfigState] = useState<SupabaseConfig>(loadSupabaseConfig);
  const [supabaseStatus, setSupabaseStatus] = useState<'offline' | 'connected' | 'error'>('offline');
  const [supabaseMessage, setSupabaseMessage] = useState<string>('Local Family Demo Mode — connect Supabase for live cloud sync');
  const [authUser, setAuthUser] = useState<AuthUserSummary | null>(null);
  const [syncingCloud, setSyncingCloud] = useState(false);

  const isLiveCloud = supabaseStatus === 'connected' && Boolean(state.householdId) && state.householdId !== 'demo-household';

  useEffect(() => {
    try {
      localStorage.setItem(STATE_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore
    }
  }, [state]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  const refreshFromSupabase = useCallback(async () => {
    const client = getSupabaseClient(supabaseConfig);
    if (!client) return;
    setSyncingCloud(true);
    try {
      const bundle = await fetchUserHouseholdBundle(client, supabaseConfig.householdId || undefined);
      if (bundle) {
        setState(bundle);
        if (bundle.householdId !== supabaseConfig.householdId) {
          const nextCfg = { ...supabaseConfig, householdId: bundle.householdId };
          saveSupabaseConfig(nextCfg);
          setSupabaseConfigState(nextCfg);
        }
      }
    } finally {
      setSyncingCloud(false);
    }
  }, [supabaseConfig]);

  // Manage Supabase Auth session + Live Realtime channel
  useEffect(() => {
    const client = getSupabaseClient(supabaseConfig);
    if (!client) {
      setSupabaseStatus('offline');
      setAuthUser(null);
      setSupabaseMessage('Local Family Demo Mode — connect Supabase to sync across family devices');
      return;
    }

    let cancelled = false;

    testSupabaseConnection(supabaseConfig).then((res) => {
      if (cancelled) return;
      if (res.ok) {
        setSupabaseStatus('connected');
        setSupabaseMessage(res.message);
      } else {
        setSupabaseStatus('error');
        setSupabaseMessage(res.message);
      }
    });

    client.auth.getSession().then(({ data }) => {
      if (cancelled) return;
      const u = data.session?.user;
      if (u?.email) {
        setAuthUser({ id: u.id, email: u.email });
        refreshFromSupabase();
      } else {
        setAuthUser(null);
      }
    });

    const { data: authSub } = client.auth.onAuthStateChange((_evt, session) => {
      const u = session?.user;
      if (u?.email) {
        setAuthUser({ id: u.id, email: u.email });
        refreshFromSupabase();
      } else {
        setAuthUser(null);
      }
    });

    const channel = client
      .channel('kinflow-family-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'transactions' }, () => {
        refreshFromSupabase();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'accounts' }, () => {
        refreshFromSupabase();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'household_members' }, () => {
        refreshFromSupabase();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'family_notes' }, () => {
        refreshFromSupabase();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'budgets' }, () => {
        refreshFromSupabase();
      })
      .subscribe();

    return () => {
      cancelled = true;
      authSub.subscription.unsubscribe();
      client.removeChannel(channel);
    };
  }, [supabaseConfig.url, supabaseConfig.anonKey]);

  const setTheme = useCallback((next: ThemeMode) => {
    setThemeState(next);
    triggerHaptic(ImpactStyle.Light);
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => (prev === 'light' ? 'dark' : 'light'));
    triggerHaptic(ImpactStyle.Light);
  }, []);

  const updateSupabaseConfig = useCallback(async (cfg: SupabaseConfig) => {
    saveSupabaseConfig(cfg);
    setSupabaseConfigState(cfg);
    if (!cfg.url.trim() || !cfg.anonKey.trim()) {
      setSupabaseStatus('offline');
      setAuthUser(null);
      setSupabaseMessage('Switched to Local Family Demo Mode');
      return { ok: true, message: 'Switched to Local Demo Mode.' };
    }
    const res = await testSupabaseConnection(cfg);
    setSupabaseStatus(res.ok ? 'connected' : 'error');
    setSupabaseMessage(res.message);
    return res;
  }, []);

  const signUpWithSupabase = useCallback(
    async (email: string, password: string) => {
      const client = getSupabaseClient(supabaseConfig);
      if (!client) return { ok: false, message: 'Connect your Supabase URL & Anon Key first.' };
      try {
        const res = await signUpFamilyUser(client, email, password);
        if (res.user?.email) {
          setAuthUser({ id: res.user.id, email: res.user.email });
        }
        return {
          ok: true,
          message: res.session
            ? 'Account created & signed in! Now create or join your family.'
            : 'Account created! Check your email confirmation link (or disable email confirm in Supabase Auth for instant dev login).',
        };
      } catch (err) {
        return { ok: false, message: err instanceof Error ? err.message : 'Sign up failed' };
      }
    },
    [supabaseConfig]
  );

  const signInWithSupabase = useCallback(
    async (email: string, password: string) => {
      const client = getSupabaseClient(supabaseConfig);
      if (!client) return { ok: false, message: 'Connect your Supabase URL & Anon Key first.' };
      try {
        const res = await signInFamilyUser(client, email, password);
        if (res.user?.email) {
          setAuthUser({ id: res.user.id, email: res.user.email });
        }
        await refreshFromSupabase();
        return { ok: true, message: 'Signed in to your family workspace!' };
      } catch (err) {
        return { ok: false, message: err instanceof Error ? err.message : 'Sign in failed' };
      }
    },
    [supabaseConfig, refreshFromSupabase]
  );

  const signOutFromSupabase = useCallback(async () => {
    const client = getSupabaseClient(supabaseConfig);
    if (client) {
      await signOutFamilyUser(client).catch(() => {});
    }
    setAuthUser(null);
  }, [supabaseConfig]);

  const createFamilyHousehold = useCallback(
    async (input: CreateHouseholdInput) => {
      const client = getSupabaseClient(supabaseConfig);
      if (!client || !authUser) {
        return { ok: false, message: 'Sign in with Supabase first to create a cloud family household.' };
      }
      try {
        const res = await rpcCreateFamilyHousehold(client, input);
        const nextCfg = { ...supabaseConfig, householdId: res.household_id };
        saveSupabaseConfig(nextCfg);
        setSupabaseConfigState(nextCfg);
        await refreshFromSupabase();
        return {
          ok: true,
          inviteCode: res.invite_code,
          message: `Family "${input.householdName}" created! Share invite code ${res.invite_code} with your family.`,
        };
      } catch (err) {
        return { ok: false, message: err instanceof Error ? err.message : 'Failed to create family household' };
      }
    },
    [supabaseConfig, authUser, refreshFromSupabase]
  );

  const joinFamilyHousehold = useCallback(
    async (input: JoinHouseholdInput) => {
      const client = getSupabaseClient(supabaseConfig);
      if (!client || !authUser) {
        return { ok: false, message: 'Sign in with Supabase first to join a family household.' };
      }
      try {
        const res = await rpcJoinFamilyHousehold(client, input);
        const nextCfg = { ...supabaseConfig, householdId: res.household_id };
        saveSupabaseConfig(nextCfg);
        setSupabaseConfigState(nextCfg);
        await refreshFromSupabase();
        return {
          ok: true,
          message: `Welcome ${input.displayName}! Your personal family account wallet has been created and synced.`,
        };
      } catch (err) {
        return { ok: false, message: err instanceof Error ? err.message : 'Failed to join family household' };
      }
    },
    [supabaseConfig, authUser, refreshFromSupabase]
  );

  const setActiveAccountId = useCallback((accountId: string) => {
    setState((prev) => {
      const acc = prev.accounts.find((a) => a.id === accountId);
      return {
        ...prev,
        activeAccountId: accountId,
        activeMemberId: acc?.ownerMemberId ? acc.ownerMemberId : prev.activeMemberId,
      };
    });
    triggerHaptic(ImpactStyle.Light);
  }, []);

  const setActiveMemberId = useCallback((memberId: string) => {
    setState((prev) => {
      const ownedAcc = prev.accounts.find((a) => a.ownerMemberId === memberId);
      return {
        ...prev,
        activeMemberId: memberId,
        activeAccountId: ownedAcc ? ownedAcc.id : prev.activeAccountId,
      };
    });
    triggerHaptic(ImpactStyle.Light);
  }, []);

  const setCurrency = useCallback(
    (currency: CurrencyCode) => {
      setState((prev) => ({ ...prev, currency }));
      triggerHaptic(ImpactStyle.Light);
      const client = getSupabaseClient(supabaseConfig);
      if (client && isLiveCloud) {
        client.from('households').update({ currency }).eq('id', state.householdId).then(() => {});
      }
    },
    [supabaseConfig, isLiveCloud, state.householdId]
  );

  const formatMoney = useCallback(
    (amountUsd: number, opts?: { signed?: boolean; compact?: boolean }) => {
      const meta = CURRENCY_META[state.currency];
      // In live Supabase mode, amounts are stored directly in household currency; in demo mode, convert from USD baseline
      const converted = isLiveCloud ? amountUsd : amountUsd * meta.rateFromUsd;
      const absVal = Math.abs(converted);
      const isIdr = state.currency === 'IDR';

      const formatted = new Intl.NumberFormat(meta.locale, {
        minimumFractionDigits: isIdr || opts?.compact ? 0 : 2,
        maximumFractionDigits: isIdr || opts?.compact ? 0 : 2,
        notation: opts?.compact && absVal >= 1000000 ? 'compact' : 'standard',
      }).format(absVal);

      const sign = opts?.signed ? (converted >= 0 ? '+' : '-') : converted < 0 ? '-' : '';
      return `${sign}${meta.symbol}${formatted}`;
    },
    [state.currency, isLiveCloud]
  );

  const addTransaction = useCallback(
    async (tx: Omit<Transaction, 'id'>) => {
      const tempId = `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const newTx: Transaction = { ...tx, id: tempId };
      triggerHaptic(ImpactStyle.Medium);

      setState((prev) => {
        const delta = tx.type === 'income' ? tx.amount : -tx.amount;
        return {
          ...prev,
          transactions: [newTx, ...prev.transactions],
          accounts: prev.accounts.map((acc) =>
            acc.id === tx.accountId
              ? {
                  ...acc,
                  balance: Number((acc.balance + delta).toFixed(2)),
                  monthlyDelta: Number((acc.monthlyDelta + delta).toFixed(2)),
                }
              : acc
          ),
        };
      });

      const client = getSupabaseClient(supabaseConfig);
      if (client && isLiveCloud) {
        const { error } = await client.from('transactions').insert({
          household_id: state.householdId,
          account_id: tx.accountId,
          category_id: tx.categoryId || null,
          member_id: tx.memberId || null,
          type: tx.type,
          amount: tx.amount,
          title: tx.title,
          note: tx.note,
          occurred_at: tx.occurredAt,
        });
        if (!error) await refreshFromSupabase();
      }
    },
    [supabaseConfig, isLiveCloud, state.householdId, refreshFromSupabase]
  );

  const deleteTransaction = useCallback(
    async (id: string) => {
      triggerHaptic(ImpactStyle.Light);
      setState((prev) => {
        const target = prev.transactions.find((t) => t.id === id);
        if (!target) return prev;
        const revertDelta = target.type === 'income' ? -target.amount : target.amount;
        return {
          ...prev,
          transactions: prev.transactions.filter((t) => t.id !== id),
          accounts: prev.accounts.map((acc) =>
            acc.id === target.accountId
              ? { ...acc, balance: Number((acc.balance + revertDelta).toFixed(2)) }
              : acc
          ),
        };
      });

      const client = getSupabaseClient(supabaseConfig);
      if (client && isLiveCloud) {
        await client.from('transactions').delete().eq('id', id);
      }
    },
    [supabaseConfig, isLiveCloud]
  );

  const addNote = useCallback(
    async (note: Omit<FamilyNote, 'id' | 'createdAt'>) => {
      const created: FamilyNote = {
        ...note,
        id: `note-${Date.now()}`,
        createdAt: new Date().toISOString(),
      };
      triggerHaptic(ImpactStyle.Light);
      setState((prev) => ({
        ...prev,
        notes: [created, ...prev.notes],
      }));

      const client = getSupabaseClient(supabaseConfig);
      if (client && isLiveCloud) {
        const { error } = await client.from('family_notes').insert({
          household_id: state.householdId,
          author_member_id: note.authorMemberId || null,
          title: note.title,
          body: note.body,
          note_type: note.noteType,
          linked_amount: note.linkedAmount ?? null,
          due_date: note.dueDate ?? null,
          is_pinned: note.isPinned,
          is_completed: note.isCompleted,
        });
        if (!error) await refreshFromSupabase();
      }
    },
    [supabaseConfig, isLiveCloud, state.householdId, refreshFromSupabase]
  );

  const toggleNoteComplete = useCallback(
    async (id: string) => {
      triggerHaptic(ImpactStyle.Light);
      let nextCompleted = false;
      setState((prev) => ({
        ...prev,
        notes: prev.notes.map((n) => {
          if (n.id === id) {
            nextCompleted = !n.isCompleted;
            return { ...n, isCompleted: nextCompleted };
          }
          return n;
        }),
      }));
      const client = getSupabaseClient(supabaseConfig);
      if (client && isLiveCloud) {
        await client.from('family_notes').update({ is_completed: nextCompleted }).eq('id', id);
      }
    },
    [supabaseConfig, isLiveCloud]
  );

  const toggleNotePin = useCallback(
    async (id: string) => {
      triggerHaptic(ImpactStyle.Light);
      let nextPinned = false;
      setState((prev) => ({
        ...prev,
        notes: prev.notes.map((n) => {
          if (n.id === id) {
            nextPinned = !n.isPinned;
            return { ...n, isPinned: nextPinned };
          }
          return n;
        }),
      }));
      const client = getSupabaseClient(supabaseConfig);
      if (client && isLiveCloud) {
        await client.from('family_notes').update({ is_pinned: nextPinned }).eq('id', id);
      }
    },
    [supabaseConfig, isLiveCloud]
  );

  const deleteNote = useCallback(
    async (id: string) => {
      triggerHaptic(ImpactStyle.Light);
      setState((prev) => ({
        ...prev,
        notes: prev.notes.filter((n) => n.id !== id),
      }));
      const client = getSupabaseClient(supabaseConfig);
      if (client && isLiveCloud) {
        await client.from('family_notes').delete().eq('id', id);
      }
    },
    [supabaseConfig, isLiveCloud]
  );

  const convertNoteToTransaction = useCallback(
    async (noteId: string) => {
      const note = state.notes.find((n) => n.id === noteId);
      if (!note) return;
      const authorWallet = state.accounts.find((a) => a.ownerMemberId === note.authorMemberId);
      const expenseCats = state.categories.filter((c) => c.type === 'expense');
      const fallbackCat = expenseCats[0]?.id || '';
      const matchedCat =
        expenseCats.find((c) =>
          note.noteType === 'grocery'
            ? c.name.toLowerCase().includes('food')
            : note.noteType === 'bill'
              ? c.name.toLowerCase().includes('home')
              : c.name.toLowerCase().includes('shop')
        )?.id || fallbackCat;

      await addTransaction({
        accountId: authorWallet?.id || state.activeAccountId,
        categoryId: matchedCat,
        memberId: note.authorMemberId,
        type: 'expense',
        amount: note.linkedAmount && note.linkedAmount > 0 ? note.linkedAmount : 50,
        title: note.title,
        note: note.body || 'Logged from Family Cashflow Note',
        occurredAt: new Date().toISOString(),
      });

      await toggleNoteComplete(noteId);
    },
    [addTransaction, toggleNoteComplete, state.accounts, state.activeAccountId, state.categories, state.notes]
  );

  const updateBudgetLimit = useCallback(
    async (categoryId: string, limitAmount: number) => {
      if (!Number.isFinite(limitAmount) || limitAmount <= 0) return;
      const monthKey = new Date().toISOString().slice(0, 7);
      setState((prev) => {
        const exists = prev.budgets.some((b) => b.categoryId === categoryId);
        const nextBudgets: Budget[] = exists
          ? prev.budgets.map((b) => (b.categoryId === categoryId ? { ...b, limitAmount } : b))
          : [
              ...prev.budgets,
              {
                id: `bud-${Date.now()}`,
                categoryId,
                monthKey,
                limitAmount,
                alertThresholdPct: 80,
              },
            ];
        return { ...prev, budgets: nextBudgets };
      });

      const client = getSupabaseClient(supabaseConfig);
      if (client && isLiveCloud) {
        await client.from('budgets').upsert(
          {
            household_id: state.householdId,
            category_id: categoryId,
            month_key: monthKey,
            limit_amount: limitAmount,
          },
          { onConflict: 'household_id,category_id,month_key' }
        );
      }
    },
    [supabaseConfig, isLiveCloud, state.householdId]
  );

  const addCategory = useCallback(
    async (cat: Omit<Category, 'id' | 'sortOrder'>) => {
      setState((prev) => ({
        ...prev,
        categories: [
          ...prev.categories,
          {
            ...cat,
            id: `cat-${Date.now()}`,
            sortOrder: prev.categories.length + 1,
          },
        ],
      }));
      const client = getSupabaseClient(supabaseConfig);
      if (client && isLiveCloud) {
        const { error } = await client.from('categories').insert({
          household_id: state.householdId,
          name: cat.name,
          type: cat.type,
          icon: cat.icon,
          color: cat.color,
          sort_order: state.categories.length + 1,
        });
        if (!error) await refreshFromSupabase();
      }
    },
    [supabaseConfig, isLiveCloud, state.householdId, state.categories.length, refreshFromSupabase]
  );

  // Create BOTH a Family Member AND their Dedicated Personal Account Wallet
  const addFamilyMemberWithAccount = useCallback(
    async (input: NewFamilyMemberInput) => {
      triggerHaptic(ImpactStyle.Medium);
      const client = getSupabaseClient(supabaseConfig);

      if (client && isLiveCloud) {
        await rpcAddFamilyMemberWithAccount(client, {
          householdId: state.householdId,
          displayName: input.displayName,
          role: input.role,
          avatarEmoji: input.avatarEmoji,
          avatarColor: input.avatarColor,
          monthlyAllowance: input.monthlyAllowance,
          initialBalance: input.initialBalance,
          email: input.email,
        });
        await refreshFromSupabase();
        return;
      }

      const memberId = `mem-${Date.now()}`;
      const accountId = `acc-${Date.now()}`;
      const newMember: FamilyMember = {
        id: memberId,
        email: input.email || `${input.displayName.toLowerCase().replace(/\s+/g, '')}@family.local`,
        displayName: input.displayName.trim(),
        role: input.role,
        avatarEmoji: input.avatarEmoji,
        avatarColor: input.avatarColor,
        monthlyAllowance: input.monthlyAllowance,
      };
      const newAccount: Account = {
        id: accountId,
        ownerMemberId: memberId,
        name: `${input.displayName.trim()}'s Account`,
        accountType: 'member_wallet',
        balance: input.initialBalance,
        monthlyDelta: input.initialBalance,
        isPrimary: false,
        accentColor: input.avatarColor,
      };

      setState((prev) => ({
        ...prev,
        members: [...prev.members, newMember],
        accounts: [...prev.accounts, newAccount],
        activeAccountId: accountId,
        activeMemberId: memberId,
      }));
    },
    [supabaseConfig, isLiveCloud, state.householdId, refreshFromSupabase]
  );

  const addSharedAccount = useCallback(
    async (name: string, accountType: Account['accountType'], balance: number, accentColor: string) => {
      const accId = `acc-${Date.now()}`;
      setState((prev) => ({
        ...prev,
        accounts: [
          ...prev.accounts,
          {
            id: accId,
            ownerMemberId: null,
            name: name.trim(),
            accountType,
            balance,
            monthlyDelta: 0,
            isPrimary: false,
            accentColor,
          },
        ],
      }));

      const client = getSupabaseClient(supabaseConfig);
      if (client && isLiveCloud) {
        const { error } = await client.from('accounts').insert({
          household_id: state.householdId,
          owner_member_id: null,
          name: name.trim(),
          account_type: accountType,
          balance,
          is_primary: false,
          accent_color: accentColor,
        });
        if (!error) await refreshFromSupabase();
      }
    },
    [supabaseConfig, isLiveCloud, state.householdId, refreshFromSupabase]
  );

  const resetDemoData = useCallback(() => {
    setState(INITIAL_DEMO_STATE);
    triggerHaptic(ImpactStyle.Medium);
  }, []);

  const value = useMemo<CashflowContextValue>(
    () => ({
      state,
      theme,
      setTheme,
      toggleTheme,
      supabaseConfig,
      supabaseStatus,
      supabaseMessage,
      authUser,
      syncingCloud,
      updateSupabaseConfig,
      signUpWithSupabase,
      signInWithSupabase,
      signOutFromSupabase,
      createFamilyHousehold,
      joinFamilyHousehold,
      refreshFromSupabase,
      setActiveAccountId,
      setActiveMemberId,
      setCurrency,
      formatMoney,
      addTransaction,
      deleteTransaction,
      addNote,
      toggleNoteComplete,
      toggleNotePin,
      deleteNote,
      convertNoteToTransaction,
      updateBudgetLimit,
      addCategory,
      addFamilyMemberWithAccount,
      addSharedAccount,
      resetDemoData,
    }),
    [
      state,
      theme,
      setTheme,
      toggleTheme,
      supabaseConfig,
      supabaseStatus,
      supabaseMessage,
      authUser,
      syncingCloud,
      updateSupabaseConfig,
      signUpWithSupabase,
      signInWithSupabase,
      signOutFromSupabase,
      createFamilyHousehold,
      joinFamilyHousehold,
      refreshFromSupabase,
      setActiveAccountId,
      setActiveMemberId,
      setCurrency,
      formatMoney,
      addTransaction,
      deleteTransaction,
      addNote,
      toggleNoteComplete,
      toggleNotePin,
      deleteNote,
      convertNoteToTransaction,
      updateBudgetLimit,
      addCategory,
      addFamilyMemberWithAccount,
      addSharedAccount,
      resetDemoData,
    ]
  );

  return <CashflowContext.Provider value={value}>{children}</CashflowContext.Provider>;
};

export function useCashflow() {
  const ctx = useContext(CashflowContext);
  if (!ctx) throw new Error('useCashflow must be used inside CashflowProvider');
  return ctx;
}
