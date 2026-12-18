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
