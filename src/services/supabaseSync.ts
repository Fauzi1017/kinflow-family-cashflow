import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  Account,
  Budget,
  Category,
  CurrencyCode,
  FamilyMember,
  FamilyNote,
  KinFlowState,
  MemberRole,
  Transaction,
} from '../types/cashflow';

export interface CreateHouseholdInput {
  householdName: string;
  currency: CurrencyCode;
  displayName: string;
  avatarEmoji: string;
  initialFamilyBalance?: number;
  initialPersonalBalance?: number;
}

export interface JoinHouseholdInput {
  inviteCode: string;
  displayName: string;
  role: MemberRole;
  avatarEmoji: string;
  avatarColor: string;
  initialBalance?: number;
}

export interface AddMemberWithAccountInput {
  householdId: string;
  displayName: string;
  role: MemberRole;
  avatarEmoji: string;
  avatarColor: string;
  monthlyAllowance: number;
  initialBalance: number;
  email?: string;
}

export async function signUpFamilyUser(client: SupabaseClient, email: string, password: string) {
  const { data, error } = await client.auth.signUp({ email: email.trim(), password });
  if (error) throw new Error(error.message);
  return data;
}

export async function signInFamilyUser(client: SupabaseClient, email: string, password: string) {
  const { data, error } = await client.auth.signInWithPassword({ email: email.trim(), password });
  if (error) throw new Error(error.message);
  return data;
}

export async function signOutFamilyUser(client: SupabaseClient) {
  const { error } = await client.auth.signOut();
  if (error) throw new Error(error.message);
}

export async function rpcCreateFamilyHousehold(
  client: SupabaseClient,
  input: CreateHouseholdInput
): Promise<{ household_id: string; invite_code: string; member_id: string }> {
  const { data, error } = await client.rpc('create_family_household', {
    p_household_name: input.householdName,
    p_currency: input.currency,
    p_display_name: input.displayName,
    p_avatar_emoji: input.avatarEmoji,
    p_initial_family_balance: input.initialFamilyBalance ?? 0,
    p_initial_personal_balance: input.initialPersonalBalance ?? 0,
  });
  if (error) throw new Error(error.message);
  return data as { household_id: string; invite_code: string; member_id: string };
}

export async function rpcJoinFamilyHousehold(
  client: SupabaseClient,
  input: JoinHouseholdInput
): Promise<{ household_id: string; member_id: string; personal_account_id: string }> {
  const { data, error } = await client.rpc('join_family_household', {
    p_invite_code: input.inviteCode.trim().toUpperCase(),
    p_display_name: input.displayName,
    p_role: input.role,
    p_avatar_emoji: input.avatarEmoji,
    p_avatar_color: input.avatarColor,
    p_initial_balance: input.initialBalance ?? 0,
  });
  if (error) throw new Error(error.message);
  return data as { household_id: string; member_id: string; personal_account_id: string };
}

export async function rpcAddFamilyMemberWithAccount(
  client: SupabaseClient,
  input: AddMemberWithAccountInput
): Promise<{ member_id: string; account_id: string }> {
  const { data, error } = await client.rpc('add_family_member_with_account', {
    p_household_id: input.householdId,
    p_display_name: input.displayName,
    p_role: input.role,
    p_avatar_emoji: input.avatarEmoji,
    p_avatar_color: input.avatarColor,
    p_monthly_allowance: input.monthlyAllowance,
    p_initial_balance: input.initialBalance,
    p_email: input.email ?? null,
  });
  if (error) throw new Error(error.message);
  return data as { member_id: string; account_id: string };
}

