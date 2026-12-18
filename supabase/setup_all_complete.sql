-- >>> BEGIN supabase/setup_all.sql
-- ServiceSync Complete Cloud Setup (Schema + Auth/Storage + Seed)

-- ==============================================================================
-- ServiceSync Physical Database Schema & RLS Policies
-- Compatible with PostgreSQL 15+ / Supabase
-- ==============================================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Garages Table
CREATE TABLE IF NOT EXISTS public.garages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    address TEXT NOT NULL,
    phone TEXT NOT NULL,
    email TEXT,
    rating_avg NUMERIC(3, 2) DEFAULT 5.00 CHECK (rating_avg >= 1.00 AND rating_avg <= 5.00),
    rating_count INTEGER DEFAULT 0 CHECK (rating_count >= 0),
    total_bays INTEGER DEFAULT 6,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. Profiles Table (Linked with Supabase Auth users)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    role TEXT NOT NULL CHECK (role IN ('customer', 'mechanic', 'admin')),
    full_name TEXT NOT NULL,
    phone TEXT,
    email TEXT NOT NULL,
    avatar_url TEXT,
    garage_id UUID REFERENCES public.garages(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. Technicians Table
CREATE TABLE IF NOT EXISTS public.technicians (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    garage_id UUID NOT NULL REFERENCES public.garages(id) ON DELETE CASCADE,
    profile_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    name TEXT NOT NULL,
    specialization TEXT DEFAULT 'Master Diagnostic Technician',
    phone TEXT,
    avatar_url TEXT,
    rating_avg NUMERIC(3, 2) DEFAULT 5.00 CHECK (rating_avg >= 1.00 AND rating_avg <= 5.00),
    rating_count INTEGER DEFAULT 0 CHECK (rating_count >= 0),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 4. Vehicles Table (Customer-owned)
CREATE TABLE IF NOT EXISTS public.vehicles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    vin TEXT,
    license_plate TEXT NOT NULL,
    make TEXT NOT NULL,
    model TEXT NOT NULL,
    year INTEGER NOT NULL CHECK (year >= 1970 AND year <= 2030),
    color TEXT,
    mileage INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Index on vehicle registration for universal search
CREATE INDEX IF NOT EXISTS idx_vehicles_license_plate ON public.vehicles(license_plate);
CREATE INDEX IF NOT EXISTS idx_vehicles_customer_id ON public.vehicles(customer_id);

-- 5. Jobs Table (Digital Job Card)
CREATE TABLE IF NOT EXISTS public.jobs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    job_number TEXT UNIQUE NOT NULL,
    customer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    vehicle_id UUID NOT NULL REFERENCES public.vehicles(id) ON DELETE CASCADE,
    garage_id UUID NOT NULL REFERENCES public.garages(id) ON DELETE CASCADE,
    technician_id UUID REFERENCES public.technicians(id) ON DELETE SET NULL,
    bay_number TEXT NOT NULL,
    status TEXT NOT NULL CHECK (
        status IN (
            'checked_in',
            'inspection',
            'awaiting_approval',
            'in_progress',
            'quality_check',
            'ready',
            'completed',
            'cancelled'
        )
    ) DEFAULT 'checked_in',
    current_stage_notes TEXT,
    intake_mileage INTEGER,
    customer_concern TEXT,
    total_estimate NUMERIC(10, 2) DEFAULT 0.00,
    total_actual NUMERIC(10, 2) DEFAULT 0.00,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_jobs_customer_id ON public.jobs(customer_id);
CREATE INDEX IF NOT EXISTS idx_jobs_garage_id ON public.jobs(garage_id);
CREATE INDEX IF NOT EXISTS idx_jobs_vehicle_id ON public.jobs(vehicle_id);
CREATE INDEX IF NOT EXISTS idx_jobs_status ON public.jobs(status);

-- 6. Estimate Items Table (Pre-work quote items)
CREATE TABLE IF NOT EXISTS public.estimate_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    job_id UUID NOT NULL REFERENCES public.jobs(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    reason TEXT,
    part_cost NUMERIC(10, 2) DEFAULT 0.00 CHECK (part_cost >= 0),
    labor_cost NUMERIC(10, 2) DEFAULT 0.00 CHECK (labor_cost >= 0),
    total_cost NUMERIC(10, 2) NOT NULL CHECK (total_cost >= 0),
    status TEXT NOT NULL CHECK (status IN ('pending', 'approved', 'declined')) DEFAULT 'pending',
    customer_comment TEXT,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_estimate_items_job_id ON public.estimate_items(job_id);

-- 7. Media Table (Photos with annotation data and short videos)
CREATE TABLE IF NOT EXISTS public.media (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    job_id UUID NOT NULL REFERENCES public.jobs(id) ON DELETE CASCADE,
    estimate_item_id UUID REFERENCES public.estimate_items(id) ON DELETE SET NULL,
    uploader_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    uploader_name TEXT,
    media_type TEXT NOT NULL CHECK (media_type IN ('photo', 'video')) DEFAULT 'photo',
    url TEXT NOT NULL,
    original_url TEXT,
    annotated_url TEXT,
    thumbnail_url TEXT,
    caption TEXT,
    annotations JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_media_job_id ON public.media(job_id);
CREATE INDEX IF NOT EXISTS idx_media_estimate_item_id ON public.media(estimate_item_id);

-- 8. Job Events Table (Live activity feed)
CREATE TABLE IF NOT EXISTS public.job_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    job_id UUID NOT NULL REFERENCES public.jobs(id) ON DELETE CASCADE,
    actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    actor_name TEXT,
    event_type TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_job_events_job_id ON public.job_events(job_id);
CREATE INDEX IF NOT EXISTS idx_job_events_created_at ON public.job_events(created_at DESC);

-- 9. Ratings Table (Per-technician and per-garage review)
CREATE TABLE IF NOT EXISTS public.ratings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    job_id UUID UNIQUE NOT NULL REFERENCES public.jobs(id) ON DELETE CASCADE,
    customer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    technician_id UUID NOT NULL REFERENCES public.technicians(id) ON DELETE CASCADE,
    garage_id UUID NOT NULL REFERENCES public.garages(id) ON DELETE CASCADE,
    score INTEGER NOT NULL CHECK (score >= 1 AND score <= 5),
    comment TEXT,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_ratings_technician_id ON public.ratings(technician_id);
CREATE INDEX IF NOT EXISTS idx_ratings_garage_id ON public.ratings(garage_id);

-- ==============================================================================
-- Server-Side Enforcement Function & Trigger
-- RULE: Work CANNOT move to 'in_progress' until EVERY estimate item is approved or declined!
-- ==============================================================================
CREATE OR REPLACE FUNCTION public.enforce_estimate_approval_before_repair()
RETURNS TRIGGER AS $$
DECLARE
    pending_count INTEGER;
BEGIN
    -- Only check when transitioning TO 'in_progress' from another status
    IF NEW.status = 'in_progress' AND (OLD.status IS NULL OR OLD.status <> 'in_progress') THEN
        SELECT count(*)
        INTO pending_count
        FROM public.estimate_items
        WHERE job_id = NEW.id AND status = 'pending';

        IF pending_count > 0 THEN
            RAISE EXCEPTION 'Cannot move job to "in_progress". There are % estimate item(s) awaiting customer approval.', pending_count;
        END IF;
    END IF;

    -- Auto-update updated_at timestamp
    NEW.updated_at = timezone('utc'::text, now());
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_enforce_estimate_approval ON public.jobs;
CREATE TRIGGER trg_enforce_estimate_approval
    BEFORE UPDATE ON public.jobs
    FOR EACH ROW
    EXECUTE FUNCTION public.enforce_estimate_approval_before_repair();

-- ==============================================================================
-- Function: Auto-update average ratings for Technicians and Garages
-- ==============================================================================
CREATE OR REPLACE FUNCTION public.update_technician_and_garage_ratings()
RETURNS TRIGGER AS $$
BEGIN
    -- Recalculate Technician rating
    UPDATE public.technicians
    SET 
        rating_avg = COALESCE((SELECT ROUND(AVG(score)::numeric, 2) FROM public.ratings WHERE technician_id = NEW.technician_id), 5.00),
        rating_count = (SELECT count(*) FROM public.ratings WHERE technician_id = NEW.technician_id)
    WHERE id = NEW.technician_id;

    -- Recalculate Garage rating
    UPDATE public.garages
    SET 
        rating_avg = COALESCE((SELECT ROUND(AVG(score)::numeric, 2) FROM public.ratings WHERE garage_id = NEW.garage_id), 5.00),
        rating_count = (SELECT count(*) FROM public.ratings WHERE garage_id = NEW.garage_id)
    WHERE id = NEW.garage_id;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_update_ratings ON public.ratings;
CREATE TRIGGER trg_update_ratings
    AFTER INSERT OR UPDATE ON public.ratings
    FOR EACH ROW
    EXECUTE FUNCTION public.update_technician_and_garage_ratings();

-- ==============================================================================
-- Row-Level Security (RLS) Setup
-- Customers can only see their own vehicles, jobs, media, and estimates.
-- Mechanics and Admins have authorized access based on their garage.
-- ==============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.garages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.technicians ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vehicles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.estimate_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.media ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ratings ENABLE ROW LEVEL SECURITY;

-- Helper function: Get user role
CREATE OR REPLACE FUNCTION public.get_user_role()
RETURNS TEXT AS $$
    SELECT role FROM public.profiles WHERE id = auth.uid();
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- Profiles Policies
DROP POLICY IF EXISTS "Public profiles are readable by authenticated users" ON public.profiles;
CREATE POLICY "Public profiles are readable by authenticated users"
    ON public.profiles FOR SELECT
    TO authenticated
    USING (true);

DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
CREATE POLICY "Users can update their own profile"
    ON public.profiles FOR UPDATE
    TO authenticated
    USING (auth.uid() = id);

-- Garages Policies
DROP POLICY IF EXISTS "Garages are viewable by all authenticated users" ON public.garages;
CREATE POLICY "Garages are viewable by all authenticated users"
    ON public.garages FOR SELECT
    TO authenticated
    USING (true);

DROP POLICY IF EXISTS "Admins can manage their garage" ON public.garages;
CREATE POLICY "Admins can manage their garage"
    ON public.garages FOR ALL
    TO authenticated
    USING (public.get_user_role() = 'admin');

-- Technicians Policies
DROP POLICY IF EXISTS "Technicians viewable by authenticated users" ON public.technicians;
CREATE POLICY "Technicians viewable by authenticated users"
    ON public.technicians FOR SELECT
    TO authenticated
    USING (true);

DROP POLICY IF EXISTS "Mechanics and Admins can update technician details" ON public.technicians;
CREATE POLICY "Mechanics and Admins can update technician details"
    ON public.technicians FOR ALL
    TO authenticated
    USING (public.get_user_role() IN ('mechanic', 'admin'));

-- Vehicles Policies
DROP POLICY IF EXISTS "Customers view their own vehicles" ON public.vehicles;
CREATE POLICY "Customers view their own vehicles"
    ON public.vehicles FOR SELECT
    TO authenticated
    USING (
        customer_id = auth.uid() 
        OR public.get_user_role() IN ('mechanic', 'admin')
    );

DROP POLICY IF EXISTS "Customers can insert their own vehicles" ON public.vehicles;
CREATE POLICY "Customers can insert their own vehicles"
    ON public.vehicles FOR INSERT
    TO authenticated
    WITH CHECK (
        customer_id = auth.uid() 
        OR public.get_user_role() IN ('mechanic', 'admin')
    );

DROP POLICY IF EXISTS "Customers can update their own vehicles" ON public.vehicles;
CREATE POLICY "Customers can update their own vehicles"
    ON public.vehicles FOR UPDATE
    TO authenticated
    USING (
        customer_id = auth.uid() 
        OR public.get_user_role() IN ('mechanic', 'admin')
    );

-- Jobs Policies
DROP POLICY IF EXISTS "Customers view jobs for their vehicles" ON public.jobs;
CREATE POLICY "Customers view jobs for their vehicles"
    ON public.jobs FOR SELECT
    TO authenticated
    USING (
        customer_id = auth.uid() 
        OR public.get_user_role() IN ('mechanic', 'admin')
    );

DROP POLICY IF EXISTS "Mechanics and admins can create jobs" ON public.jobs;
CREATE POLICY "Mechanics and admins can create jobs"
    ON public.jobs FOR INSERT
    TO authenticated
    WITH CHECK (public.get_user_role() IN ('mechanic', 'admin'));

DROP POLICY IF EXISTS "Mechanics and admins can update jobs" ON public.jobs;
CREATE POLICY "Mechanics and admins can update jobs"
    ON public.jobs FOR UPDATE
    TO authenticated
    USING (public.get_user_role() IN ('mechanic', 'admin'));

-- Estimate Items Policies
DROP POLICY IF EXISTS "Customers and mechanics can view estimate items" ON public.estimate_items;
CREATE POLICY "Customers and mechanics can view estimate items"
    ON public.estimate_items FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.jobs j
            WHERE j.id = estimate_items.job_id
            AND (j.customer_id = auth.uid() OR public.get_user_role() IN ('mechanic', 'admin'))
        )
    );

DROP POLICY IF EXISTS "Mechanics can create and edit estimate items" ON public.estimate_items;
CREATE POLICY "Mechanics can create and edit estimate items"
    ON public.estimate_items FOR INSERT
    TO authenticated
    WITH CHECK (public.get_user_role() IN ('mechanic', 'admin'));

DROP POLICY IF EXISTS "Customers can approve or decline estimate items" ON public.estimate_items;
CREATE POLICY "Customers can approve or decline estimate items"
    ON public.estimate_items FOR UPDATE
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.jobs j
            WHERE j.id = estimate_items.job_id
            AND (j.customer_id = auth.uid() OR public.get_user_role() IN ('mechanic', 'admin'))
        )
    );

