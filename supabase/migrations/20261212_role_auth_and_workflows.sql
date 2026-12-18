-- ==============================================================================
-- ServiceSync Role Auth, Approval & Complete Dashboard Tables Migration
-- Additive only: preserves all existing tables and data.
-- ==============================================================================

-- 1. Extend profiles with role-specific registration & approval fields
ALTER TABLE public.profiles
    ADD COLUMN IF NOT EXISTS address TEXT,
    ADD COLUMN IF NOT EXISTS experience TEXT,
    ADD COLUMN IF NOT EXISTS specialization TEXT,
    ADD COLUMN IF NOT EXISTS service_center_details TEXT,
    ADD COLUMN IF NOT EXISTS approval_status TEXT NOT NULL DEFAULT 'approved'
        CHECK (approval_status IN ('pending', 'approved', 'rejected'));

UPDATE public.profiles
SET approval_status = 'approved'
WHERE approval_status IS NULL;

-- 2. Extend jobs with booking & payment tracking columns
ALTER TABLE public.jobs
    ADD COLUMN IF NOT EXISTS booking_date TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS service_type TEXT,
    ADD COLUMN IF NOT EXISTS payment_status TEXT NOT NULL DEFAULT 'unpaid'
        CHECK (payment_status IN ('unpaid', 'paid', 'refunded')),
    ADD COLUMN IF NOT EXISTS paid_amount NUMERIC(10, 2) DEFAULT 0.00,
    ADD COLUMN IF NOT EXISTS paid_at TIMESTAMPTZ;

-- 3. Service Bays Table
CREATE TABLE IF NOT EXISTS public.service_bays (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    garage_id UUID NOT NULL REFERENCES public.garages(id) ON DELETE CASCADE,
    bay_name TEXT NOT NULL,
    bay_type TEXT NOT NULL DEFAULT 'General Service',
    status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'occupied', 'maintenance')),
    assigned_job_id UUID REFERENCES public.jobs(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE (garage_id, bay_name)
);

CREATE INDEX IF NOT EXISTS idx_service_bays_garage_id ON public.service_bays(garage_id);

INSERT INTO public.service_bays (garage_id, bay_name, bay_type, status)
VALUES
    ('a0000000-0000-0000-0000-000000000001', 'Bay 1 (Quick Lube & Tire)', 'Express Service', 'available'),
    ('a0000000-0000-0000-0000-000000000001', 'Bay 2 (Diagnostic Lift)', 'Diagnostics', 'available'),
    ('a0000000-0000-0000-0000-000000000001', 'Bay 3 (Hydraulic Lift)', 'Heavy Mechanical', 'occupied'),
    ('a0000000-0000-0000-0000-000000000001', 'Bay 4 (EV & Hybrid Specialist)', 'High Voltage EV', 'available'),
    ('a0000000-0000-0000-0000-000000000001', 'Bay 5 (Alignment Rig)', 'Wheel & Alignment', 'available'),
    ('a0000000-0000-0000-0000-000000000002', 'Bay A1 (Euro Diagnostics)', 'Diagnostics', 'available'),
    ('a0000000-0000-0000-0000-000000000002', 'Bay A2 (Powertrain Lift)', 'Heavy Mechanical', 'available')
ON CONFLICT (garage_id, bay_name) DO NOTHING;

-- 4. Payments Table
CREATE TABLE IF NOT EXISTS public.payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    job_id UUID NOT NULL REFERENCES public.jobs(id) ON DELETE CASCADE,
    customer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    garage_id UUID NOT NULL REFERENCES public.garages(id) ON DELETE CASCADE,
    amount NUMERIC(10, 2) NOT NULL CHECK (amount >= 0),
    method TEXT NOT NULL DEFAULT 'Card',
    transaction_ref TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'paid' CHECK (status IN ('pending', 'paid', 'refunded')),
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_payments_customer_id ON public.payments(customer_id);
CREATE INDEX IF NOT EXISTS idx_payments_job_id ON public.payments(job_id);

CREATE OR REPLACE FUNCTION public.mark_job_paid_on_payment()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.status = 'paid' THEN
        UPDATE public.jobs
        SET
            payment_status = 'paid',
            paid_amount = NEW.amount,
            paid_at = NEW.created_at,
            updated_at = timezone('utc'::text, now())
        WHERE id = NEW.job_id;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

REVOKE ALL ON FUNCTION public.mark_job_paid_on_payment() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_mark_job_paid ON public.payments;
CREATE TRIGGER trg_mark_job_paid
    AFTER INSERT ON public.payments
    FOR EACH ROW
    EXECUTE FUNCTION public.mark_job_paid_on_payment();

-- 5. Hardened get_user_role(): pending/rejected mechanics do not get mechanic RLS privileges
CREATE OR REPLACE FUNCTION public.get_user_role()
RETURNS TEXT AS $$
    SELECT CASE
        WHEN role = 'mechanic' AND approval_status <> 'approved' THEN 'pending_mechanic'
        ELSE role
    END
    FROM public.profiles
    WHERE id = auth.uid();
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;

REVOKE ALL ON FUNCTION public.get_user_role() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_user_role() TO authenticated;

-- 6. Hardened handle_new_user(): never accept 'admin' from public signup; force mechanic pending
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
    requested_role TEXT;
    assigned_role TEXT;
    assigned_status TEXT;
    parsed_garage_id UUID;