export async function fetchUserHouseholdBundle(
  client: SupabaseClient,
  explicitHouseholdId?: string
): Promise<KinFlowState | null> {
  const { data: userData } = await client.auth.getUser();
  const uid = userData.user?.id;

  let targetHouseholdId = explicitHouseholdId?.trim() || '';

  if (!targetHouseholdId && uid) {
    const { data: membership } = await client
      .from('household_members')
      .select('household_id')
      .eq('user_id', uid)
      .limit(1)
      .maybeSingle();
    targetHouseholdId = membership?.household_id || '';
  }

  if (!targetHouseholdId) {
    const { data: firstHousehold } = await client
      .from('households')
      .select('id')
      .limit(1)
      .maybeSingle();
    targetHouseholdId = firstHousehold?.id || '';
  }

  if (!targetHouseholdId) return null;

  const [
    { data: household, error: hhErr },
    { data: membersRows },
    { data: accountsRows },
    { data: categoriesRows },
    { data: txRows },
    { data: budgetRows },
    { data: noteRows },
  ] = await Promise.all([
    client.from('households').select('*').eq('id', targetHouseholdId).single(),
    client.from('household_members').select('*').eq('household_id', targetHouseholdId).order('created_at', { ascending: true }),
    client.from('accounts').select('*').eq('household_id', targetHouseholdId).order('is_primary', { ascending: false }),
    client.from('categories').select('*').eq('household_id', targetHouseholdId).order('sort_order', { ascending: true }),
    client.from('transactions').select('*').eq('household_id', targetHouseholdId).order('occurred_at', { ascending: false }).limit(200),
    client.from('budgets').select('*').eq('household_id', targetHouseholdId),
    client.from('family_notes').select('*').eq('household_id', targetHouseholdId).order('is_pinned', { ascending: false }),
  ]);

  if (hhErr || !household) return null;

  const members: FamilyMember[] = (membersRows ?? []).map((m) => ({
    id: m.id,
    userId: m.user_id,
    email: m.email,
    displayName: m.display_name,
    role: m.role as MemberRole,
    avatarEmoji: m.avatar_emoji || '🙂',
    avatarColor: m.avatar_color || '#2563EB',
    monthlyAllowance: Number(m.monthly_allowance ?? 0),
  }));

  const transactions: Transaction[] = (txRows ?? []).map((t) => ({
    id: t.id,
    accountId: t.account_id,
    categoryId: t.category_id || '',
    memberId: t.member_id || members[0]?.id || '',
    type: t.type === 'income' ? 'income' : 'expense',
    amount: Number(t.amount ?? 0),
    title: t.title,
    note: t.note || '',
    occurredAt: t.occurred_at,
    isRecurring: Boolean(t.is_recurring),
  }));

  const nowMonth = new Date().toISOString().slice(0, 7);
  const accounts: Account[] = (accountsRows ?? []).map((a) => {
    const monthlyDelta = transactions
      .filter((tx) => tx.accountId === a.id && tx.occurredAt.startsWith(nowMonth))
      .reduce((sum, tx) => sum + (tx.type === 'income' ? tx.amount : -tx.amount), 0);
    return {
      id: a.id,
      ownerMemberId: a.owner_member_id ?? null,
      name: a.name,
      accountType: a.account_type,
      balance: Number(a.balance ?? 0),
      monthlyDelta: Number(monthlyDelta.toFixed(2)),
      isPrimary: Boolean(a.is_primary),
      accentColor: a.accent_color || '#2563EB',
    };
  });

  const categories: Category[] = (categoriesRows ?? []).map((c) => ({
    id: c.id,
    name: c.name,
    type: c.type === 'income' ? 'income' : 'expense',
    icon: c.icon || 'tag',
    color: c.color || '#2563EB',
    sortOrder: Number(c.sort_order ?? 0),
  }));

  const budgets: Budget[] = (budgetRows ?? []).map((b) => ({
    id: b.id,
    categoryId: b.category_id,
    monthKey: b.month_key,
    limitAmount: Number(b.limit_amount ?? 0),
    alertThresholdPct: Number(b.alert_threshold_pct ?? 80),
  }));

  const notes: FamilyNote[] = (noteRows ?? []).map((n) => ({
    id: n.id,
    authorMemberId: n.author_member_id || members[0]?.id || '',
    title: n.title,
    body: n.body || '',
    noteType: n.note_type || 'reminder',
    linkedAmount: n.linked_amount != null ? Number(n.linked_amount) : undefined,
    dueDate: n.due_date ?? undefined,
    isPinned: Boolean(n.is_pinned),
    isCompleted: Boolean(n.is_completed),
    createdAt: n.created_at,
  }));

  const myMember = uid ? members.find((m) => m.userId === uid) : members[0];
  const primaryAcc = accounts.find((a) => a.isPrimary) ?? accounts[0];

  return {
    householdId: household.id,
    householdName: household.name,
    inviteCode: household.invite_code,
    currency: (household.currency as CurrencyCode) || 'USD',
    activeAccountId: primaryAcc?.id || '',
    activeMemberId: myMember?.id || members[0]?.id || '',
    members,
    accounts,
    categories,
    transactions,
    budgets,
    notes,
  };
}