-- Media Policies
DROP POLICY IF EXISTS "View media for authorized jobs" ON public.media;
CREATE POLICY "View media for authorized jobs"
    ON public.media FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.jobs j
            WHERE j.id = media.job_id
            AND (j.customer_id = auth.uid() OR public.get_user_role() IN ('mechanic', 'admin'))
        )
    );

DROP POLICY IF EXISTS "Mechanics can upload media" ON public.media;
CREATE POLICY "Mechanics can upload media"
    ON public.media FOR INSERT
    TO authenticated
    WITH CHECK (public.get_user_role() IN ('mechanic', 'admin'));

DROP POLICY IF EXISTS "Mechanics and admins can delete media" ON public.media;
CREATE POLICY "Mechanics and admins can delete media"
    ON public.media FOR DELETE
    TO authenticated
    USING (public.get_user_role() IN ('mechanic', 'admin'));

-- Job Events Policies
DROP POLICY IF EXISTS "View events for authorized jobs" ON public.job_events;
CREATE POLICY "View events for authorized jobs"
    ON public.job_events FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.jobs j
            WHERE j.id = job_events.job_id
            AND (j.customer_id = auth.uid() OR public.get_user_role() IN ('mechanic', 'admin'))
        )
    );

DROP POLICY IF EXISTS "Mechanics and system can insert events" ON public.job_events;
CREATE POLICY "Mechanics and system can insert events"
    ON public.job_events FOR INSERT
    TO authenticated
    WITH CHECK (true);

