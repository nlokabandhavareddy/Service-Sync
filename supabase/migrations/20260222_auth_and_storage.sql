-- ==============================================================================
-- ServiceSync Step 8 Migration: Auth Profile Trigger, Triggers & Media Storage
-- Run AFTER 20260221_init_schema.sql in your Supabase SQL Editor
-- ==============================================================================

-- 0. Ensure Phase 3/4 columns exist if 20260221_init_schema.sql was run earlier
ALTER TABLE public.media
    ADD COLUMN IF NOT EXISTS estimate_item_id UUID REFERENCES public.estimate_items(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS uploader_name TEXT,
    ADD COLUMN IF NOT EXISTS original_url TEXT,
    ADD COLUMN IF NOT EXISTS annotated_url TEXT;

CREATE INDEX IF NOT EXISTS idx_media_estimate_item_id ON public.media(estimate_item_id);

ALTER TABLE public.job_events
    ADD COLUMN IF NOT EXISTS actor_name TEXT;

-- 0b. Auto-recalculate jobs.total_estimate when customers approve/decline items
CREATE OR REPLACE FUNCTION public.recalculate_job_estimate_total()
RETURNS TRIGGER AS $$
DECLARE
    target_job_id UUID;
BEGIN
    target_job_id := COALESCE(NEW.job_id, OLD.job_id);
    UPDATE public.jobs
    SET
        total_estimate = COALESCE((
            SELECT SUM(total_cost)
            FROM public.estimate_items
            WHERE job_id = target_job_id AND status <> 'declined'
        ), 0.00),
        updated_at = timezone('utc'::text, now())
    WHERE id = target_job_id;
    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_recalculate_job_estimate ON public.estimate_items;
CREATE TRIGGER trg_recalculate_job_estimate
    AFTER INSERT OR UPDATE OR DELETE ON public.estimate_items
    FOR EACH ROW
    EXECUTE FUNCTION public.recalculate_job_estimate_total();

-- 1. Allow authenticated users to insert their own profile row
DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;
CREATE POLICY "Users can insert their own profile"
    ON public.profiles FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = id);

-- 2. Automatically create a public.profiles row on Supabase Auth signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
    assigned_role TEXT;
BEGIN
    assigned_role := COALESCE(NEW.raw_user_meta_data->>'role', 'customer');
    IF assigned_role NOT IN ('customer', 'mechanic', 'admin') THEN
        assigned_role := 'customer';
    END IF;

    INSERT INTO public.profiles (id, role, full_name, email)
    VALUES (
        NEW.id,
        assigned_role,
        COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
        COALESCE(NEW.email, '')
    )
    ON CONFLICT (id) DO NOTHING;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_new_user();

-- 3. Create public Storage bucket for annotated inspection photos
INSERT INTO storage.buckets (id, name, public)
VALUES ('inspection-media', 'inspection-media', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public read access for inspection media" ON storage.objects;
CREATE POLICY "Public read access for inspection media"
    ON storage.objects FOR SELECT
    TO public
    USING (bucket_id = 'inspection-media');

DROP POLICY IF EXISTS "Mechanics and admins can upload inspection media" ON storage.objects;
CREATE POLICY "Mechanics and admins can upload inspection media"
    ON storage.objects FOR INSERT
    TO authenticated
    WITH CHECK (
        bucket_id = 'inspection-media'
        AND public.get_user_role() IN ('mechanic', 'admin')
    );

DROP POLICY IF EXISTS "Mechanics and admins can update inspection media" ON storage.objects;
CREATE POLICY "Mechanics and admins can update inspection media"
    ON storage.objects FOR UPDATE
    TO authenticated
    USING (
        bucket_id = 'inspection-media'
        AND public.get_user_role() IN ('mechanic', 'admin')
    )
    WITH CHECK (
        bucket_id = 'inspection-media'
        AND public.get_user_role() IN ('mechanic', 'admin')
    );

DROP POLICY IF EXISTS "Mechanics and admins can delete inspection media" ON storage.objects;
CREATE POLICY "Mechanics and admins can delete inspection media"
    ON storage.objects FOR DELETE
    TO authenticated
    USING (
        bucket_id = 'inspection-media'
        AND public.get_user_role() IN ('mechanic', 'admin')
    );
