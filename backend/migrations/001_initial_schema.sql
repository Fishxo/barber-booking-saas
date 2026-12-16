CREATE EXTENSION IF NOT EXISTS pgcrypto;

DO $$ BEGIN
  CREATE TYPE appointment_status AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'COMPLETED', 'CANCELLED');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS shops (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug VARCHAR(40) NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name VARCHAR(100) NOT NULL,
  phone VARCHAR(30) NOT NULL,
  address VARCHAR(200) NOT NULL DEFAULT '',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- An admin without a shop is the platform owner.
CREATE TABLE IF NOT EXISTS admins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id UUID REFERENCES shops(id),
  name VARCHAR(100) NOT NULL,
  username VARCHAR(50) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS services (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id UUID NOT NULL REFERENCES shops(id),
  name VARCHAR(100) NOT NULL,
  description TEXT,
  price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
  duration_minutes INTEGER NOT NULL CHECK (duration_minutes > 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (shop_id, name),
  UNIQUE (shop_id, id)
);

CREATE TABLE IF NOT EXISTS barbers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id UUID NOT NULL REFERENCES shops(id),
  name VARCHAR(100) NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (shop_id, name),
  UNIQUE (shop_id, id)
);

CREATE TABLE IF NOT EXISTS appointments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id UUID NOT NULL REFERENCES shops(id),
  customer_name VARCHAR(100) NOT NULL,
  customer_phone VARCHAR(30) NOT NULL,
  service_id UUID NOT NULL,
  barber_id UUID NOT NULL,
  appointment_date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  status appointment_status NOT NULL DEFAULT 'PENDING',
  booking_reference VARCHAR(20) NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT valid_appointment_time CHECK (start_time < end_time),
  -- The database itself refuses a service or barber that belongs to another shop.
  FOREIGN KEY (shop_id, service_id) REFERENCES services (shop_id, id),
  FOREIGN KEY (shop_id, barber_id) REFERENCES barbers (shop_id, id)
);

CREATE TABLE IF NOT EXISTS business_hours (
  shop_id UUID NOT NULL REFERENCES shops(id),
  day_of_week SMALLINT NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
  opening_time TIME,
  closing_time TIME,
  is_closed BOOLEAN NOT NULL DEFAULT FALSE,
  PRIMARY KEY (shop_id, day_of_week),
  CONSTRAINT valid_business_hours CHECK (
    is_closed
    OR (opening_time IS NOT NULL AND closing_time IS NOT NULL AND opening_time < closing_time)
  )
);

-- A shop's choice for one specific date; it wins over the weekly hours.
CREATE TABLE IF NOT EXISTS date_overrides (
  shop_id UUID NOT NULL REFERENCES shops(id),
  day DATE NOT NULL,
  is_closed BOOLEAN NOT NULL,
  opening_time TIME,
  closing_time TIME,
  PRIMARY KEY (shop_id, day),
  CONSTRAINT valid_override_hours CHECK (
    is_closed
    OR (opening_time IS NOT NULL AND closing_time IS NOT NULL AND opening_time < closing_time)
  )
);

CREATE INDEX IF NOT EXISTS idx_appointments_shop ON appointments(shop_id, appointment_date);
CREATE INDEX IF NOT EXISTS idx_appointments_barber ON appointments(barber_id, appointment_date);
CREATE INDEX IF NOT EXISTS idx_appointments_phone ON appointments(shop_id, customer_phone);

CREATE OR REPLACE FUNCTION prevent_appointment_overlap()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status IN ('PENDING', 'APPROVED') THEN
    PERFORM pg_advisory_xact_lock(hashtextextended(NEW.barber_id::text || NEW.appointment_date::text, 0));

    IF EXISTS (
      SELECT 1
      FROM appointments existing
      WHERE existing.id IS DISTINCT FROM NEW.id
        AND existing.barber_id = NEW.barber_id
        AND existing.appointment_date = NEW.appointment_date
        AND existing.status IN ('PENDING', 'APPROVED')
        AND NEW.start_time < existing.end_time
        AND NEW.end_time > existing.start_time
    ) THEN
      RAISE EXCEPTION 'The selected appointment time overlaps another appointment'
        USING ERRCODE = '23P01';
    END IF;
  END IF;

  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

ALTER FUNCTION prevent_appointment_overlap() SET search_path = public;

DROP TRIGGER IF EXISTS trg_prevent_appointment_overlap ON appointments;
CREATE TRIGGER trg_prevent_appointment_overlap
BEFORE INSERT OR UPDATE OF barber_id, appointment_date, start_time, end_time, status
ON appointments
FOR EACH ROW
EXECUTE FUNCTION prevent_appointment_overlap();

-- Row level security with no policies keeps Supabase's web API out. The backend owns the tables.
ALTER TABLE shops ENABLE ROW LEVEL SECURITY;
ALTER TABLE admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE services ENABLE ROW LEVEL SECURITY;
ALTER TABLE barbers ENABLE ROW LEVEL SECURITY;
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE business_hours ENABLE ROW LEVEL SECURITY;
ALTER TABLE date_overrides ENABLE ROW LEVEL SECURITY;