-- Ratings Policies
DROP POLICY IF EXISTS "View ratings" ON public.ratings;
CREATE POLICY "View ratings"
    ON public.ratings FOR SELECT
    TO authenticated
    USING (true);

DROP POLICY IF EXISTS "Customers can rate their own completed jobs" ON public.ratings;
CREATE POLICY "Customers can rate their own completed jobs"
    ON public.ratings FOR INSERT
    TO authenticated
    WITH CHECK (
        customer_id = auth.uid()
        AND EXISTS (
            SELECT 1 FROM public.jobs j
            WHERE j.id = ratings.job_id
            AND j.customer_id = auth.uid()
            AND j.status IN ('ready', 'completed')
        )
    );

-- Enable Realtime publication for relevant tables (idempotent)
DO $$
BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.jobs;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.estimate_items;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.media;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.job_events;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;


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


-- ==============================================================================
-- ServiceSync Seed Demo Data
-- Preloads Auth Users, Profiles, Garages, Technicians, Vehicles, and Jobs
-- Safe to re-run (uses ON CONFLICT DO NOTHING).
-- Demo login password for all seeded accounts: ServiceSync123!
-- ==============================================================================

-- 1. Garages
INSERT INTO public.garages (id, name, address, phone, email, rating_avg, rating_count, total_bays)
VALUES 
    ('a0000000-0000-0000-0000-000000000001', 'Apex Auto Hub & Performance Center', '742 Evergreen Terrace, Sector 4, Metro City', '+1 (555) 349-2810', 'support@apexautohub.com', 4.92, 142, 8),
    ('a0000000-0000-0000-0000-000000000002', 'Precision German Motors', '108 Industrial Parkway, Bay District', '+1 (555) 782-9901', 'service@precisiongerman.com', 4.85, 98, 6)
ON CONFLICT (id) DO NOTHING;

