-- ============================================================================
-- KinFlow — Family Expense Tracker & Cashflow Notes
-- Complete Supabase Schema: Per-Member Accounts, Household Auth RPCs,
-- Automatic Balance Triggers, Realtime & Row Level Security (RLS)
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. HOUSEHOLDS (Each family workspace with a shareable invite code)
create table if not exists public.households (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'Our Family',
  currency text not null default 'IDR' check (currency in ('USD', 'IDR', 'EUR', 'SGD', 'GBP', 'JPY')),
  invite_code text unique not null default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. HOUSEHOLD MEMBERS (Every family member profile, optionally linked to Supabase Auth user)
create table if not exists public.household_members (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  email text,
  display_name text not null,
  role text not null default 'member' check (role in ('admin', 'parent', 'member', 'kid')),
  avatar_emoji text not null default '🙂',
  avatar_color text not null default '#2563EB',
  monthly_allowance numeric(14, 2) not null default 0,
  created_at timestamptz not null default now(),
  unique (household_id, user_id)
);

-- 3. ACCOUNTS (Shared Family Accounts + Dedicated Personal Account for EVERY Family Member)
create table if not exists public.accounts (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  owner_member_id uuid references public.household_members(id) on delete set null,
  name text not null,
  account_type text not null default 'main' check (account_type in ('main', 'savings', 'credit', 'cash', 'member_wallet')),
  balance numeric(14, 2) not null default 0,
  is_primary boolean not null default false,
  accent_color text not null default '#2563EB',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. CATEGORIES
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  name text not null,
  type text not null check (type in ('expense', 'income')),
  icon text not null default 'tag',
  color text not null default '#2563EB',
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  unique (household_id, name, type)
);

-- 5. TRANSACTIONS (Family Expense & Income Ledger)
create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  account_id uuid not null references public.accounts(id) on delete cascade,
  category_id uuid references public.categories(id) on delete set null,
  member_id uuid references public.household_members(id) on delete set null,
  type text not null check (type in ('expense', 'income', 'transfer')),
  amount numeric(14, 2) not null check (amount > 0),
  title text not null,
  note text not null default '',
  occurred_at timestamptz not null default now(),
  is_recurring boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 6. BUDGETS (Monthly Category Caps)
create table if not exists public.budgets (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  category_id uuid not null references public.categories(id) on delete cascade,
  month_key text not null,
  limit_amount numeric(14, 2) not null check (limit_amount > 0),
  alert_threshold_pct int not null default 80 check (alert_threshold_pct between 10 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (household_id, category_id, month_key)
);

-- 7. FAMILY CASHFLOW NOTES
create table if not exists public.family_notes (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  author_member_id uuid references public.household_members(id) on delete set null,
  title text not null,
  body text not null default '',
  note_type text not null default 'reminder' check (note_type in ('reminder', 'bill', 'grocery', 'goal', 'general')),
  linked_amount numeric(14, 2),
  due_date date,
  is_pinned boolean not null default false,
  is_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================================================================
-- INDEXES
-- ============================================================================
create index if not exists idx_members_household on public.household_members (household_id);
create index if not exists idx_members_user on public.household_members (user_id);
create index if not exists idx_accounts_owner on public.accounts (owner_member_id);
create index if not exists idx_tx_household_date on public.transactions (household_id, occurred_at desc);
create index if not exists idx_tx_category on public.transactions (category_id);
create index if not exists idx_tx_account on public.transactions (account_id);
create index if not exists idx_budgets_household_month on public.budgets (household_id, month_key);
create index if not exists idx_notes_household_pinned on public.family_notes (household_id, is_pinned desc, created_at desc);

-- ============================================================================
-- TRIGGERS (updated_at & Automatic Account Balance Synchronization)
-- ============================================================================
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_households_updated on public.households;
create trigger trg_households_updated before update on public.households
  for each row execute function public.set_updated_at();

drop trigger if exists trg_accounts_updated on public.accounts;
create trigger trg_accounts_updated before update on public.accounts
  for each row execute function public.set_updated_at();

drop trigger if exists trg_transactions_updated on public.transactions;
create trigger trg_transactions_updated before update on public.transactions
  for each row execute function public.set_updated_at();

drop trigger if exists trg_budgets_updated on public.budgets;
create trigger trg_budgets_updated before update on public.budgets
  for each row execute function public.set_updated_at();

drop trigger if exists trg_notes_updated on public.family_notes;
create trigger trg_notes_updated before update on public.family_notes
  for each row execute function public.set_updated_at();

create or replace function public.sync_account_balance()
returns trigger language plpgsql security definer as $$
begin
  if (tg_op = 'INSERT') then
    if new.type = 'income' then
      update public.accounts set balance = balance + new.amount where id = new.account_id;
    elsif new.type = 'expense' then
      update public.accounts set balance = balance - new.amount where id = new.account_id;
    end if;
    return new;
  elsif (tg_op = 'DELETE') then
    if old.type = 'income' then
      update public.accounts set balance = balance - old.amount where id = old.account_id;
    elsif old.type = 'expense' then
      update public.accounts set balance = balance + old.amount where id = old.account_id;
    end if;
    return old;
  elsif (tg_op = 'UPDATE') then
    if old.type = 'income' then
      update public.accounts set balance = balance - old.amount where id = old.account_id;
    elsif old.type = 'expense' then
      update public.accounts set balance = balance + old.amount where id = old.account_id;
    end if;
    if new.type = 'income' then
      update public.accounts set balance = balance + new.amount where id = new.account_id;
    elsif new.type = 'expense' then
      update public.accounts set balance = balance - new.amount where id = new.account_id;
    end if;
    return new;
  end if;
  return null;
end;
$$;

drop trigger if exists trg_sync_account_balance on public.transactions;
create trigger trg_sync_account_balance
  after insert or update or delete on public.transactions
  for each row execute function public.sync_account_balance();

-- ============================================================================
-- ATOMIC FAMILY ONBOARDING & PER-MEMBER ACCOUNT RPCs
-- ============================================================================

-- 1) Create a new Family Household + Admin Member + Shared Account + Admin Personal Wallet + Default Categories
create or replace function public.create_family_household(
  p_household_name text,
  p_currency text default 'USD',
  p_display_name text default 'Admin',
  p_avatar_emoji text default '👨🏻',
  p_initial_family_balance numeric default 0,
  p_initial_personal_balance numeric default 0
)
returns jsonb language plpgsql security definer as $$
declare
  v_uid uuid := auth.uid();
  v_email text;
  v_household_id uuid;
  v_invite_code text;
  v_member_id uuid;
  v_main_acc_id uuid;
  v_personal_acc_id uuid;
begin
  if v_uid is null then
    raise exception 'Authentication required to create a family household';
  end if;

  select email into v_email from auth.users where id = v_uid;

  insert into public.households (name, currency, created_by)
  values (coalesce(nullif(trim(p_household_name), ''), 'Our Family'), coalesce(p_currency, 'USD'), v_uid)
  returning id, invite_code into v_household_id, v_invite_code;

  insert into public.household_members (household_id, user_id, email, display_name, role, avatar_emoji, avatar_color, monthly_allowance)
  values (v_household_id, v_uid, v_email, coalesce(nullif(trim(p_display_name), ''), 'Parent'), 'admin', coalesce(p_avatar_emoji, '👨🏻'), '#2563EB', 500)
  returning id into v_member_id;

  -- Shared Family Main Account
  insert into public.accounts (household_id, owner_member_id, name, account_type, balance, is_primary, accent_color)
  values (v_household_id, null, 'Family Main Account', 'main', coalesce(p_initial_family_balance, 0), true, '#2563EB')
  returning id into v_main_acc_id;

  -- Dedicated Personal Wallet for this Family Member
  insert into public.accounts (household_id, owner_member_id, name, account_type, balance, is_primary, accent_color)
  values (v_household_id, v_member_id, coalesce(nullif(trim(p_display_name), ''), 'Parent') || '''s Account', 'member_wallet', coalesce(p_initial_personal_balance, 0), false, '#1D4ED8')
  returning id into v_personal_acc_id;

  -- Seed default expense & income categories
  insert into public.categories (household_id, name, type, icon, color, sort_order) values
    (v_household_id, 'Home', 'expense', 'home', '#10B981', 1),
    (v_household_id, 'Food & Drink', 'expense', 'utensils', '#EF4444', 2),
    (v_household_id, 'Shopping', 'expense', 'shopping-bag', '#2563EB', 3),
    (v_household_id, 'Trips', 'expense', 'sailboat', '#9333EA', 4),
    (v_household_id, 'Transport', 'expense', 'bus', '#F59E0B', 5),
    (v_household_id, 'Health & Beauty', 'expense', 'heart-pulse', '#22C55E', 6),
    (v_household_id, 'Sport', 'expense', 'dumbbell', '#38BDF8', 7),
    (v_household_id, 'Kids', 'expense', 'baby', '#1E293B', 8),
    (v_household_id, 'Monthly Salary', 'income', 'briefcase', '#16A34A', 9),
    (v_household_id, 'Family Side Income', 'income', 'sparkles', '#0EA5E9', 10);

  return jsonb_build_object(
    'household_id', v_household_id,
    'invite_code', v_invite_code,
    'member_id', v_member_id,
    'main_account_id', v_main_acc_id,
    'personal_account_id', v_personal_acc_id
  );
end;
$$;

-- 2) Join an existing Family Household using its Invite Code + Auto-Create Personal Account
create or replace function public.join_family_household(
  p_invite_code text,
  p_display_name text,
  p_role text default 'member',
  p_avatar_emoji text default '👩🏻',
  p_avatar_color text default '#EC4899',
  p_initial_balance numeric default 0
)
returns jsonb language plpgsql security definer as $$
declare
  v_uid uuid := auth.uid();
  v_email text;
  v_household_id uuid;
  v_member_id uuid;
  v_account_id uuid;
begin
  if v_uid is null then
    raise exception 'Authentication required to join a family household';
  end if;

  select id into v_household_id
  from public.households
  where upper(invite_code) = upper(trim(p_invite_code))
  limit 1;

  if v_household_id is null then
    raise exception 'Invalid family invite code';
  end if;

  select email into v_email from auth.users where id = v_uid;

  insert into public.household_members (household_id, user_id, email, display_name, role, avatar_emoji, avatar_color, monthly_allowance)
  values (v_household_id, v_uid, v_email, trim(p_display_name), coalesce(p_role, 'member'), coalesce(p_avatar_emoji, '👩🏻'), coalesce(p_avatar_color, '#EC4899'), 300)
  on conflict (household_id, user_id) do update
    set display_name = excluded.display_name,
        avatar_emoji = excluded.avatar_emoji
  returning id into v_member_id;

  -- Ensure this family member has their own personal account
  select id into v_account_id from public.accounts where household_id = v_household_id and owner_member_id = v_member_id limit 1;
  if v_account_id is null then
    insert into public.accounts (household_id, owner_member_id, name, account_type, balance, is_primary, accent_color)
    values (v_household_id, v_member_id, trim(p_display_name) || '''s Account', 'member_wallet', coalesce(p_initial_balance, 0), false, coalesce(p_avatar_color, '#EC4899'))
    returning id into v_account_id;
  end if;

  return jsonb_build_object(
    'household_id', v_household_id,
    'member_id', v_member_id,
    'personal_account_id', v_account_id
  );
end;
$$;

-- 3) Add a Family Member (e.g. Mom, Dad, Leo, Maya) & Auto-Create Their Personal Account
create or replace function public.add_family_member_with_account(
  p_household_id uuid,
  p_display_name text,
  p_role text default 'member',
  p_avatar_emoji text default '🧒🏻',
  p_avatar_color text default '#10B981',
  p_monthly_allowance numeric default 150,
  p_initial_balance numeric default 0,
  p_email text default null
)
returns jsonb language plpgsql security definer as $$
declare
  v_member_id uuid;
  v_account_id uuid;
begin
  if not public.is_household_member(p_household_id) then
    raise exception 'Not authorized for this household';
  end if;

  insert into public.household_members (household_id, email, display_name, role, avatar_emoji, avatar_color, monthly_allowance)
  values (p_household_id, nullif(trim(p_email), ''), trim(p_display_name), coalesce(p_role, 'member'), coalesce(p_avatar_emoji, '🧒🏻'), coalesce(p_avatar_color, '#10B981'), coalesce(p_monthly_allowance, 0))
  returning id into v_member_id;

  insert into public.accounts (household_id, owner_member_id, name, account_type, balance, is_primary, accent_color)
  values (p_household_id, v_member_id, trim(p_display_name) || '''s Account', 'member_wallet', coalesce(p_initial_balance, 0), false, coalesce(p_avatar_color, '#10B981'))
  returning id into v_account_id;

  return jsonb_build_object(
    'member_id', v_member_id,
    'account_id', v_account_id
  );
end;
$$;

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================
alter table public.households enable row level security;
alter table public.household_members enable row level security;
alter table public.accounts enable row level security;
alter table public.categories enable row level security;
alter table public.transactions enable row level security;
alter table public.budgets enable row level security;
alter table public.family_notes enable row level security;

create or replace function public.is_household_member(target_household_id uuid)
returns boolean language sql security definer stable as $$
  select exists (
    select 1 from public.household_members
    where household_id = target_household_id
      and user_id = auth.uid()
  );
$$;

drop policy if exists "Members can view their household" on public.households;
create policy "Members can view their household" on public.households
  for select using (public.is_household_member(id) or created_by = auth.uid());

drop policy if exists "Authenticated users can create a household" on public.households;
create policy "Authenticated users can create a household" on public.households
  for insert with check (auth.uid() is not null);

drop policy if exists "Members can update their household" on public.households;
create policy "Members can update their household" on public.households
  for update using (public.is_household_member(id));

drop policy if exists "Members can view household members" on public.household_members;
create policy "Members can view household members" on public.household_members
  for select using (public.is_household_member(household_id) or user_id = auth.uid());

drop policy if exists "Members can manage household members" on public.household_members;
create policy "Members can manage household members" on public.household_members
  for all using (public.is_household_member(household_id) or user_id = auth.uid());

drop policy if exists "Members can access accounts" on public.accounts;
create policy "Members can access accounts" on public.accounts
  for all using (public.is_household_member(household_id))
  with check (public.is_household_member(household_id));

drop policy if exists "Members can access categories" on public.categories;
create policy "Members can access categories" on public.categories
  for all using (public.is_household_member(household_id))
  with check (public.is_household_member(household_id));

drop policy if exists "Members can access transactions" on public.transactions;
create policy "Members can access transactions" on public.transactions
  for all using (public.is_household_member(household_id))
  with check (public.is_household_member(household_id));

drop policy if exists "Members can access budgets" on public.budgets;
create policy "Members can access budgets" on public.budgets
  for all using (public.is_household_member(household_id))
  with check (public.is_household_member(household_id));

drop policy if exists "Members can access family notes" on public.family_notes;
create policy "Members can access family notes" on public.family_notes
  for all using (public.is_household_member(household_id))
  with check (public.is_household_member(household_id));

-- ============================================================================
-- REALTIME PUBLICATION
-- ============================================================================
do $$
begin
  alter publication supabase_realtime add table public.households;
  alter publication supabase_realtime add table public.household_members;
  alter publication supabase_realtime add table public.accounts;
  alter publication supabase_realtime add table public.transactions;
  alter publication supabase_realtime add table public.budgets;
  alter publication supabase_realtime add table public.family_notes;
  alter publication supabase_realtime add table public.categories;
exception when duplicate_object then
  null;
end;
$$;
