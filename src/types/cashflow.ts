export type CurrencyCode = 'USD' | 'IDR' | 'EUR' | 'SGD';

export type MemberRole = 'admin' | 'parent' | 'member' | 'kid';

export type AccountType = 'main' | 'savings' | 'credit' | 'cash' | 'member_wallet';

export type TransactionType = 'expense' | 'income';

export type NoteType = 'bill' | 'grocery' | 'reminder' | 'goal' | 'general';

export type TabId = 'overview' | 'transactions' | 'categories' | 'analytics' | 'hub';

export type HubSubTab = 'budgets' | 'notes' | 'manage-categories' | 'family';

export type TimeRange = 'week' | 'month' | 'year' | 'all';

export type DevicePosture = 'auto' | 'phone' | 'fold' | 'duo' | 'desktop';

export type ThemeMode = 'light' | 'dark';

export interface FamilyMember {
  id: string;
  userId?: string | null;
  email?: string | null;
  displayName: string;
  role: MemberRole;
  avatarEmoji: string;
  avatarColor: string;
  monthlyAllowance: number;
}

export interface Account {
  id: string;
  ownerMemberId?: string | null; // null = shared family account; memberId = personal member wallet
  name: string;
  accountType: AccountType;
  balance: number;
  monthlyDelta: number;
  isPrimary: boolean;
  accentColor: string;
}

export interface Category {
  id: string;
  name: string;
  type: TransactionType;
  icon: string;
  color: string;
  sortOrder: number;
}

export interface Transaction {
  id: string;
  accountId: string;
  categoryId: string;
  memberId: string;
  type: TransactionType;
  amount: number;
  title: string;
  note: string;
  occurredAt: string;
  isRecurring?: boolean;
}

export interface Budget {
  id: string;
  categoryId: string;
  monthKey: string;
  limitAmount: number;
  alertThresholdPct: number;
}

export interface FamilyNote {
  id: string;
  authorMemberId: string;
  title: string;
  body: string;
  noteType: NoteType;
  linkedAmount?: number;
  dueDate?: string;
  isPinned: boolean;
  isCompleted: boolean;
  createdAt: string;
}

export interface SupabaseConfig {
  url: string;
  anonKey: string;
  householdId: string;
  geminiApiKey: string;
}

export interface AuthUserSummary {
  id: string;
  email: string;
}

export interface KinFlowState {
  householdId: string;
  householdName: string;
  inviteCode: string;
  currency: CurrencyCode;
  activeAccountId: string;
  activeMemberId: string;
  members: FamilyMember[];
  accounts: Account[];
  categories: Category[];
  transactions: Transaction[];
  budgets: Budget[];
  notes: FamilyNote[];
}
