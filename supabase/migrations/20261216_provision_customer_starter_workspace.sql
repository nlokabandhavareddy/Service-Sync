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
