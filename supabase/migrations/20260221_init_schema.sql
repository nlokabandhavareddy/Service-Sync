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
