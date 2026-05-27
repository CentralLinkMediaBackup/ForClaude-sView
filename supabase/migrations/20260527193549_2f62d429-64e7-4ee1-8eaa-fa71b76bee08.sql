
-- =========== PROFILE ===========
CREATE TABLE public.profiles (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL DEFAULT 'Zack Bernal',
  title TEXT NOT NULL DEFAULT 'Founder of Central Link Media',
  theme TEXT NOT NULL DEFAULT 'dark',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "p_own_select" ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "p_own_insert" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "p_own_update" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "p_own_delete" ON public.profiles FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- =========== ACCOUNTS ===========
CREATE TABLE public.accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  slug TEXT NOT NULL,
  balance NUMERIC(12,2) NOT NULL DEFAULT 0,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.accounts TO authenticated;
GRANT ALL ON public.accounts TO service_role;
ALTER TABLE public.accounts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "a_own" ON public.accounts FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- =========== TRANSACTIONS ===========
CREATE TABLE public.transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  amount NUMERIC(12,2) NOT NULL,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  category TEXT NOT NULL DEFAULT 'Other',
  account_slug TEXT,
  note TEXT,
  type TEXT NOT NULL DEFAULT 'expense', -- expense | income
  source TEXT, -- optional tag (tilt, earnin, afterpay, paycheck, subscription, manual)
  source_ref UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.transactions TO authenticated;
GRANT ALL ON public.transactions TO service_role;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "t_own" ON public.transactions FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- =========== SUBSCRIPTIONS ===========
CREATE TABLE public.subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  due_day INT,           -- 1..31
  due_note TEXT,         -- 'Flexible', '1st-3rd', etc.
  frequency TEXT NOT NULL DEFAULT 'monthly', -- monthly|biweekly|bimonthly
  active BOOLEAN NOT NULL DEFAULT true,
  paid_this_month BOOLEAN NOT NULL DEFAULT false,
  paid_month TEXT,       -- 'YYYY-MM' marker
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.subscriptions TO authenticated;
GRANT ALL ON public.subscriptions TO service_role;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "s_own" ON public.subscriptions FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- =========== PAYCHECKS ===========
CREATE TABLE public.paychecks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  amount NUMERIC(12,2) NOT NULL,
  date DATE NOT NULL,
  source TEXT NOT NULL DEFAULT 'paycheck', -- paycheck|clm|gift|tax|side|other
  note TEXT,
  is_recurring BOOLEAN NOT NULL DEFAULT true,
  received BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.paychecks TO authenticated;
GRANT ALL ON public.paychecks TO service_role;
ALTER TABLE public.paychecks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "pc_own" ON public.paychecks FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- =========== DEBTS ===========
CREATE TABLE public.debts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  starting_balance NUMERIC(12,2) NOT NULL DEFAULT 0,
  current_balance NUMERIC(12,2) NOT NULL DEFAULT 0,
  min_payment NUMERIC(12,2) NOT NULL DEFAULT 0,
  apr NUMERIC(6,3),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.debts TO authenticated;
GRANT ALL ON public.debts TO service_role;
ALTER TABLE public.debts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "d_own" ON public.debts FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE TABLE public.debt_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  debt_id UUID NOT NULL REFERENCES public.debts(id) ON DELETE CASCADE,
  amount NUMERIC(12,2) NOT NULL,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.debt_payments TO authenticated;
GRANT ALL ON public.debt_payments TO service_role;
ALTER TABLE public.debt_payments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "dp_own" ON public.debt_payments FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- =========== TILT ===========
CREATE TABLE public.tilt_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  amount NUMERIC(12,2) NOT NULL,
  fee NUMERIC(12,2) NOT NULL DEFAULT 0,
  received_amount NUMERIC(12,2) NOT NULL,
  taken_date DATE NOT NULL DEFAULT CURRENT_DATE,
  reason TEXT,
  delivery TEXT NOT NULL DEFAULT 'instant', -- instant|standard
  plan TEXT NOT NULL DEFAULT 'A',           -- A|B|C
  status TEXT NOT NULL DEFAULT 'active',    -- active|repaid
  repayment_schedule JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.tilt_entries TO authenticated;
GRANT ALL ON public.tilt_entries TO service_role;
ALTER TABLE public.tilt_entries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tilt_own" ON public.tilt_entries FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- =========== EARN IN ===========
CREATE TABLE public.earnin_cycles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  week_start DATE NOT NULL,
  repayment_date DATE NOT NULL,
  repayment_amount NUMERIC(12,2) NOT NULL DEFAULT 521.96,
  withdrawals JSONB NOT NULL DEFAULT '{"fri":{"amount":155.99,"taken":false},"sat":{"amount":155.99,"taken":false},"sun":{"amount":105.99,"taken":false},"mon":{"amount":53.99,"taken":false}}'::jsonb,
  status TEXT NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.earnin_cycles TO authenticated;
GRANT ALL ON public.earnin_cycles TO service_role;
ALTER TABLE public.earnin_cycles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ec_own" ON public.earnin_cycles FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- =========== AFTERPAY ===========
CREATE TABLE public.afterpay_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  total NUMERIC(12,2) NOT NULL,
  purchase_date DATE NOT NULL DEFAULT CURRENT_DATE,
  status TEXT NOT NULL DEFAULT 'active',
  payments JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.afterpay_items TO authenticated;
GRANT ALL ON public.afterpay_items TO service_role;
ALTER TABLE public.afterpay_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ap_own" ON public.afterpay_items FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- =========== SAVINGS ===========
CREATE TABLE public.savings_goals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  target_amount NUMERIC(12,2),
  target_date DATE,
  saved NUMERIC(12,2) NOT NULL DEFAULT 0,
  mode TEXT NOT NULL DEFAULT 'open', -- goal|open
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.savings_goals TO authenticated;
GRANT ALL ON public.savings_goals TO service_role;
ALTER TABLE public.savings_goals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "sg_own" ON public.savings_goals FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE TABLE public.savings_deposits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  goal_id UUID NOT NULL REFERENCES public.savings_goals(id) ON DELETE CASCADE,
  amount NUMERIC(12,2) NOT NULL,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.savings_deposits TO authenticated;
GRANT ALL ON public.savings_deposits TO service_role;
ALTER TABLE public.savings_deposits ENABLE ROW LEVEL SECURITY;
CREATE POLICY "sd_own" ON public.savings_deposits FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- =========== AUTO-CREATE PROFILE + SEED DATA ON SIGNUP ===========
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  uid UUID := NEW.id;
  d DATE;
BEGIN
  INSERT INTO public.profiles (user_id) VALUES (uid) ON CONFLICT DO NOTHING;

  -- Accounts
  INSERT INTO public.accounts (user_id, name, slug, sort_order) VALUES
    (uid, 'Chase Debit Card', 'chase', 1),
    (uid, 'Capital One Debit Card', 'capitalone', 2),
    (uid, 'Cash App Debit Card', 'cashapp', 3),
    (uid, 'PayPal Debit Card', 'paypal', 4);

  -- Subscriptions
  INSERT INTO public.subscriptions (user_id, name, amount, due_day, due_note, frequency, sort_order) VALUES
    (uid, 'Netflix', 8.65, 23, NULL, 'monthly', 1),
    (uid, 'Amazon Prime', 0.00, 7, 'Currently free', 'monthly', 2),
    (uid, 'TXU Electric', 110.00, 26, NULL, 'monthly', 3),
    (uid, 'Spectrum Internet', 50.26, 25, NULL, 'monthly', 4),
    (uid, 'Spectrum Mobile (Flip)', 2.22, 19, NULL, 'monthly', 5),
    (uid, 'iPhone Data', 55.00, NULL, 'Flexible', 'monthly', 6),
    (uid, 'Rent', 1433.03, 1, '1st-3rd', 'monthly', 7),
    (uid, 'Apt Insurance', 19.17, 2, NULL, 'monthly', 8),
    (uid, 'Amazon Kindle', 12.98, 21, NULL, 'monthly', 9),
    (uid, 'Spotify', 14.06, 21, NULL, 'monthly', 10),
    (uid, 'Capital One CR', 61.00, 17, NULL, 'monthly', 11),
    (uid, 'Chase CR', 40.00, 6, NULL, 'monthly', 12),
    (uid, 'Car Payment', 530.00, 15, NULL, 'monthly', 13),
    (uid, 'Marcus Medicine', 50.00, 23, NULL, 'monthly', 14),
    (uid, 'Marcus Food', 50.87, 16, NULL, 'bimonthly', 15),
    (uid, 'Oliver Food', 3.00, NULL, 'Bi-weekly', 'biweekly', 16),
    (uid, 'College', 135.00, 28, 'Before EOM', 'monthly', 17),
    (uid, 'IONOS', 1.00, 21, NULL, 'monthly', 18),
    (uid, 'Uber Subscription', 9.99, 21, NULL, 'monthly', 19);

  -- Debts
  INSERT INTO public.debts (user_id, name, starting_balance, current_balance, min_payment, apr) VALUES
    (uid, 'Chase Credit Card', 0, 0, 40.00, 24.99),
    (uid, 'Capital One Credit Card', 0, 0, 61.00, 26.99),
    (uid, 'College Debt', 0, 0, 135.00, NULL);

  -- Paychecks: every Friday starting 2026-05-22 for next 26 weeks
  d := DATE '2026-05-22';
  FOR i IN 0..25 LOOP
    INSERT INTO public.paychecks (user_id, amount, date, source, is_recurring)
    VALUES (uid, 980.00, d + (i*7), 'paycheck', true);
  END LOOP;

  -- TILT pre-fill: $400 used, repayment May 29 2026
  INSERT INTO public.tilt_entries (user_id, amount, fee, received_amount, taken_date, reason, delivery, plan, status, repayment_schedule)
  VALUES (uid, 400.00, 12.00, 388.00, '2026-05-22', 'Initial balance', 'instant', 'A', 'active',
    '[{"date":"2026-05-29","amount":400.00,"paid":false}]'::jsonb);

  -- Afterpay: Walmart gift card
  INSERT INTO public.afterpay_items (user_id, name, total, purchase_date, status, payments)
  VALUES (uid, 'Walmart Gift Card', 150.00, '2026-05-03', 'active',
    '[
      {"due":"2026-05-03","amount":37.50,"paid":true},
      {"due":"2026-05-17","amount":37.50,"paid":true},
      {"due":"2026-05-31","amount":37.50,"paid":false},
      {"due":"2026-06-14","amount":37.50,"paid":false}
    ]'::jsonb);

  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- updated_at trigger
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END $$;

DO $$ DECLARE t TEXT;
BEGIN
  FOR t IN SELECT unnest(ARRAY['profiles','accounts','transactions','subscriptions','paychecks','debts','tilt_entries','earnin_cycles','afterpay_items','savings_goals'])
  LOOP
    EXECUTE format('CREATE TRIGGER trg_%I_updated BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();', t, t);
  END LOOP;
END $$;
