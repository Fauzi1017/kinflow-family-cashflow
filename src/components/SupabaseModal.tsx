import React, { useEffect, useId, useRef, useState } from 'react';
import { CheckCircle2, Cloud, Copy, Database, KeyRound, LogOut, Sparkles, Users, X } from 'lucide-react';
import { useCashflow } from '../services/cashflowStore';
import type { CurrencyCode, MemberRole } from '../types/cashflow';

interface SupabaseModalProps {
  open: boolean;
  onClose: () => void;
}

type ModalTab = 'connection' | 'auth' | 'household';

export const SupabaseModal: React.FC<SupabaseModalProps> = ({ open, onClose }) => {
  const {
    state,
    supabaseConfig,
    supabaseStatus,
    supabaseMessage,
    authUser,
    updateSupabaseConfig,
    signUpWithSupabase,
    signInWithSupabase,
    signOutFromSupabase,
    createFamilyHousehold,
    joinFamilyHousehold,
  } = useCashflow();

  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  const [tab, setTab] = useState<ModalTab>('connection');
  const [url, setUrl] = useState(supabaseConfig.url);
  const [anonKey, setAnonKey] = useState(supabaseConfig.anonKey);
  const [householdId, setHouseholdId] = useState(supabaseConfig.householdId);
  const [geminiApiKey, setGeminiApiKey] = useState(supabaseConfig.geminiApiKey);

  // Auth form
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signup');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Create vs Join Household
  const [hhMode, setHhMode] = useState<'create' | 'join'>('create');
  const [householdName, setHouseholdName] = useState('Santoso Family');
  const [currency, setCurrency] = useState<CurrencyCode>('IDR');
  const [memberName, setMemberName] = useState('Dad');
  const [memberRole, setMemberRole] = useState<MemberRole>('parent');
  const [inviteCode, setInviteCode] = useState('');
  const [startingBalance, setStartingBalance] = useState('5000000');

  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [copiedInvite, setCopiedInvite] = useState(false);

  useEffect(() => {
    setUrl(supabaseConfig.url);
    setAnonKey(supabaseConfig.anonKey);
    setHouseholdId(supabaseConfig.householdId);
    setGeminiApiKey(supabaseConfig.geminiApiKey);
  }, [supabaseConfig]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const onCloseEvt = () => {
      dialog.returnValue = '';
      onClose();
    };
    dialog.addEventListener('close', onCloseEvt);
    return () => dialog.removeEventListener('close', onCloseEvt);
  }, [onClose]);

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback('');
    try {
      const res = await updateSupabaseConfig({ url, anonKey, householdId, geminiApiKey });
      setFeedback(res.message);
      if (res.ok && url.trim() && anonKey.trim()) {
        setTab('auth');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback('');
    try {
      const res =
        authMode === 'signup'
          ? await signUpWithSupabase(email, password)
          : await signInWithSupabase(email, password);
      setFeedback(res.message);
      if (res.ok) setTab('household');
    } finally {
      setBusy(false);
    }
  };

  const handleHouseholdSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback('');
    try {
      if (hhMode === 'create') {
        const res = await createFamilyHousehold({
          householdName,
          currency,
          displayName: memberName,
          avatarEmoji: '👨🏻',
          initialFamilyBalance: Number.parseFloat(startingBalance) || 0,
          initialPersonalBalance: 0,
        });
        setFeedback(res.message);
      } else {
        const res = await joinFamilyHousehold({
          inviteCode,
          displayName: memberName,
          role: memberRole,
          avatarEmoji: memberRole === 'kid' ? '🧒🏻' : '👩🏻',
          avatarColor: memberRole === 'kid' ? '#10B981' : '#EC4899',
          initialBalance: Number.parseFloat(startingBalance) || 0,
        });
        setFeedback(res.message);
      }
    } finally {
      setBusy(false);
    }
  };

  const copyInviteCode = () => {
    navigator.clipboard?.writeText(state.inviteCode).catch(() => {});
    setCopiedInvite(true);
    setTimeout(() => setCopiedInvite(false), 1800);
  };

  return (
    <dialog
      ref={dialogRef}
      className="glass-dialog"
      aria-labelledby={titleId}
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div className="dialog-inner">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span className="cat-badge" style={{ width: 38, height: 38, background: 'linear-gradient(135deg,#10b981,#059669)' }}>
              <Database size={18} aria-hidden="true" />
            </span>
            <div>
              <h1 id={titleId} style={{ fontSize: 18, fontWeight: 800 }}>
                Supabase Family Database
              </h1>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                {supabaseStatus === 'connected'
                  ? authUser
                    ? `Signed in: ${authUser.email}`
                    : 'Connected — Sign in to sync family'
                  : 'Connect Supabase URL & Key to sync live'}
              </div>
            </div>
          </div>
          <button type="button" className="icon-btn" aria-label="Close settings" onClick={() => dialogRef.current?.close()}>
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {/* 3-Step Supabase Flow Tabs */}
        <div className="segmented-pills" style={{ width: '100%', display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)' }}>
          <button type="button" className="seg-pill" aria-pressed={tab === 'connection'} onClick={() => setTab('connection')}>
            1. Connect DB
          </button>
          <button type="button" className="seg-pill" aria-pressed={tab === 'auth'} onClick={() => setTab('auth')}>
            2. Member Auth
          </button>
          <button type="button" className="seg-pill" aria-pressed={tab === 'household'} onClick={() => setTab('household')}>
            3. Family Sync
          </button>
        </div>

        <div
          style={{
            padding: 12,
            borderRadius: 16,
            background: supabaseStatus === 'connected' ? 'var(--income-soft)' : 'rgba(37,99,235,0.08)',
            fontSize: 12,
            lineHeight: 1.45,
            display: 'flex',
            alignItems: 'flex-start',
            gap: 8,
          }}
        >
          {supabaseStatus === 'connected' ? <CheckCircle2 size={16} color="#16a34a" /> : <Cloud size={16} color="#2563eb" />}
          <span>{feedback || supabaseMessage}</span>
        </div>

        {/* TAB 1: SUPABASE CONNECTION */}
        {tab === 'connection' && (
          <form onSubmit={handleSaveConfig} style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12, fontWeight: 700 }}>
              Supabase Project URL
              <input
                type="url"
                className="glass-input"
                placeholder="https://your-project-ref.supabase.co"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
              />
            </label>

            <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12, fontWeight: 700 }}>
              Supabase Anon Public Key
              <input
                type="password"
                className="glass-input"
                placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6..."
                value={anonKey}
                onChange={(e) => setAnonKey(e.target.value)}
              />
            </label>

            <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12, fontWeight: 700 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Sparkles size={13} color="#2563eb" />
                Google AI Studio Gemini API Key (optional)
              </span>
              <input
                type="password"
                className="glass-input"
                placeholder="AIza... (smart natural-language note parsing)"
                value={geminiApiKey}
                onChange={(e) => setGeminiApiKey(e.target.value)}
              />
            </label>

            <div style={{ fontSize: 11, color: 'var(--text-muted)', lineHeight: 1.45 }}>
              First run <code>supabase/schema.sql</code> in your Supabase SQL Editor so tables, RLS, and family account RPCs are created.
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button type="button" className="btn-ghost" onClick={() => dialogRef.current?.close()}>
                Close
              </button>
              <button type="submit" className="btn-primary" disabled={busy}>
                {busy ? 'Testing...' : 'Save & Test Database'}
              </button>
            </div>
          </form>
        )}

        {/* TAB 2: MEMBER LOGIN / SIGN UP */}
        {tab === 'auth' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {authUser ? (
              <div className="glass-card" style={{ padding: 14, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 800 }}>Signed in as {authUser.email}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Ready to create or join your family workspace</div>
                </div>
                <button type="button" className="btn-ghost" onClick={signOutFromSupabase}>
                  <LogOut size={14} aria-hidden="true" /> Sign Out
                </button>
              </div>
            ) : (
              <form onSubmit={handleAuthSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
                <div className="segmented-pills" style={{ width: '100%', display: 'grid', gridTemplateColumns: '1fr 1fr' }}>
                  <button type="button" className="seg-pill" aria-pressed={authMode === 'signup'} onClick={() => setAuthMode('signup')}>
                    Register Member
                  </button>
                  <button type="button" className="seg-pill" aria-pressed={authMode === 'signin'} onClick={() => setAuthMode('signin')}>
                    Sign In
                  </button>
                </div>

                <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12, fontWeight: 700 }}>
                  Email Address
                  <input
                    type="email"
                    required
                    className="glass-input"
                    placeholder="dad@family.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </label>

                <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12, fontWeight: 700 }}>
                  Password (min 6 chars)
                  <input
                    type="password"
                    required
                    minLength={6}
                    className="glass-input"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </label>

                <button type="submit" className="btn-primary" disabled={busy}>
                  <KeyRound size={15} aria-hidden="true" />
                  {busy ? 'Please wait...' : authMode === 'signup' ? 'Create Supabase Account' : 'Sign In'}
                </button>
              </form>
            )}
          </div>
        )}

        {/* TAB 3: CREATE FAMILY OR JOIN FAMILY VIA INVITE CODE */}
        {tab === 'household' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '10px 14px',
                borderRadius: 16,
                background: 'var(--glass-bg-subtle)',
                border: '1px solid var(--glass-border)',
              }}
            >
              <div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 700 }}>CURRENT FAMILY INVITE CODE</div>
                <div style={{ fontSize: 16, fontWeight: 800, letterSpacing: '0.08em', color: 'var(--brand-500)' }}>
                  {state.inviteCode}
                </div>
              </div>
              <button type="button" className="btn-ghost" onClick={copyInviteCode}>
                <Copy size={13} aria-hidden="true" />
                {copiedInvite ? 'Copied!' : 'Copy Code'}
              </button>
            </div>

            <div className="segmented-pills" style={{ width: '100%', display: 'grid', gridTemplateColumns: '1fr 1fr' }}>
              <button type="button" className="seg-pill" aria-pressed={hhMode === 'create'} onClick={() => setHhMode('create')}>
                Create New Family
              </button>
              <button type="button" className="seg-pill" aria-pressed={hhMode === 'join'} onClick={() => setHhMode('join')}>
                Join with Invite Code
              </button>
            </div>

            <form onSubmit={handleHouseholdSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {hhMode === 'create' ? (
                <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 1fr', gap: 10 }}>
                  <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12, fontWeight: 700 }}>
                    Family Name
                    <input
                      type="text"
                      required
                      className="glass-input"
                      value={householdName}
                      onChange={(e) => setHouseholdName(e.target.value)}
                    />
                  </label>
                  <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12, fontWeight: 700 }}>
                    Currency
                    <select className="glass-input" value={currency} onChange={(e) => setCurrency(e.target.value as CurrencyCode)}>
                      <option value="IDR">IDR (Rp)</option>
                      <option value="USD">USD ($)</option>
                      <option value="SGD">SGD (S$)</option>
                      <option value="EUR">EUR (€)</option>
                    </select>
                  </label>
                </div>
              ) : (
                <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12, fontWeight: 700 }}>
                  Family Invite Code
                  <input
                    type="text"
                    required
                    className="glass-input"
                    placeholder="e.g. FAM8294K"
                    value={inviteCode}
                    onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                  />
                </label>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12, fontWeight: 700 }}>
                  Your Member Name
                  <input
                    type="text"
                    required
                    className="glass-input"
                    placeholder="e.g. Dad / Mom"
                    value={memberName}
                    onChange={(e) => setMemberName(e.target.value)}
                  />
                </label>
                {hhMode === 'join' ? (
                  <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12, fontWeight: 700 }}>
                    Role
                    <select className="glass-input" value={memberRole} onChange={(e) => setMemberRole(e.target.value as MemberRole)}>
                      <option value="parent">Parent</option>
                      <option value="member">Member</option>
                      <option value="kid">Kid</option>
                    </select>
                  </label>
                ) : (
                  <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12, fontWeight: 700 }}>
                    Starting Main Balance
                    <input
                      type="number"
                      className="glass-input"
                      value={startingBalance}
                      onChange={(e) => setStartingBalance(e.target.value)}
                    />
                  </label>
                )}
              </div>

              <button type="submit" className="btn-primary" disabled={busy}>
                <Users size={15} aria-hidden="true" />
                {busy
                  ? 'Syncing...'
                  : hhMode === 'create'
                    ? 'Create Family & My Account'
                    : 'Join Family & Create My Wallet'}
              </button>
            </form>
          </div>
        )}
      </div>
    </dialog>
  );
};