BEGIN
    requested_role := COALESCE(NEW.raw_user_meta_data->>'role', 'customer');
    IF requested_role = 'mechanic' THEN
        assigned_role := 'mechanic';
        assigned_status := 'pending';
    ELSE
        assigned_role := 'customer';
        assigned_status := 'approved';
    END IF;

    BEGIN
        parsed_garage_id := NULLIF(NEW.raw_user_meta_data->>'garage_id', '')::UUID;
    EXCEPTION WHEN OTHERS THEN
        parsed_garage_id := NULL;
    END;

    INSERT INTO public.profiles (
        id,
        role,
        full_name,
        phone,
        email,
        address,
        experience,
        specialization,
        service_center_details,
        garage_id,
        approval_status
    )
    VALUES (
        NEW.id,
        assigned_role,
        COALESCE(NULLIF(NEW.raw_user_meta_data->>'full_name', ''), split_part(NEW.email, '@', 1)),
        NULLIF(NEW.raw_user_meta_data->>'phone', ''),
        COALESCE(NEW.email, ''),
        NULLIF(NEW.raw_user_meta_data->>'address', ''),
        NULLIF(NEW.raw_user_meta_data->>'experience', ''),
        NULLIF(NEW.raw_user_meta_data->>'specialization', ''),
        NULLIF(NEW.raw_user_meta_data->>'service_center_details', ''),
        parsed_garage_id,
        assigned_status
    )
    ON CONFLICT (id) DO NOTHING;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.get_own_profile_privileges()
RETURNS TABLE(curr_role TEXT, curr_status TEXT) AS $$
    SELECT role, approval_status FROM public.profiles WHERE id = auth.uid();
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;

REVOKE ALL ON FUNCTION public.get_own_profile_privileges() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_own_profile_privileges() TO authenticated;

-- 7. Update RLS Policies for profiles, vehicles, jobs, service_bays, payments
ALTER TABLE public.service_bays ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public profiles are readable by authenticated users" ON public.profiles;
CREATE POLICY "Users read own profile and staff read profiles"
    ON public.profiles FOR SELECT
    TO authenticated
    USING (
        (select auth.uid()) = id
        OR public.get_user_role() IN ('mechanic', 'admin')
    );

DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;
CREATE POLICY "Users can insert customer profile only"
    ON public.profiles FOR INSERT
    TO authenticated
    WITH CHECK (
        (select auth.uid()) = id
        AND role = 'customer'
        AND approval_status = 'approved'
    );

DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
CREATE POLICY "Users can update own non-privilege profile fields"
    ON public.profiles FOR UPDATE
    TO authenticated
    USING ((select auth.uid()) = id)
    WITH CHECK (
        (select auth.uid()) = id
        AND role = (SELECT curr_role FROM public.get_own_profile_privileges())
        AND approval_status = (SELECT curr_status FROM public.get_own_profile_privileges())
    );

DROP POLICY IF EXISTS "Admins can update any profile" ON public.profiles;
CREATE POLICY "Admins can update any profile"
    ON public.profiles FOR UPDATE
    TO authenticated
    USING (public.get_user_role() = 'admin')
    WITH CHECK (public.get_user_role() = 'admin');

DROP POLICY IF EXISTS "Customers can delete their own vehicles" ON public.vehicles;
CREATE POLICY "Customers can delete their own vehicles"
    ON public.vehicles FOR DELETE
    TO authenticated
    USING (
        customer_id = (select auth.uid())
        OR public.get_user_role() = 'admin'
    );

DROP POLICY IF EXISTS "Customers can book jobs for their own vehicles" ON public.jobs;
CREATE POLICY "Customers can book jobs for their own vehicles"
    ON public.jobs FOR INSERT
    TO authenticated
    WITH CHECK (
        customer_id = (select auth.uid())
        AND status = 'checked_in'
        AND EXISTS (
            SELECT 1 FROM public.vehicles v
            WHERE v.id = jobs.vehicle_id AND v.customer_id = (select auth.uid())
        )
    );

DROP POLICY IF EXISTS "Service bays viewable by authenticated users" ON public.service_bays;
CREATE POLICY "Service bays viewable by authenticated users"
    ON public.service_bays FOR SELECT
    TO authenticated
    USING (true);

DROP POLICY IF EXISTS "Admins and mechanics can manage service bays" ON public.service_bays;
CREATE POLICY "Admins and mechanics can manage service bays"
    ON public.service_bays FOR ALL
    TO authenticated
    USING (public.get_user_role() IN ('mechanic', 'admin'))
    WITH CHECK (public.get_user_role() IN ('mechanic', 'admin'));

DROP POLICY IF EXISTS "Customers view own payments and admins view all" ON public.payments;
CREATE POLICY "Customers view own payments and admins view all"
    ON public.payments FOR SELECT
    TO authenticated
    USING (
        customer_id = (select auth.uid())
        OR public.get_user_role() = 'admin'
    );

DROP POLICY IF EXISTS "Customers can create payments for their own jobs" ON public.payments;
CREATE POLICY "Customers can create payments for their own jobs"
    ON public.payments FOR INSERT
    TO authenticated
    WITH CHECK (
        customer_id = (select auth.uid())
        AND EXISTS (
            SELECT 1 FROM public.jobs j
            WHERE j.id = payments.job_id AND j.customer_id = (select auth.uid())
        )
    );

DO $$
BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.service_bays;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.payments;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
