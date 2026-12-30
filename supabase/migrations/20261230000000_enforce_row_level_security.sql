-- Lock every table so each user can only reach their own rows.
-- Changes access rules only: no table or row is modified or deleted. Safe to run more than once.
-- Deploy the matching API code first: the older routes stop working once this is applied.
BEGIN;

-- Remove every existing policy first. Policies are additive, so one leftover
-- permissive policy would keep a table open.
DO $$
DECLARE p RECORD;
BEGIN
  FOR p IN
    SELECT policyname, tablename FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename IN ('users', 'categories', 'incomes', 'expenses', 'savings', 'loans', 'loan_payments')
  LOOP
    EXECUTE format('DROP POLICY %I ON public.%I', p.policyname, p.tablename);
  END LOOP;
END $$;

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.incomes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.savings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.loans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.loan_payments ENABLE ROW LEVEL SECURITY;

-- Visitors who are not signed in have no reason to touch these tables
REVOKE ALL ON public.users, public.categories, public.incomes, public.expenses,
  public.savings, public.loans, public.loan_payments FROM anon;

CREATE POLICY "Own profile" ON public.users FOR ALL TO authenticated
  USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
CREATE POLICY "Own categories" ON public.categories FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Own incomes" ON public.incomes FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Own savings" ON public.savings FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Own loans" ON public.loans FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- The category or loan being referenced must belong to the same user
CREATE POLICY "Own expenses" ON public.expenses FOR ALL TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id AND EXISTS (
    SELECT 1 FROM public.categories c WHERE c.id = category_id AND c.user_id = auth.uid()));
CREATE POLICY "Own loan payments" ON public.loan_payments FOR ALL TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id AND EXISTS (
    SELECT 1 FROM public.loans l WHERE l.id = loan_id AND l.user_id = auth.uid()));

COMMIT;
