/*
  # Add PV Production Parameters to CER Units

  1. Changes
    - Add `tilt` (inclinazione pannelli, default 30°)
    - Add `azimuth` (orientamento, default 180° = SUD)
    - Add `latitude` (coordinate geografiche)
    - Add `longitude` (coordinate geografiche)
    - Add `system_losses` (perdite di sistema, default 14%)
    - Add `shading_losses` (perdite ombreggiamento, default 0%)
    - Add `province` (codice provincia per calcolo PVGIS)

  2. Purpose
    - Enable automatic PV production calculation (8760h) for CER units
    - Integrate with existing PVGIS service
    - Support location-based solar production estimation
*/

-- Add PV parameters to cer_unit table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'cer_unit' AND column_name = 'tilt'
  ) THEN
    ALTER TABLE cer_unit ADD COLUMN tilt numeric DEFAULT 30;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'cer_unit' AND column_name = 'azimuth'
  ) THEN
    ALTER TABLE cer_unit ADD COLUMN azimuth numeric DEFAULT 180;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'cer_unit' AND column_name = 'latitude'
  ) THEN
    ALTER TABLE cer_unit ADD COLUMN latitude numeric;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'cer_unit' AND column_name = 'longitude'
  ) THEN
    ALTER TABLE cer_unit ADD COLUMN longitude numeric;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'cer_unit' AND column_name = 'system_losses'
  ) THEN
    ALTER TABLE cer_unit ADD COLUMN system_losses numeric DEFAULT 14;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'cer_unit' AND column_name = 'shading_losses'
  ) THEN
    ALTER TABLE cer_unit ADD COLUMN shading_losses numeric DEFAULT 0;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'cer_unit' AND column_name = 'province'
  ) THEN
    ALTER TABLE cer_unit ADD COLUMN province text;
  END IF;
END $$;

-- Add comments for documentation
COMMENT ON COLUMN cer_unit.tilt IS 'Inclinazione pannelli in gradi (default 30°)';
COMMENT ON COLUMN cer_unit.azimuth IS 'Orientamento pannelli in gradi (0=Nord, 90=Est, 180=Sud, 270=Ovest, default 180°)';
COMMENT ON COLUMN cer_unit.latitude IS 'Latitudine geografica per calcolo PVGIS';
COMMENT ON COLUMN cer_unit.longitude IS 'Longitudine geografica per calcolo PVGIS';
COMMENT ON COLUMN cer_unit.system_losses IS 'Perdite di sistema in percentuale (default 14%)';
COMMENT ON COLUMN cer_unit.shading_losses IS 'Perdite da ombreggiamento in percentuale (default 0%)';
COMMENT ON COLUMN cer_unit.province IS 'Codice provincia (es. RM, MI) per profilo solare';
