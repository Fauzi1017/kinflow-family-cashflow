-- ============================================================================
-- KinFlow — Sample Family Seed Data with Dedicated Accounts for Every Member
-- ============================================================================

do $$
declare
  v_household_id uuid;
  v_dad_id uuid;
  v_mom_id uuid;
  v_leo_id uuid;
  v_maya_id uuid;
  v_cat_home uuid;
  v_cat_food uuid;
  v_cat_shop uuid;
  v_cat_trips uuid;
  v_cat_health uuid;
  v_cat_sport uuid;
  v_cat_kids uuid;
begin
  insert into public.households (name, currency)
  values ('Santoso Family', 'USD')
  returning id into v_household_id;

  insert into public.household_members (household_id, email, display_name, role, avatar_emoji, avatar_color, monthly_allowance)
  values
    (v_household_id, 'dad@family.local', 'Dad', 'admin', '👨🏻', '#2563EB', 650),
    (v_household_id, 'mom@family.local', 'Mom', 'parent', '👩🏻', '#EC4899', 650),
    (v_household_id, 'leo@family.local', 'Leo', 'kid', '🧒🏻', '#10B981', 120),
    (v_household_id, 'maya@family.local', 'Maya', 'kid', '👧🏻', '#9333EA', 95);

  select id into v_dad_id from public.household_members where household_id = v_household_id and display_name = 'Dad' limit 1;
  select id into v_mom_id from public.household_members where household_id = v_household_id and display_name = 'Mom' limit 1;
  select id into v_leo_id from public.household_members where household_id = v_household_id and display_name = 'Leo' limit 1;
  select id into v_maya_id from public.household_members where household_id = v_household_id and display_name = 'Maya' limit 1;

  -- Shared Family Accounts + Dedicated Account for EVERY Family Member
  insert into public.accounts (household_id, owner_member_id, name, account_type, balance, is_primary, accent_color)
  values
    (v_household_id, null, 'Family Main Account', 'main', 10157.00, true, '#2563EB'),
    (v_household_id, null, 'Family Credit Card', 'credit', 2000.00, false, '#1D4ED8'),
    (v_household_id, v_dad_id, 'Dad''s Account', 'member_wallet', 1840.00, false, '#2563EB'),
    (v_household_id, v_mom_id, 'Mom''s Account', 'member_wallet', 2150.00, false, '#EC4899'),
    (v_household_id, v_leo_id, 'Leo''s Account', 'member_wallet', 145.00, false, '#10B981'),
    (v_household_id, v_maya_id, 'Maya''s Account', 'member_wallet', 110.00, false, '#9333EA');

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

  select id into v_cat_home from public.categories where household_id = v_household_id and name = 'Home' limit 1;
  select id into v_cat_food from public.categories where household_id = v_household_id and name = 'Food & Drink' limit 1;
  select id into v_cat_shop from public.categories where household_id = v_household_id and name = 'Shopping' limit 1;
  select id into v_cat_trips from public.categories where household_id = v_household_id and name = 'Trips' limit 1;
  select id into v_cat_health from public.categories where household_id = v_household_id and name = 'Health & Beauty' limit 1;
  select id into v_cat_sport from public.categories where household_id = v_household_id and name = 'Sport' limit 1;
  select id into v_cat_kids from public.categories where household_id = v_household_id and name = 'Kids' limit 1;

  insert into public.budgets (household_id, category_id, month_key, limit_amount) values
    (v_household_id, v_cat_shop, to_char(now(), 'YYYY-MM'), 950.00),
    (v_household_id, v_cat_food, to_char(now(), 'YYYY-MM'), 420.00),
    (v_household_id, v_cat_trips, to_char(now(), 'YYYY-MM'), 390.00),
    (v_household_id, v_cat_health, to_char(now(), 'YYYY-MM'), 235.00),
    (v_household_id, v_cat_sport, to_char(now(), 'YYYY-MM'), 355.00),
    (v_household_id, v_cat_kids, to_char(now(), 'YYYY-MM'), 250.00);
end $$;
