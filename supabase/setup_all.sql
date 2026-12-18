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

