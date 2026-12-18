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