-- 2. Technicians
INSERT INTO public.technicians (id, garage_id, name, specialization, phone, avatar_url, rating_avg, rating_count, is_active)
VALUES
    ('b0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000001', 'Marcus "Speedy" Vance', 'Lead Diagnostics & Powertrain (ASE Master)', '+1 (555) 912-3841', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=256', 4.95, 87, true),
    ('b0000000-0000-0000-0000-000000000002', 'a0000000-0000-0000-0000-000000000001', 'Elena Rostova', 'Suspension, Braking & Calibration Specialist', '+1 (555) 834-1120', 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=256', 4.88, 54, true),
    ('b0000000-0000-0000-0000-000000000003', 'a0000000-0000-0000-0000-000000000002', 'David "Doc" Becker', 'High-Voltage EV & Electrical Systems', '+1 (555) 442-9019', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=256', 4.90, 61, true)
ON CONFLICT (id) DO NOTHING;

-- 3. Seed Auth Users (required before public.profiles due to profiles_id_fkey)
INSERT INTO auth.users (
    instance_id, id, aud, role, email, encrypted_password,
    email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
    created_at, updated_at,
    confirmation_token, email_change, email_change_token_new, recovery_token
)
VALUES
    (
        '00000000-0000-0000-0000-000000000000',
        'c0000000-0000-0000-0000-000000000001',
        'authenticated', 'authenticated', 'alex.rivera@example.com',
        crypt('ServiceSync123!', gen_salt('bf')),
        now(),
        '{"provider":"email","providers":["email"]}'::jsonb,
        '{"full_name":"Alex Rivera","role":"customer"}'::jsonb,
        now(), now(), '', '', '', ''
    ),
    (
        '00000000-0000-0000-0000-000000000000',
        'c0000000-0000-0000-0000-000000000002',
        'authenticated', 'authenticated', 'sophia.zhang@example.com',
        crypt('ServiceSync123!', gen_salt('bf')),
        now(),
        '{"provider":"email","providers":["email"]}'::jsonb,
        '{"full_name":"Sophia Zhang","role":"customer"}'::jsonb,
        now(), now(), '', '', '', ''
    ),
    (
        '00000000-0000-0000-0000-000000000000',
        'c0000000-0000-0000-0000-000000000003',
        'authenticated', 'authenticated', 'marcus.mechanic@apexautohub.com',
        crypt('ServiceSync123!', gen_salt('bf')),
        now(),
        '{"provider":"email","providers":["email"]}'::jsonb,
        '{"full_name":"Marcus Vance","role":"mechanic"}'::jsonb,
        now(), now(), '', '', '', ''
    ),
    (
        '00000000-0000-0000-0000-000000000000',
        'c0000000-0000-0000-0000-000000000004',
        'authenticated', 'authenticated', 'admin@apexautohub.com',
        crypt('ServiceSync123!', gen_salt('bf')),
        now(),
        '{"provider":"email","providers":["email"]}'::jsonb,
        '{"full_name":"Sarah Jenkins","role":"admin"}'::jsonb,
        now(), now(), '', '', '', ''
    )
ON CONFLICT (id) DO NOTHING;

-- 3b. Seed Auth Identities (required by Supabase GoTrue for signInWithPassword)
INSERT INTO auth.identities (
    id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at
)
VALUES
    (
        'c0000000-0000-0000-0000-000000000001',
        'c0000000-0000-0000-0000-000000000001',
        'c0000000-0000-0000-0000-000000000001',
        '{"sub":"c0000000-0000-0000-0000-000000000001","email":"alex.rivera@example.com"}'::jsonb,
        'email', now(), now(), now()
    ),
    (
        'c0000000-0000-0000-0000-000000000002',
        'c0000000-0000-0000-0000-000000000002',
        'c0000000-0000-0000-0000-000000000002',
        '{"sub":"c0000000-0000-0000-0000-000000000002","email":"sophia.zhang@example.com"}'::jsonb,
        'email', now(), now(), now()
    ),
    (
        'c0000000-0000-0000-0000-000000000003',
        'c0000000-0000-0000-0000-000000000003',
        'c0000000-0000-0000-0000-000000000003',
        '{"sub":"c0000000-0000-0000-0000-000000000003","email":"marcus.mechanic@apexautohub.com"}'::jsonb,
        'email', now(), now(), now()
    ),
    (
        'c0000000-0000-0000-0000-000000000004',
        'c0000000-0000-0000-0000-000000000004',
        'c0000000-0000-0000-0000-000000000004',
        '{"sub":"c0000000-0000-0000-0000-000000000004","email":"admin@apexautohub.com"}'::jsonb,
        'email', now(), now(), now()
    )
ON CONFLICT (id) DO NOTHING;

-- 4. Profiles (Demo Users: Customer, Mechanic, Admin)
INSERT INTO public.profiles (id, role, full_name, phone, email, avatar_url, garage_id)
VALUES
    ('c0000000-0000-0000-0000-000000000001', 'customer', 'Alex Rivera', '+1 (555) 123-4567', 'alex.rivera@example.com', 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=256', NULL),
    ('c0000000-0000-0000-0000-000000000002', 'customer', 'Sophia Zhang', '+1 (555) 987-6543', 'sophia.zhang@example.com', 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=256', NULL),
    ('c0000000-0000-0000-0000-000000000003', 'mechanic', 'Marcus Vance', '+1 (555) 912-3841', 'marcus.mechanic@apexautohub.com', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=256', 'a0000000-0000-0000-0000-000000000001'),
    ('c0000000-0000-0000-0000-000000000004', 'admin', 'Sarah Jenkins', '+1 (555) 349-2810', 'admin@apexautohub.com', 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&q=80&w=256', 'a0000000-0000-0000-0000-000000000001')
ON CONFLICT (id) DO UPDATE SET
    phone = EXCLUDED.phone,
    avatar_url = EXCLUDED.avatar_url,
    garage_id = EXCLUDED.garage_id;

-- Link mechanic profile to technician record
UPDATE public.technicians
SET profile_id = 'c0000000-0000-0000-0000-000000000003'
WHERE id = 'b0000000-0000-0000-0000-000000000001';

-- 5. Vehicles
INSERT INTO public.vehicles (id, customer_id, vin, license_plate, make, model, year, color, mileage)
VALUES
    ('d0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000001', 'WBA3A5C59DFK19842', 'KA-01-MJ-2024', 'BMW', '330i M-Sport', 2022, 'Portimao Blue', 34250),
    ('d0000000-0000-0000-0000-000000000002', 'c0000000-0000-0000-0000-000000000001', '5YJ3E1EB7NF994012', 'KA-05-EV-8844', 'Tesla', 'Model 3 Long Range', 2023, 'Pearl White', 18900),
    ('d0000000-0000-0000-0000-000000000003', 'c0000000-0000-0000-0000-000000000002', 'JH4CU2F68CC001429', 'MH-12-AB-9876', 'Honda', 'Civic RS Turbo', 2021, 'Rallye Red', 42100)
ON CONFLICT (id) DO NOTHING;

-- 6. Active Demo Jobs
INSERT INTO public.jobs (
    id, job_number, customer_id, vehicle_id, garage_id, technician_id, 
    bay_number, status, current_stage_notes, intake_mileage, customer_concern, total_estimate, total_actual
) VALUES (
    'e0000000-0000-0000-0000-000000000001',
    'SS-2026-1042',
    'c0000000-0000-0000-0000-000000000001',
    'd0000000-0000-0000-0000-000000000001',
    'a0000000-0000-0000-0000-000000000001',
    'b0000000-0000-0000-0000-000000000001',
    'Bay 3 (Hydraulic Lift)',
    'awaiting_approval',
    'Multi-point inspection complete. Front brake rotor lip exceeds wear tolerance; lower control arm bushing has 3mm tear.',
    34250,
    'Slight metallic grinding vibration under deceleration and steering vibration at 65 mph.',
    485.00,
    0.00
) ON CONFLICT (id) DO NOTHING;

-- Estimate items for Job 1
INSERT INTO public.estimate_items (id, job_id, name, reason, part_cost, labor_cost, total_cost, status)
VALUES
    ('f0000000-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-000000000001', 'Front Ceramic Brake Pads & Slotted Rotors', 'Pads measured at 2.2mm (critical limit is 3.0mm). Heavy grooving on front rotors.', 220.00, 95.00, 315.00, 'pending'),
    ('f0000000-0000-0000-0000-000000000002', 'e0000000-0000-0000-0000-000000000001', 'Brake Fluid Flush (DOT 4 High Temp LV)', 'Moisture content measured at 3.8% (safety threshold < 2.0%). Boiling point degraded.', 35.00, 45.00, 80.00, 'pending'),
    ('f0000000-0000-0000-0000-000000000003', 'e0000000-0000-0000-0000-000000000001', 'Cabin HEPA Filter Replacement', 'Airflow reduced by particulate blockage; odor detected upon A/C activation.', 45.00, 45.00, 90.00, 'approved')
ON CONFLICT (id) DO NOTHING;

-- Initial Activity Events for Job 1
INSERT INTO public.job_events (id, job_id, actor_id, actor_name, event_type, title, description, metadata)
VALUES
    ('a1000000-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000003', 'Marcus Vance', 'status_change', 'Vehicle Checked In', 'Vehicle received at Apex Auto Hub. Mileage: 34,250 mi. Assigned to Bay 3.', '{"status": "checked_in"}'::jsonb),
    ('a1000000-0000-0000-0000-000000000002', 'e0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000003', 'Marcus Vance', 'status_change', 'Inspection Commenced', 'Marcus Vance mounted vehicle on Bay 3 lift and started 40-point safety inspection.', '{"status": "inspection"}'::jsonb),
    ('a1000000-0000-0000-0000-000000000003', 'e0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000003', 'Marcus Vance', 'estimate_added', 'Pre-Work Estimate Uploaded', '3 estimate items prepared totaling $485.00. Awaiting customer authorization.', '{"total": 485.00}'::jsonb)
ON CONFLICT (id) DO NOTHING;



-- >>> BEGIN supabase/migrations/20261212_27page_extensions.sql
-- ServiceSync 27-Page Platform Extensions (Additive Only)
ALTER TABLE public.profiles
    ADD COLUMN IF NOT EXISTS city TEXT,
    ADD COLUMN IF NOT EXISTS state TEXT,
    ADD COLUMN IF NOT EXISTS postal_code TEXT,
    ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true;

ALTER TABLE public.vehicles
    ADD COLUMN IF NOT EXISTS fuel_type TEXT DEFAULT 'Petrol',
    ADD COLUMN IF NOT EXISTS vehicle_type TEXT DEFAULT 'Sedan',
    ADD COLUMN IF NOT EXISTS insurance_details TEXT,
    ADD COLUMN IF NOT EXISTS image_url TEXT;

ALTER TABLE public.garages
    ADD COLUMN IF NOT EXISTS services_offered TEXT[] DEFAULT ARRAY['General Service','Engine Repair','Brake Service','Oil Change','AC Repair','Electrical Repair','Tyre Service'],
    ADD COLUMN IF NOT EXISTS operating_hours TEXT DEFAULT 'Mon-Sat: 8:00 AM - 7:00 PM',
    ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION DEFAULT 12.9716,
    ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION DEFAULT 77.5946;

ALTER TABLE public.jobs
    ADD COLUMN IF NOT EXISTS booking_reference TEXT,
    ADD COLUMN IF NOT EXISTS preferred_time TEXT,
    ADD COLUMN IF NOT EXISTS estimated_completion TIMESTAMPTZ;

ALTER TABLE public.estimate_items
    ADD COLUMN IF NOT EXISTS quantity INTEGER NOT NULL DEFAULT 1,
    ADD COLUMN IF NOT EXISTS tax_amount NUMERIC(10, 2) DEFAULT 0.00,
    ADD COLUMN IF NOT EXISTS revision_number INTEGER NOT NULL DEFAULT 1,
    ADD COLUMN IF NOT EXISTS approved_at TIMESTAMPTZ;

ALTER TABLE public.ratings
    ADD COLUMN IF NOT EXISTS quality_score INTEGER DEFAULT 5,
    ADD COLUMN IF NOT EXISTS communication_score INTEGER DEFAULT 5,
    ADD COLUMN IF NOT EXISTS transparency_score INTEGER DEFAULT 5;

CREATE TABLE IF NOT EXISTS public.messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    job_id UUID NOT NULL REFERENCES public.jobs(id) ON DELETE CASCADE,
    sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    sender_name TEXT NOT NULL,
    sender_role TEXT NOT NULL,
    body TEXT NOT NULL,
    attachment_url TEXT,
    is_read BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_messages_job_id ON public.messages(job_id);

CREATE TABLE IF NOT EXISTS public.notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    job_id UUID REFERENCES public.jobs(id) ON DELETE CASCADE,
    notification_type TEXT NOT NULL DEFAULT 'general',
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    is_read BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON public.notifications(user_id);

CREATE TABLE IF NOT EXISTS public.admin_audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    admin_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    admin_name TEXT NOT NULL,
    action TEXT NOT NULL,
    target_id UUID,
    details TEXT,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);


-- >>> BEGIN supabase/migrations/20261212_role_auth_and_workflows.sql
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


-- >>> EXTEND PUBLIC.GARAGES & CREATE SERVICE_CENTERS VIEW + NEARBY SEARCH RPC
ALTER TABLE public.garages
    ADD COLUMN IF NOT EXISTS city TEXT,
    ADD COLUMN IF NOT EXISTS state TEXT,
    ADD COLUMN IF NOT EXISTS postal_code TEXT,
    ADD COLUMN IF NOT EXISTS image_url TEXT,
    ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true;

INSERT INTO public.garages (
    id, name, address, city, state, postal_code, latitude, longitude, phone, email,
    operating_hours, services_offered, image_url, rating_avg, rating_count, total_bays, is_active
)
VALUES
    (
        'a0000000-0000-0000-0000-000000000003',
        'Poonamallee Highway Auto Clinic',
        '456 Bangalore Trunk Road, Poonamallee, Chennai, Tamil Nadu 600056',
        'Chennai', 'Tamil Nadu', '600056',
        13.0473, 80.0945, '+91 44 2627 3311', 'care@poonamalleeauto.in',
        'Mon-Sat: 8:30 AM - 7:00 PM',
        ARRAY['General Service', 'Oil Change', 'Tyre Service', 'Brake Service'],
        'https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=900&q=80',
        4.70, 84, 6, true
    ),
    (
        'a0000000-0000-0000-0000-000000000004',
        'Sriperumbudur Express Auto Bay',
        'NH-48 Service Lane, Sriperumbudur, Tamil Nadu 602105',
        'Sriperumbudur', 'Tamil Nadu', '602105',
        12.9675, 79.9419, '+91 44 2716 2090', 'service@sriperumbudurauto.in',
        'Mon-Sat: 8:00 AM - 7:00 PM',
        ARRAY['General Service', 'Oil Change', 'Tyre Service', 'Brake Service'],
        'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=900&q=80',
        4.70, 62, 5, true
    ),
    (
        'a0000000-0000-0000-0000-000000000005',
        'Tambaram Gateway Motors',
        '210 GST Road, West Tambaram, Chennai, Tamil Nadu 600045',
        'Chennai', 'Tamil Nadu', '600045',
        12.9249, 80.1000, '+91 44 2226 8844', 'support@tambaramgateway.in',
        'Mon-Sat: 8:00 AM - 7:30 PM',
        ARRAY['General Service', 'Engine Repair', 'Brake Service', 'Oil Change'],
        'https://images.unsplash.com/photo-1549317661-bd82d8ce072f?auto=format&fit=crop&w=900&q=80',
        4.60, 75, 6, true
    ),
    (
        'a0000000-0000-0000-0000-000000000006',
        'Anna Nagar Precision Auto Care',
        'Plot 42, 2nd Avenue, Anna Nagar, Chennai, Tamil Nadu 600040',
        'Chennai', 'Tamil Nadu', '600040',
        13.0850, 80.2101, '+91 44 2621 4401', 'hello@annanagarprecision.in',
        'Mon-Sat: 8:30 AM - 7:00 PM',
        ARRAY['General Service', 'Engine Repair', 'Brake Service', 'Oil Change'],
        'https://images.unsplash.com/photo-1517524008697-84bbe3c3fd98?auto=format&fit=crop&w=900&q=80',
        4.80, 91, 6, true
    ),
    (
        'a0000000-0000-0000-0000-000000000007',
        'Velachery Bosch & Multi-Brand Hub',
        '112 Velachery Bypass Road, Velachery, Chennai, Tamil Nadu 600042',
        'Chennai', 'Tamil Nadu', '600042',
        12.9815, 80.2180, '+91 44 2243 9022', 'desk@velacherybosch.in',
        'Mon-Sat: 8:30 AM - 7:00 PM',
        ARRAY['General Service', 'Engine Repair', 'Electrical Repair', 'Tyre Service'],
        'https://images.unsplash.com/photo-1530046339160-ce3e530c7d2f?auto=format&fit=crop&w=900&q=80',
        4.70, 68, 6, true
    )
ON CONFLICT (id) DO UPDATE SET
    city = EXCLUDED.city,
    state = EXCLUDED.state,
    postal_code = EXCLUDED.postal_code,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    image_url = EXCLUDED.image_url,
    services_offered = EXCLUDED.services_offered,
    operating_hours = EXCLUDED.operating_hours,
    is_active = true;

CREATE OR REPLACE VIEW public.service_centers AS
SELECT
    g.id,
    g.name,
    g.address,
    g.city,
    g.state,
    g.postal_code,
    g.latitude,
    g.longitude,
    g.phone,
    g.email,
    g.rating_avg AS rating,
    g.rating_count,
    g.operating_hours AS opening_hours,
    g.services_offered AS services,
    g.image_url,
    g.is_active,
    g.total_bays,
    g.created_at
FROM public.garages g;

CREATE OR REPLACE FUNCTION public.get_nearby_service_centers(
    p_lat DOUBLE PRECISION DEFAULT NULL,
    p_lng DOUBLE PRECISION DEFAULT NULL,
    p_radius_km DOUBLE PRECISION DEFAULT 20,
    p_search TEXT DEFAULT NULL
)
RETURNS TABLE (
    id UUID,
    name TEXT,
    address TEXT,
    city TEXT,
    state TEXT,
    postal_code TEXT,
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    phone TEXT,
    email TEXT,
    rating NUMERIC,
    rating_count INTEGER,
    opening_hours TEXT,
    services TEXT[],
    image_url TEXT,
    is_active BOOLEAN,
    total_bays INTEGER,
    distance_km DOUBLE PRECISION
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    WITH base AS (
        SELECT
            g.id,
            g.name,
            g.address,
            g.city,
            g.state,
            g.postal_code,
            g.latitude,
            g.longitude,
            g.phone,
            g.email,
            g.rating_avg AS rating,
            g.rating_count,
            g.operating_hours AS opening_hours,
            g.services_offered AS services,
            g.image_url,
            g.is_active,
            g.total_bays,
            CASE
                WHEN p_lat IS NOT NULL AND p_lng IS NOT NULL AND g.latitude IS NOT NULL AND g.longitude IS NOT NULL THEN
                    6371.0 * 2.0 * ASIN(SQRT(
                        POWER(SIN(RADIANS(g.latitude - p_lat) / 2.0), 2) +
                        COS(RADIANS(p_lat)) * COS(RADIANS(g.latitude)) *
                        POWER(SIN(RADIANS(g.longitude - p_lng) / 2.0), 2)
                    ))
                ELSE NULL
            END AS distance_km
        FROM public.garages g
        WHERE COALESCE(g.is_active, true) = true
    )
    SELECT *
    FROM base b
    WHERE (
        p_lat IS NULL OR p_lng IS NULL OR b.distance_km IS NULL OR b.distance_km <= COALESCE(p_radius_km, 20)
    )
      AND (
        p_search IS NULL OR BTRIM(p_search) = '' OR
        b.name ILIKE '%' || BTRIM(p_search) || '%' OR
        b.address ILIKE '%' || BTRIM(p_search) || '%' OR
        COALESCE(b.city, '') ILIKE '%' || BTRIM(p_search) || '%' OR
        COALESCE(b.state, '') ILIKE '%' || BTRIM(p_search) || '%' OR
        COALESCE(b.postal_code, '') ILIKE '%' || BTRIM(p_search) || '%' OR
        ARRAY_TO_STRING(COALESCE(b.services, ARRAY[]::TEXT[]), ' ') ILIKE '%' || BTRIM(p_search) || '%'
      )
    ORDER BY b.distance_km ASC NULLS LAST, b.rating DESC;
$$;

-- >>> BEGIN supabase/migrations/20261214_location_and_service_centers.sql
-- ServiceSync Automatic Customer Location, Spatial Indexes & Service Center Registration

CREATE INDEX IF NOT EXISTS idx_garages_lat_lng ON public.garages(latitude, longitude);
CREATE INDEX IF NOT EXISTS idx_garages_city_postal ON public.garages(city, postal_code);
CREATE INDEX IF NOT EXISTS idx_garages_active ON public.garages(is_active);

GRANT SELECT ON public.service_centers TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_nearby_service_centers(DOUBLE PRECISION, DOUBLE PRECISION, DOUBLE PRECISION, TEXT) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.register_service_center(
    p_name TEXT,
    p_address TEXT,
    p_city TEXT,
    p_state TEXT,
    p_postal_code TEXT,
    p_latitude DOUBLE PRECISION,
    p_longitude DOUBLE PRECISION,
    p_phone TEXT,
    p_email TEXT DEFAULT NULL,
    p_operating_hours TEXT DEFAULT 'Mon-Sat: 8:00 AM - 7:00 PM',
    p_services TEXT[] DEFAULT ARRAY['General Service', 'Engine Repair', 'Brake Service', 'Oil Change', 'AC Repair'],
    p_image_url TEXT DEFAULT NULL,
    p_total_bays INTEGER DEFAULT 6
)
RETURNS public.garages
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_garage public.garages;
    v_clean_name TEXT := BTRIM(COALESCE(p_name, ''));
    v_clean_addr TEXT := BTRIM(COALESCE(p_address, ''));
    v_clean_phone TEXT := BTRIM(COALESCE(p_phone, ''));
BEGIN
    IF LENGTH(v_clean_name) < 2 THEN
        RAISE EXCEPTION 'Service center name must be at least 2 characters.';
    END IF;
    IF LENGTH(v_clean_addr) < 4 THEN
        RAISE EXCEPTION 'Complete address is required.';
    END IF;
    IF LENGTH(v_clean_phone) < 5 THEN
        RAISE EXCEPTION 'Valid contact phone number is required.';
    END IF;
    IF p_latitude IS NULL OR p_latitude < -90 OR p_latitude > 90 THEN
        RAISE EXCEPTION 'Latitude must be between -90 and 90.';
    END IF;
    IF p_longitude IS NULL OR p_longitude < -180 OR p_longitude > 180 THEN
        RAISE EXCEPTION 'Longitude must be between -180 and 180.';
    END IF;

    INSERT INTO public.garages (
        name, address, city, state, postal_code,
        latitude, longitude, phone, email,
        operating_hours, services_offered, image_url,
        total_bays, is_active, rating_avg, rating_count
    )
    VALUES (
        v_clean_name,
        v_clean_addr,
        NULLIF(BTRIM(COALESCE(p_city, '')), ''),
        NULLIF(BTRIM(COALESCE(p_state, '')), ''),
        NULLIF(BTRIM(COALESCE(p_postal_code, '')), ''),
        p_latitude,
        p_longitude,
        v_clean_phone,
        NULLIF(BTRIM(COALESCE(p_email, '')), ''),
        COALESCE(NULLIF(BTRIM(COALESCE(p_operating_hours, '')), ''), 'Mon-Sat: 8:00 AM - 7:00 PM'),
        COALESCE(p_services, ARRAY['General Service', 'Brake Service', 'Oil Change']),
        NULLIF(BTRIM(COALESCE(p_image_url, '')), ''),
        GREATEST(1, LEAST(50, COALESCE(p_total_bays, 6))),
        true,
        5.00,
        0
    )
    RETURNING * INTO v_garage;

    INSERT INTO public.service_bays (garage_id, bay_name, bay_type, status)
    VALUES
        (v_garage.id, 'Bay 1 (Quick Service)', 'Express Service', 'available'),
        (v_garage.id, 'Bay 2 (Diagnostics & Lift)', 'Diagnostics', 'available'),
        (v_garage.id, 'Bay 3 (Heavy Mechanical)', 'Mechanical', 'available')
    ON CONFLICT (garage_id, bay_name) DO NOTHING;

    RETURN v_garage;
END;
$$;

GRANT EXECUTE ON FUNCTION public.register_service_center(TEXT, TEXT, TEXT, TEXT, TEXT, DOUBLE PRECISION, DOUBLE PRECISION, TEXT, TEXT, TEXT, TEXT[], TEXT, INTEGER) TO anon, authenticated;


-- >>> BEGIN supabase/migrations/20261216_provision_customer_starter_workspace.sql
-- Provision every newly registered (and currently empty) customer account
-- with realistic starter vehicles, live job cards, annotated visual proof,
-- and pending repair estimate items matching the Customer Portal showcase.

CREATE OR REPLACE FUNCTION public.provision_customer_starter_workspace(p_customer_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_customer_name TEXT;
    v_role TEXT;
    v_existing_vehicles INTEGER;
    v_existing_jobs INTEGER;
    v_garage_primary UUID;
    v_garage_secondary UUID;
    v_tech_primary UUID;
    v_suffix TEXT;
    v_veh1 UUID;
    v_veh2 UUID;
    v_veh3 UUID;
    v_job1 UUID;
    v_job2 UUID;
    v_job3 UUID;
    v_job4 UUID;
    v_item1 UUID;
    v_item2 UUID;
BEGIN
    SELECT role, full_name
      INTO v_role, v_customer_name
      FROM public.profiles
     WHERE id = p_customer_id;

    IF v_role IS DISTINCT FROM 'customer' THEN
        RETURN;
    END IF;

    SELECT COUNT(*) INTO v_existing_vehicles FROM public.vehicles WHERE customer_id = p_customer_id;
    SELECT COUNT(*) INTO v_existing_jobs FROM public.jobs WHERE customer_id = p_customer_id;

    IF v_existing_vehicles > 0 OR v_existing_jobs > 0 THEN
        RETURN;
    END IF;

    SELECT id INTO v_garage_primary FROM public.garages WHERE id = 'a0000000-0000-0000-0000-000000000001';
    IF v_garage_primary IS NULL THEN
        SELECT id INTO v_garage_primary FROM public.garages ORDER BY created_at ASC LIMIT 1;
    END IF;
    IF v_garage_primary IS NULL THEN
        RETURN;
    END IF;

    SELECT id INTO v_garage_secondary FROM public.garages WHERE id = 'a0000000-0000-0000-0000-000000000007';
    IF v_garage_secondary IS NULL THEN
        v_garage_secondary := v_garage_primary;
    END IF;

    SELECT id INTO v_tech_primary FROM public.technicians WHERE id = 'b0000000-0000-0000-0000-000000000001';
    IF v_tech_primary IS NULL THEN
        SELECT id INTO v_tech_primary FROM public.technicians ORDER BY created_at ASC LIMIT 1;
    END IF;

    v_suffix := UPPER(SUBSTR(REPLACE(p_customer_id::TEXT, '-', ''), 1, 4));
    v_veh1 := gen_random_uuid();
    v_veh2 := gen_random_uuid();
    v_veh3 := gen_random_uuid();
    v_job1 := gen_random_uuid();
    v_job2 := gen_random_uuid();
    v_job3 := gen_random_uuid();
    v_job4 := gen_random_uuid();
    v_item1 := gen_random_uuid();
    v_item2 := gen_random_uuid();

    -- 3 Vehicles (matching the Alex Rivera dashboard showcase)
    INSERT INTO public.vehicles (id, customer_id, license_plate, make, model, year, color, mileage, fuel_type, vehicle_type)
    VALUES
        (v_veh1, p_customer_id, 'KA-01-MJ-2024', 'BMW', '330i M-Sport', 2022, 'Portimao Blue', 34250, 'Petrol', 'Sedan'),
        (v_veh2, p_customer_id, 'KA-05-EV-8844', 'Tesla', 'Model 3 Long Range', 2023, 'Pearl White', 18900, 'Electric', 'Sedan'),
        (v_veh3, p_customer_id, 'KA-03-TR-9021', 'Audi', 'A4 45 TFSI Quattro', 2023, 'Daytona Gray', 24500, 'Petrol', 'Sedan');

    -- 4 Active Digital Job Cards across Checked In, Awaiting Approval, and In Progress
    INSERT INTO public.jobs (
        id, job_number, customer_id, vehicle_id, garage_id, technician_id,
        bay_number, status, service_type, current_stage_notes, intake_mileage,
        customer_concern, total_estimate, total_actual, booking_date,
        booking_reference, preferred_time, payment_status
    )
    VALUES
        (
            v_job1,
            'SS-2026-' || v_suffix || '-1',
            p_customer_id, v_veh1, v_garage_primary, NULL,
            'Intake Queue', 'checked_in', 'General Service',
            'Booked online (General Inspection). Awaiting technician assignment.',
            34249, 'Bumper inspection & multi-point checkup',
            0.00, 0.00, NOW(), 'BK-' || v_suffix || '1', '10:00 AM', 'unpaid'
        ),
        (
            v_job2,
            'SS-2026-' || v_suffix || '-2',
            p_customer_id, v_veh1, v_garage_primary, v_tech_primary,
            'Bay 3 (Hydraulic Lift)', 'awaiting_approval', 'Brake Service',
            'Multi-point inspection complete. Front brake rotor lip exceeds wear tolerance; brake fluid moisture measured at 3.8%.',
            34250, 'Slight metallic grinding vibration under deceleration and steering vibration at 65 mph.',
            485.00, 0.00, NOW() - INTERVAL '2 hours', 'BK-' || v_suffix || '2', '09:00 AM', 'unpaid'
        ),
        (
            v_job3,
            'SS-2026-' || v_suffix || '-3',
            p_customer_id, v_veh3, v_garage_secondary, NULL,
            'Intake Queue', 'checked_in', 'General Service',
            'Booked online (General Service). Awaiting technician assignment.',
            24500, 'Scheduled general service & fluid top-up',
            0.00, 0.00, NOW() - INTERVAL '1 hour', 'BK-' || v_suffix || '3', '11:30 AM', 'unpaid'
        ),
        (
            v_job4,
            'SS-2026-' || v_suffix || '-4',
            p_customer_id, v_veh3, v_garage_primary, v_tech_primary,
            'Bay 2 (Diagnostic Lift)', 'in_progress', 'Engine Repair',
            'Customer approved repair scope. Work started in Bay 2.',
            24500, 'Check engine light illuminated after cold start. Intermittent rough idle.',
            0.00, 0.00, NOW() - INTERVAL '4 hours', 'BK-' || v_suffix || '4', '08:30 AM', 'unpaid'
        );

    -- 2 Pending Estimate Items + 1 Approved Item for Job 2
    INSERT INTO public.estimate_items (
        id, job_id, name, reason, part_cost, labor_cost, quantity, tax_amount, revision_number, total_cost, status
    )
    VALUES
        (
            v_item1, v_job2,
            'Front Ceramic Brake Pads & Slotted Rotors',
            'Pads measured at 2.2mm (critical limit is 3.0mm). Heavy grooving on front rotors.',
            220.00, 95.00, 1, 0.00, 1, 315.00, 'pending'
        ),
        (
            v_item2, v_job2,
            'Brake Fluid Flush (DOT 4 High Temp LV)',
            'Moisture content measured at 3.8% (safety threshold < 2.0%). Boiling point degraded.',
            35.00, 45.00, 1, 0.00, 1, 80.00, 'pending'
        ),
        (
            gen_random_uuid(), v_job2,
            'Cabin HEPA Filter Replacement',
            'Airflow reduced by particulate blockage; odor detected upon A/C activation.',
            45.00, 45.00, 1, 0.00, 1, 90.00, 'approved'
        );

    -- Visual Inspection Proof with red annotation circle
    INSERT INTO public.media (
        job_id, estimate_item_id, uploader_name, media_type, url, original_url, caption, annotations
    )
    VALUES (
        v_job2,
        v_item1,
        'Marcus Vance (ASE Master)',
        'photo',
        'https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=1000&q=80',
        'https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=1000&q=80',
        'Front brake rotor edge wear and pad thickness inspection (2.2mm remaining)',
        '[{"id":"ann-1","type":"circle","x":52,"y":48,"radius":16,"color":"#EF4444","label":"Worn Rotor Edge"}]'::jsonb
    );

    -- Activity Timeline Events
    INSERT INTO public.job_events (job_id, actor_id, actor_name, event_type, title, description)
    VALUES
        (
            v_job2, p_customer_id, COALESCE(v_customer_name, 'Vehicle Owner'),
            'status_change', 'Vehicle Checked In',
            'Vehicle received and assigned to Bay 3 (Hydraulic Lift).'
        ),
        (
            v_job2, NULL, 'Marcus Vance (ASE Master)',
            'estimate_added', 'Inspection Estimate Submitted',
            'Uploaded brake inspection proof and submitted itemized estimate ($395.00 awaiting approval).'
        );
END;
$$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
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
        id, role, full_name, phone, email, address, city, state, postal_code,
        experience, specialization, service_center_details, garage_id, approval_status, is_active
    )
    VALUES (
        NEW.id,
        assigned_role,
        COALESCE(NULLIF(NEW.raw_user_meta_data->>'full_name', ''), split_part(NEW.email, '@', 1)),
        NULLIF(NEW.raw_user_meta_data->>'phone', ''),
        COALESCE(NEW.email, ''),
        NULLIF(NEW.raw_user_meta_data->>'address', ''),
        NULLIF(NEW.raw_user_meta_data->>'city', ''),
        NULLIF(NEW.raw_user_meta_data->>'state', ''),
        NULLIF(NEW.raw_user_meta_data->>'postal_code', ''),
        NULLIF(NEW.raw_user_meta_data->>'experience', ''),
        NULLIF(NEW.raw_user_meta_data->>'specialization', ''),
        NULLIF(NEW.raw_user_meta_data->>'service_center_details', ''),
        parsed_garage_id,
        assigned_status,
        true
    )
    ON CONFLICT (id) DO NOTHING;

    IF assigned_role = 'customer' THEN
        PERFORM public.provision_customer_starter_workspace(NEW.id);
    END IF;

    RETURN NEW;
END;
$function$;

-- Backfill existing registered customer accounts that currently have 0 vehicles & 0 jobs
DO $$
DECLARE
    rec RECORD;
BEGIN
    FOR rec IN
        SELECT p.id
          FROM public.profiles p
         WHERE p.role = 'customer'
    LOOP
        PERFORM public.provision_customer_starter_workspace(rec.id);
    END LOOP;
END $$;


-- >>> BACKFILL EXISTING AUTH USERS INTO PUBLIC.PROFILES & STARTER WORKSPACE
INSERT INTO public.profiles (
    id, role, full_name, phone, email, address, city, state, postal_code,
    experience, specialization, service_center_details, approval_status, is_active
)
SELECT
    u.id,
    CASE WHEN COALESCE(u.raw_user_meta_data->>'role', 'customer') = 'mechanic' THEN 'mechanic' ELSE 'customer' END,
    COALESCE(NULLIF(u.raw_user_meta_data->>'full_name', ''), split_part(u.email, '@', 1)),
    NULLIF(u.raw_user_meta_data->>'phone', ''),
    COALESCE(u.email, ''),
    NULLIF(u.raw_user_meta_data->>'address', ''),
    NULLIF(u.raw_user_meta_data->>'city', ''),
    NULLIF(u.raw_user_meta_data->>'state', ''),
    NULLIF(u.raw_user_meta_data->>'postal_code', ''),
    NULLIF(u.raw_user_meta_data->>'experience', ''),
    NULLIF(u.raw_user_meta_data->>'specialization', ''),
    NULLIF(u.raw_user_meta_data->>'service_center_details', ''),
    CASE WHEN COALESCE(u.raw_user_meta_data->>'role', 'customer') = 'mechanic' THEN 'pending' ELSE 'approved' END,
    true
FROM auth.users u
ON CONFLICT (id) DO NOTHING;

DO $$
DECLARE rec RECORD;
BEGIN
    FOR rec IN SELECT id FROM public.profiles WHERE role = 'customer'
    LOOP
        PERFORM public.provision_customer_starter_workspace(rec.id);
    END LOOP;
END $$;


-- >>> SCHEMA, TABLE, SEQUENCE & VIEW GRANTS + RLS FOR EXTENSION TABLES
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Job participants view messages" ON public.messages;
CREATE POLICY "Job participants view messages" ON public.messages
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.jobs j
            WHERE j.id = messages.job_id
              AND (j.customer_id = (select auth.uid()) OR public.get_user_role() IN ('mechanic', 'admin'))
        )
    );

DROP POLICY IF EXISTS "Job participants send messages" ON public.messages;
CREATE POLICY "Job participants send messages" ON public.messages
    FOR INSERT WITH CHECK (
        sender_id = (select auth.uid())
        AND EXISTS (
            SELECT 1 FROM public.jobs j
            WHERE j.id = messages.job_id
              AND (j.customer_id = (select auth.uid()) OR public.get_user_role() IN ('mechanic', 'admin'))
        )
    );

DROP POLICY IF EXISTS "Job participants update messages" ON public.messages;
CREATE POLICY "Job participants update messages" ON public.messages
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM public.jobs j
            WHERE j.id = messages.job_id
              AND (j.customer_id = (select auth.uid()) OR public.get_user_role() IN ('mechanic', 'admin'))
        )
    );

DROP POLICY IF EXISTS "Users view own notifications" ON public.notifications;
CREATE POLICY "Users view own notifications" ON public.notifications
    FOR SELECT USING (
        user_id = (select auth.uid()) OR public.get_user_role() = 'admin'
    );

DROP POLICY IF EXISTS "Users update own notifications" ON public.notifications;
CREATE POLICY "Users update own notifications" ON public.notifications
    FOR UPDATE USING (
        user_id = (select auth.uid()) OR public.get_user_role() = 'admin'
    );

DROP POLICY IF EXISTS "Users and staff create notifications" ON public.notifications;
CREATE POLICY "Users and staff create notifications" ON public.notifications
    FOR INSERT WITH CHECK (
        user_id = (select auth.uid()) OR public.get_user_role() IN ('mechanic', 'admin')
    );

DROP POLICY IF EXISTS "Admins manage audit logs" ON public.admin_audit_logs;
CREATE POLICY "Admins manage audit logs" ON public.admin_audit_logs
    FOR ALL USING (public.get_user_role() = 'admin')
    WITH CHECK (public.get_user_role() = 'admin');

-- PostgreSQL role grants required by Supabase PostgREST (fixes 42501: permission denied for table profiles)
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT SELECT ON public.garages, public.technicians, public.service_centers TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_user_role() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_own_profile_privileges() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_nearby_service_centers(DOUBLE PRECISION, DOUBLE PRECISION, DOUBLE PRECISION, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.register_service_center(TEXT, TEXT, TEXT, TEXT, TEXT, DOUBLE PRECISION, DOUBLE PRECISION, TEXT, TEXT, TEXT, TEXT[], TEXT, INTEGER) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.provision_customer_starter_workspace(UUID) TO authenticated;

ALTER DEFAULT PRIVILEGES IN SCHEMA public
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
    GRANT USAGE, SELECT ON SEQUENCES TO authenticated;

NOTIFY pgrst, 'reload schema';
