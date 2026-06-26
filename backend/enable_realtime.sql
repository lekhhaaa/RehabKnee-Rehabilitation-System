-- 1. Enable Realtime for the sensor_telemetry table
-- Run this in your Supabase SQL Editor if data is in the table but NOT showing live.

ALTER TABLE public.sensor_telemetry REPLICA IDENTITY FULL;

-- Add table to the realtime publication
BEGIN;
  DROP PUBLICATION IF EXISTS supabase_realtime;
  CREATE PUBLICATION supabase_realtime FOR ALL TABLES;
COMMIT;

-- 2. Verify that Row Level Security (RLS) is not blocking inserts
ALTER TABLE public.sensor_telemetry DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.active_hardware DISABLE ROW LEVEL SECURITY;

-- 3. Ensure the hardware pairing is set for pairing setup
INSERT INTO public.active_hardware (device_id, patient_id) 
VALUES ('esp32_brace_1', '00000000-0000-0000-0000-000000000000')
ON CONFLICT (device_id) DO UPDATE SET patient_id = EXCLUDED.patient_id;
