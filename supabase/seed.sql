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
