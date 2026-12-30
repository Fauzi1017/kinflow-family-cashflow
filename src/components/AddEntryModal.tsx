import React, { useEffect, useId, useRef, useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import { useCashflow } from '../services/cashflowStore';
import { parseCashflowNoteSmart } from '../lib/geminiParser';
import { CategoryIcon } from './CategoryIcon';
import type { NoteType, TransactionType } from '../types/cashflow';

interface AddEntryModalProps {
  open: boolean;
  initialMode?: 'expense' | 'income' | 'note';
  onClose: () => void;
}

export const AddEntryModal: React.FC<AddEntryModalProps> = ({
  open,
  initialMode = 'expense',
  onClose,
}) => {
  const { state, supabaseConfig, addTransaction, addNote } = useCashflow();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  const [mode, setMode] = useState<'expense' | 'income' | 'note'>(initialMode);
  const [smartInput, setSmartInput] = useState('');
  const [parsing, setParsing] = useState(false);
  const [parseFeedback, setParseFeedback] = useState('');

  const [amount, setAmount] = useState('');
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [accountId, setAccountId] = useState(state.activeAccountId);
  const [memberId, setMemberId] = useState(state.members[0]?.id ?? '');
  const [categoryId, setCategoryId] = useState('cat-food');
  const [noteType, setNoteType] = useState<NoteType>('bill');
  const [dueDate, setDueDate] = useState('');
  const [isPinned, setIsPinned] = useState(true);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Safari fallback for closedby="any" light dismiss per Modern Web Guidance
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = '';
      onClose();
    };
    dialog.addEventListener('close', handleClose);

    if (!('closedBy' in HTMLDialogElement.prototype)) {
      let pressedOutside = false;
      const isOutside = (e: PointerEvent) => {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      const onDown = (e: PointerEvent) => {
        pressedOutside = isOutside(e);
      };
      const onUp = (e: PointerEvent) => {
        if (pressedOutside && isOutside(e)) dialog.close();
      };
      dialog.addEventListener('pointerdown', onDown);
      dialog.addEventListener('pointerup', onUp);
      return () => {
        dialog.removeEventListener('close', handleClose);
        dialog.removeEventListener('pointerdown', onDown);
        dialog.removeEventListener('pointerup', onUp);
      };
    }

    return () => dialog.removeEventListener('close', handleClose);
  }, [onClose]);

  const filteredCategories = state.categories.filter(
    (c) => c.type === (mode === 'income' ? 'income' : 'expense')
  );

  useEffect(() => {
    if (mode !== 'note' && !filteredCategories.some((c) => c.id === categoryId)) {
      setCategoryId(filteredCategories[0]?.id ?? '');
    }
  }, [mode, filteredCategories, categoryId]);

  const handleSmartParse = async () => {
    if (!smartInput.trim()) return;
    setParsing(true);
    setParseFeedback('');
    try {
      const result = await parseCashflowNoteSmart(
        smartInput,
        state.categories,
        state.members,
        supabaseConfig.geminiApiKey
      );
      setMode(result.type);
      if (result.amount) setAmount(String(result.amount));
      setTitle(result.title);
      setNote(result.note);
      if (result.categoryId) setCategoryId(result.categoryId);
      if (result.memberId) setMemberId(result.memberId);
      setParseFeedback(
        result.usedGemini
          ? 'Parsed with Gemini 2.5 Flash — review & save.'
          : 'Auto-parsed locally — review & save (add Gemini key for AI).'
      );
    } finally {
      setParsing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'note') {
      if (!title.trim()) return;
      await addNote({
        authorMemberId: memberId || state.members[0]?.id || '',
        title: title.trim(),
        body: note.trim(),
        noteType,
        linkedAmount: amount ? Number.parseFloat(amount) : undefined,
        dueDate: dueDate || undefined,
        isPinned,
        isCompleted: false,
      });
    } else {
      const num = Number.parseFloat(amount);
      if (!Number.isFinite(num) || num <= 0) return;
      const cat = state.categories.find((c) => c.id === categoryId);
      await addTransaction({
        accountId: accountId || state.activeAccountId,
        categoryId,
        memberId: memberId || state.members[0]?.id || '',
        type: mode as TransactionType,
        amount: num,
        title: title.trim() || cat?.name || 'Family Entry',
        note: note.trim(),
        occurredAt: new Date().toISOString(),
      });
    }

    setAmount('');
    setTitle('');
    setNote('');
    setSmartInput('');
    setParseFeedback('');
    dialogRef.current?.close();
  };

  return (
    <dialog
      ref={dialogRef}
      className="glass-dialog"
      aria-labelledby={titleId}
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div className="dialog-inner card-container">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <h1 id={titleId} style={{ fontSize: 19, fontWeight: 800 }}>
            New Family Entry
          </h1>
          <button
            type="button"
            className="icon-btn"
            aria-label="Close modal"
            onClick={() => dialogRef.current?.close()}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="segmented-pills" style={{ width: '100%', display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)' }}>
          {(['expense', 'income', 'note'] as const).map((m) => (
            <button
              key={m}
              type="button"
              className="seg-pill"
              aria-pressed={mode === m}
              onClick={() => setMode(m)}
            >
              {m === 'expense' ? 'Expense' : m === 'income' ? 'Income' : 'Family Note'}
            </button>
          ))}
        </div>

        {/* Smart Natural-Language Quick Parse (Gemini / Offline) */}
        {mode !== 'note' && (
          <div
            style={{
              padding: 12,
              borderRadius: 18,
              background: 'rgba(37, 99, 235, 0.08)',
              border: '1px solid rgba(37, 99, 235, 0.2)',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <label htmlFor="smart-note-input" style={{ fontSize: 12, fontWeight: 700, color: 'var(--brand-500)', display: 'flex', alignItems: 'center', gap: 6 }}>
              <Sparkles size={14} aria-hidden="true" />
              Smart Quick-Note Parse (Gemini Ready)
            </label>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                id="smart-note-input"
                className="glass-input"
                placeholder='e.g. "Mom spent $64 for family dinner groceries"'
                value={smartInput}
                onChange={(e) => setSmartInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleSmartParse();
                  }
                }}
              />
              <button
                type="button"
                className="btn-primary"
                style={{ padding: '0 14px', whiteSpace: 'nowrap' }}
                onClick={handleSmartParse}
                disabled={parsing}
              >
                {parsing ? '...' : 'Parse'}
              </button>
            </div>
            {parseFeedback && (
              <span style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 600 }}>{parseFeedback}</span>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12, fontWeight: 700 }}>
              {mode === 'note' ? 'Estimated Amount ($)' : 'Amount ($)'}
              <input
                type="number"
                step="0.01"
                min="0"
                required={mode !== 'note'}
                autoFocus
                className="glass-input"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </label>

            <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12, fontWeight: 700 }}>
              Family Member
              <select
                className="glass-input"
                value={memberId}
                onChange={(e) => {
                  const nextMember = e.target.value;
                  setMemberId(nextMember);
                  const memberWallet = state.accounts.find((a) => a.ownerMemberId === nextMember);
                  if (memberWallet) setAccountId(memberWallet.id);
                }}
              >
                {state.members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.avatarEmoji} {m.displayName} ({m.role})
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12, fontWeight: 700 }}>
            Title
            <input
              type="text"
              required
              className="glass-input"
              placeholder={mode === 'note' ? 'e.g. Electricity bill reminder' : 'e.g. Weekly Family Groceries'}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </label>

          {mode !== 'note' ? (
            <>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12, fontWeight: 700 }}>
                Account / Member Wallet
                <select className="glass-input" value={accountId} onChange={(e) => setAccountId(e.target.value)}>
                  {state.accounts.map((acc) => {
                    const owner = state.members.find((m) => m.id === acc.ownerMemberId);
                    return (
                      <option key={acc.id} value={acc.id}>
                        {owner ? `${owner.avatarEmoji} ` : '🏦 '}
                        {acc.name}
                      </option>
                    );
                  })}
                </select>
              </label>

              <div>
                <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 8 }}>Category</div>
                <div className="cat-select-grid">
                  {filteredCategories.map((cat) => {
                    const active = categoryId === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setCategoryId(cat.id)}
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          gap: 6,
                          padding: '8px 4px',
                          borderRadius: 16,
                          border: active ? `2px solid ${cat.color}` : '1px solid var(--glass-border)',
                          background: active ? `${cat.color}18` : 'var(--glass-bg-subtle)',
                          fontSize: 11,
                          fontWeight: 700,
                        }}
                      >
                        <CategoryIcon icon={cat.icon} color={cat.color} size={16} badgeSize={34} />
                        <span style={{ textAlign: 'center', lineHeight: 1.15 }}>{cat.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12, fontWeight: 700 }}>
                Note Tag
                <select className="glass-input" value={noteType} onChange={(e) => setNoteType(e.target.value as NoteType)}>
                  <option value="bill">Bill Due</option>
                  <option value="grocery">Grocery List</option>
                  <option value="reminder">Reminder</option>
                  <option value="goal">Savings Goal</option>
                  <option value="general">General Note</option>
                </select>
              </label>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12, fontWeight: 700 }}>
                Due Date
                <input type="date" className="glass-input" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
              </label>
            </div>
          )}

          <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12, fontWeight: 700 }}>
            Cashflow Note / Details
            <textarea
              rows={2}
              className="glass-input"
              placeholder="Add family context, store name, split memo, or bill reference..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </label>

          {mode === 'note' && (
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 600 }}>
              <input type="checkbox" checked={isPinned} onChange={(e) => setIsPinned(e.target.checked)} />
              Pin note to Family Dashboard
            </label>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 4 }}>
            <button type="button" className="btn-ghost" onClick={() => dialogRef.current?.close()}>
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              {mode === 'note' ? 'Save Family Note' : mode === 'income' ? 'Add Income' : 'Add Expense'}
            </button>
          </div>
        </form>
      </div>
    </dialog>
  );
};
