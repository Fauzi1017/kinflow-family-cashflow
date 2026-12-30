import React, { useEffect, useId, useRef, useState } from 'react';
import { UserPlus, X } from 'lucide-react';
import { useCashflow } from '../services/cashflowStore';
import type { MemberRole } from '../types/cashflow';

interface CreateFamilyAccountModalProps {
  open: boolean;
  onClose: () => void;
}

const AVATAR_EMOJIS = ['👨🏻', '👩🏻', '🧒🏻', '👧🏻', '👴🏻', '👵🏻', '🧑🏽', '👩🏽', '👶🏻', '😊'];
const AVATAR_COLORS = ['#2563EB', '#EC4899', '#10B981', '#9333EA', '#F59E0B', '#0EA5E9', '#EF4444', '#1E293B'];

export const CreateFamilyAccountModal: React.FC<CreateFamilyAccountModalProps> = ({ open, onClose }) => {
  const { addFamilyMemberWithAccount, state } = useCashflow();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  const [displayName, setDisplayName] = useState('');
  const [role, setRole] = useState<MemberRole>('member');
  const [avatarEmoji, setAvatarEmoji] = useState('👩🏻');
  const [avatarColor, setAvatarColor] = useState('#2563EB');
  const [initialBalance, setInitialBalance] = useState('250');
  const [monthlyAllowance, setMonthlyAllowance] = useState('300');
  const [email, setEmail] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const handleClose = () => {
      dialog.returnValue = '';
      onClose();
    };
    dialog.addEventListener('close', handleClose);
    return () => dialog.removeEventListener('close', handleClose);
  }, [onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) return;
    setSaving(true);
    try {
      await addFamilyMemberWithAccount({
        displayName: displayName.trim(),
        role,
        avatarEmoji,
        avatarColor,
        initialBalance: Number.parseFloat(initialBalance) || 0,
        monthlyAllowance: Number.parseFloat(monthlyAllowance) || 0,
        email: email.trim() || undefined,
      });
      setDisplayName('');
      setEmail('');
      setInitialBalance('250');
      setMonthlyAllowance('300');
      dialogRef.current?.close();
    } finally {
      setSaving(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="glass-dialog"
      aria-labelledby={titleId}
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div className="dialog-inner">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span className="cat-badge" style={{ width: 38, height: 38, background: avatarColor }}>
              <UserPlus size={18} aria-hidden="true" />
            </span>
            <div>
              <h1 id={titleId} style={{ fontSize: 18, fontWeight: 800 }}>
                Create Family Member Account
              </h1>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                Creates member profile + personal expense wallet in {state.householdName}
              </div>
            </div>
          </div>
          <button type="button" className="icon-btn" aria-label="Close modal" onClick={() => dialogRef.current?.close()}>
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 1fr', gap: 10 }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12, fontWeight: 700 }}>
              Member Name
              <input
                type="text"
                required
                autoFocus
                className="glass-input"
                placeholder="e.g. Mom, Sarah, Grandma"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
              />
            </label>

            <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12, fontWeight: 700 }}>
              Family Role
              <select className="glass-input" value={role} onChange={(e) => setRole(e.target.value as MemberRole)}>
                <option value="parent">Parent</option>
                <option value="admin">Admin</option>
                <option value="member">Family Member</option>
                <option value="kid">Kid / Student</option>
              </select>
            </label>
          </div>

          <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12, fontWeight: 700 }}>
            Member Email (optional for Supabase login)
            <input
              type="email"
              className="glass-input"
              placeholder="member@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12, fontWeight: 700 }}>
              Starting Wallet Balance ({state.currency})
              <input
                type="number"
                step="0.01"
                className="glass-input"
                value={initialBalance}
                onChange={(e) => setInitialBalance(e.target.value)}
              />
            </label>

            <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12, fontWeight: 700 }}>
              Monthly Expense Cap / Allowance
              <input
                type="number"
                step="0.01"
                className="glass-input"
                value={monthlyAllowance}
                onChange={(e) => setMonthlyAllowance(e.target.value)}
              />
            </label>
          </div>

          <div>
            <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6 }}>Avatar</div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {AVATAR_EMOJIS.map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => setAvatarEmoji(em)}
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 12,
                    border: avatarEmoji === em ? `2px solid ${avatarColor}` : '1px solid var(--glass-border)',
                    background: avatarEmoji === em ? `${avatarColor}22` : 'var(--glass-bg-subtle)',
                    fontSize: 18,
                  }}
                >
                  {em}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6 }}>Account Theme Color</div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {AVATAR_COLORS.map((col) => (
                <button
                  key={col}
                  type="button"
                  aria-label={`Select color ${col}`}
                  onClick={() => setAvatarColor(col)}
                  style={{
                    width: 30,
                    height: 30,
                    minBlockSize: 30,
                    minInlineSize: 30,
                    borderRadius: '50%',
                    border: avatarColor === col ? '3px solid var(--text-primary)' : '2px solid transparent',
                    background: col,
                  }}
                />
              ))}
            </div>
          </div>

          <div
            style={{
              padding: '10px 12px',
              borderRadius: 14,
              background: 'rgba(37,99,235,0.08)',
              fontSize: 12,
              color: 'var(--text-secondary)',
            }}
          >
            Automatically creates <strong>{displayName.trim() ? `${displayName.trim()}'s Account` : "Member's Account"}</strong> so every family member can track their own balance &amp; expenses.
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn-ghost" onClick={() => dialogRef.current?.close()}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? 'Creating...' : 'Create Account'}
            </button>
          </div>
        </form>
      </div>
    </dialog>
  );
};
