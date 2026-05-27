-- =========== PROFILES: change PK from user_id to id, drop FK ===========
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS id UUID DEFAULT gen_random_uuid();
UPDATE public.profiles SET id = gen_random_uuid() WHERE id IS NULL;
ALTER TABLE public.profiles ALTER COLUMN id SET NOT NULL;

ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_pkey;
ALTER TABLE public.profiles ADD PRIMARY KEY (id);

ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_user_id_fkey;
ALTER TABLE public.profiles ALTER COLUMN user_id DROP NOT NULL;

-- =========== DROP FK constraints on all other tables ===========
ALTER TABLE public.accounts DROP CONSTRAINT IF EXISTS accounts_user_id_fkey;
ALTER TABLE public.transactions DROP CONSTRAINT IF EXISTS transactions_user_id_fkey;
ALTER TABLE public.subscriptions DROP CONSTRAINT IF EXISTS subscriptions_user_id_fkey;
ALTER TABLE public.paychecks DROP CONSTRAINT IF EXISTS paychecks_user_id_fkey;
ALTER TABLE public.debts DROP CONSTRAINT IF EXISTS debts_user_id_fkey;
ALTER TABLE public.debt_payments DROP CONSTRAINT IF EXISTS debt_payments_user_id_fkey;
ALTER TABLE public.tilt_entries DROP CONSTRAINT IF EXISTS tilt_entries_user_id_fkey;
ALTER TABLE public.earnin_cycles DROP CONSTRAINT IF EXISTS earnin_cycles_user_id_fkey;
ALTER TABLE public.afterpay_items DROP CONSTRAINT IF EXISTS afterpay_items_user_id_fkey;
ALTER TABLE public.savings_goals DROP CONSTRAINT IF EXISTS savings_goals_user_id_fkey;
ALTER TABLE public.savings_deposits DROP CONSTRAINT IF EXISTS savings_deposits_user_id_fkey;

-- =========== Make user_id nullable on all other tables ===========
ALTER TABLE public.accounts ALTER COLUMN user_id DROP NOT NULL;
ALTER TABLE public.transactions ALTER COLUMN user_id DROP NOT NULL;
ALTER TABLE public.subscriptions ALTER COLUMN user_id DROP NOT NULL;
ALTER TABLE public.paychecks ALTER COLUMN user_id DROP NOT NULL;
ALTER TABLE public.debts ALTER COLUMN user_id DROP NOT NULL;
ALTER TABLE public.debt_payments ALTER COLUMN user_id DROP NOT NULL;
ALTER TABLE public.tilt_entries ALTER COLUMN user_id DROP NOT NULL;
ALTER TABLE public.earnin_cycles ALTER COLUMN user_id DROP NOT NULL;
ALTER TABLE public.afterpay_items ALTER COLUMN user_id DROP NOT NULL;
ALTER TABLE public.savings_goals ALTER COLUMN user_id DROP NOT NULL;
ALTER TABLE public.savings_deposits ALTER COLUMN user_id DROP NOT NULL;

-- =========== DROP existing RLS policies ===========
DROP POLICY IF EXISTS p_own_select ON public.profiles;
DROP POLICY IF EXISTS p_own_insert ON public.profiles;
DROP POLICY IF EXISTS p_own_update ON public.profiles;
DROP POLICY IF EXISTS p_own_delete ON public.profiles;
DROP POLICY IF EXISTS a_own ON public.accounts;
DROP POLICY IF EXISTS t_own ON public.transactions;
DROP POLICY IF EXISTS s_own ON public.subscriptions;
DROP POLICY IF EXISTS pc_own ON public.paychecks;
DROP POLICY IF EXISTS d_own ON public.debts;
DROP POLICY IF EXISTS dp_own ON public.debt_payments;
DROP POLICY IF EXISTS tilt_own ON public.tilt_entries;
DROP POLICY IF EXISTS ec_own ON public.earnin_cycles;
DROP POLICY IF EXISTS ap_own ON public.afterpay_items;
DROP POLICY IF EXISTS sg_own ON public.savings_goals;
DROP POLICY IF EXISTS sd_own ON public.savings_deposits;

-- =========== GRANT anon access ===========
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.accounts TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.transactions TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.subscriptions TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.paychecks TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.debts TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.debt_payments TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.tilt_entries TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.earnin_cycles TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.afterpay_items TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.savings_goals TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.savings_deposits TO anon;

-- =========== CREATE public RLS policies ===========
CREATE POLICY "profiles_public" ON public.profiles FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "accounts_public" ON public.accounts FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "transactions_public" ON public.transactions FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "subscriptions_public" ON public.subscriptions FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "paychecks_public" ON public.paychecks FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "debts_public" ON public.debts FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "debt_payments_public" ON public.debt_payments FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "tilt_entries_public" ON public.tilt_entries FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "earnin_cycles_public" ON public.earnin_cycles FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "afterpay_items_public" ON public.afterpay_items FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "savings_goals_public" ON public.savings_goals FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "savings_deposits_public" ON public.savings_deposits FOR ALL TO anon USING (true) WITH CHECK (true);
