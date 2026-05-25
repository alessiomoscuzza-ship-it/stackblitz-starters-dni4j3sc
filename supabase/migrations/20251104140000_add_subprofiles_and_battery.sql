/*
  # Add Subprofiles and Battery Storage to CER System

  1. Changes to `cer_members` table
    - Add consumption profile subtype fields:
      - `load_profile_type` (text): Type of load profile (residenziale, ufficio, etc.)
      - `load_subprofile` (jsonb): Subprofile details (residential subtype, heat pump, EV charging, etc.)
      - `annual_consumption_kwh` (numeric): Annual consumption in kWh for profile generation

  2. Changes to `cer_units` table
    - Add battery storage fields:
      - `battery_capacity_kwh` (numeric): Battery storage capacity in kWh
      - `battery_roundtrip_efficiency` (numeric): Battery roundtrip efficiency (0-1, e.g., 0.9 for 90%)
      - `battery_enabled` (boolean): Whether battery is enabled for this unit

  3. Security
    - No changes to RLS policies needed (existing policies cover new columns)

  4. Notes
    - Subprofile details stored as JSONB for flexibility
    - Battery parameters optional (null means no battery)
    - Backward compatible with existing data
*/

-- Add consumption profile fields to cer_member
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'cer_member' AND column_name = 'load_profile_type'
  ) THEN
    ALTER TABLE cer_member ADD COLUMN load_profile_type text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'cer_member' AND column_name = 'load_subprofile'
  ) THEN
    ALTER TABLE cer_member ADD COLUMN load_subprofile jsonb DEFAULT '{}'::jsonb;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'cer_member' AND column_name = 'annual_consumption_kwh'
  ) THEN
    ALTER TABLE cer_member ADD COLUMN annual_consumption_kwh numeric(12,2);
  END IF;
END $$;

-- Add battery storage fields to cer_unit
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'cer_unit' AND column_name = 'battery_capacity_kwh'
  ) THEN
    ALTER TABLE cer_unit ADD COLUMN battery_capacity_kwh numeric(10,2) DEFAULT 0;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'cer_unit' AND column_name = 'battery_roundtrip_efficiency'
  ) THEN
    ALTER TABLE cer_unit ADD COLUMN battery_roundtrip_efficiency numeric(4,3) DEFAULT 0.9;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'cer_unit' AND column_name = 'battery_enabled'
  ) THEN
    ALTER TABLE cer_unit ADD COLUMN battery_enabled boolean DEFAULT false;
  END IF;
END $$;

-- Add comments for documentation
COMMENT ON COLUMN cer_member.load_profile_type IS 'Type of load profile: residenziale, condominio, ufficio, scuola, commerciale, industriale';
COMMENT ON COLUMN cer_member.load_subprofile IS 'Subprofile details as JSON: {residentialSubtype, hasHeatPump, hasWaterHeater, evCharging, etc.}';
COMMENT ON COLUMN cer_member.annual_consumption_kwh IS 'Annual energy consumption in kWh for profile generation';

COMMENT ON COLUMN cer_unit.battery_capacity_kwh IS 'Battery storage capacity in kWh (0 = no battery)';
COMMENT ON COLUMN cer_unit.battery_roundtrip_efficiency IS 'Battery roundtrip efficiency (0-1, typical 0.85-0.95)';
COMMENT ON COLUMN cer_unit.battery_enabled IS 'Whether battery storage is enabled for this production unit';
