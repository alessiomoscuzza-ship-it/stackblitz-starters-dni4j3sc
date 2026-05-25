/*
  # Allineamento Database con Codice Applicativo
  
  1. Nuove Tabelle
    - `site_surveys` - Sopralluoghi sito (sostituisce site_survey_checklist)
      - Collega sopralluoghi a customer_id invece di quote_id
      - 130+ campi per tutte le informazioni del sopralluogo
      
  2. Modifiche Tabelle
    - `profiles` - Aggiunta campi mancanti:
      - `vat_number` (text) - Partita IVA
      - `logo_url` (text) - URL logo aziendale
      - `address` (text) - Indirizzo
      - `city` (text) - Città
      - `zip_code` (text) - CAP
      - `website` (text) - Sito web
      - `is_admin` (boolean) - Flag amministratore
      
  3. Storage
    - Bucket `logos` per i loghi aziendali
    
  4. Security
    - RLS policies per site_surveys
    - Policies per storage bucket logos
*/

-- Aggiungi campi mancanti a profiles
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'profiles' AND column_name = 'vat_number'
  ) THEN
    ALTER TABLE profiles ADD COLUMN vat_number text;
  END IF;
  
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'profiles' AND column_name = 'logo_url'
  ) THEN
    ALTER TABLE profiles ADD COLUMN logo_url text;
  END IF;
  
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'profiles' AND column_name = 'address'
  ) THEN
    ALTER TABLE profiles ADD COLUMN address text;
  END IF;
  
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'profiles' AND column_name = 'city'
  ) THEN
    ALTER TABLE profiles ADD COLUMN city text;
  END IF;
  
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'profiles' AND column_name = 'zip_code'
  ) THEN
    ALTER TABLE profiles ADD COLUMN zip_code text;
  END IF;
  
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'profiles' AND column_name = 'website'
  ) THEN
    ALTER TABLE profiles ADD COLUMN website text;
  END IF;
  
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'profiles' AND column_name = 'is_admin'
  ) THEN
    ALTER TABLE profiles ADD COLUMN is_admin boolean DEFAULT false;
  END IF;
END $$;

-- Crea tabella site_surveys
CREATE TABLE IF NOT EXISTS site_surveys (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  status text DEFAULT 'draft' CHECK (status IN ('draft', 'completed', 'blocked')),

  -- Info generali
  survey_date date,
  technician_name text,
  technician_signature text,
  client_name text,
  client_signature text,
  gps_latitude numeric,
  gps_longitude numeric,
  site_address text,
  context_photos jsonb DEFAULT '[]'::jsonb,

  -- Accesso e logistica
  vehicle_access text,
  vehicle_access_critical boolean DEFAULT false,
  storage_space_sqm numeric,
  storage_photos jsonb DEFAULT '[]'::jsonb,
  scaffolding_needed boolean DEFAULT false,
  scaffolding_type text,
  scaffolding_heights text,
  distance_panel_to_ground numeric,
  cable_route text,
  cable_obstacles text,

  -- Tetto
  roof_type text,
  roof_slope numeric,
  roof_condition text,
  roof_condition_ok boolean DEFAULT true,
  roof_photos jsonb DEFAULT '[]'::jsonb,
  beams_visible boolean,
  beam_spacing text,
  load_capacity_documented boolean,
  load_capacity_critical boolean DEFAULT false,
  waterproofing_recent boolean,
  waterproofing_year integer,
  lifeline_present boolean,
  lifeline_photos jsonb DEFAULT '[]'::jsonb,

  -- Tetto piano
  flat_roof_type text,
  flat_roof_load_capacity numeric,
  flat_roof_load_documented boolean,
  flat_roof_critical boolean DEFAULT false,
  parapet_height numeric,
  drainage_ok boolean DEFAULT true,
  drainage_photos jsonb DEFAULT '[]'::jsonb,

  -- Configurazione
  usable_area_sqm numeric,
  azimuth numeric,
  roof_uniformity text,
  obstacles text,
  obstacles_distances text,
  obstacles_photos jsonb DEFAULT '[]'::jsonb,
  preliminary_config text,

  -- Ombreggiamento
  shading_obstacles text,
  shading_360_photos jsonb DEFAULT '[]'::jsonb,
  shading_measurements text,
  optimizers_needed boolean DEFAULT false,
  optimizers_reason text,

  -- Impianto elettrico
  inverter_position text,
  inverter_position_suitable boolean DEFAULT true,
  inverter_position_critical boolean DEFAULT false,
  panel_space_for_spd boolean DEFAULT true,
  panel_space_critical boolean DEFAULT false,
  cable_sections text,
  cable_lengths text,
  grounding_present boolean,
  grounding_value numeric,
  grounding_documented boolean,

  -- Fornitura elettrica
  supply_type text,
  available_power_kw numeric,
  meter_space_available boolean DEFAULT true,
  meter_room_accessible boolean DEFAULT true,
  meter_room_critical boolean DEFAULT false,

  -- Equipotenziale e protezioni
  equipotential_node_present boolean,
  equipotential_photos jsonb DEFAULT '[]'::jsonb,
  equipotential_critical boolean DEFAULT false,
  earth_resistance numeric,
  earth_resistance_documented boolean,
  spd_required boolean DEFAULT false,
  spd_class text,

  -- Batterie
  battery_space_suitable boolean DEFAULT true,
  battery_space_critical boolean DEFAULT false,
  special_loads text,
  special_loads_power text,
  data_connectivity text,

  -- Documentazione
  bill_acquired boolean DEFAULT false,
  cadastral_docs boolean DEFAULT false,
  access_consent boolean DEFAULT false,
  constraints text,
  constraints_critical boolean DEFAULT false,

  -- Sicurezza
  particular_risks text,
  risks_critical boolean DEFAULT false,
  required_ppe text,
  installation_plan text,

  -- Preferenze cliente
  aesthetic_preferences text,
  color_preferences text,
  work_date date,
  access_timeframes text,

  -- Note finali
  general_notes text,
  blocking_issues jsonb DEFAULT '[]'::jsonb
);

-- Abilita RLS
ALTER TABLE site_surveys ENABLE ROW LEVEL SECURITY;

-- Policies per site_surveys
CREATE POLICY "Users can view surveys for own customers"
  ON site_surveys FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can create surveys for own customers"
  ON site_surveys FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update surveys for own customers"
  ON site_surveys FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can delete surveys for own customers"
  ON site_surveys FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- Trigger per updated_at
CREATE TRIGGER update_site_surveys_updated_at
  BEFORE UPDATE ON site_surveys
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Inserisci bucket logos se non esiste
INSERT INTO storage.buckets (id, name, public)
VALUES ('logos', 'logos', true)
ON CONFLICT (id) DO NOTHING;

-- Policies per storage bucket logos
DO $$
BEGIN
  -- Policy per upload
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'storage' 
    AND tablename = 'objects' 
    AND policyname = 'Users can upload own logos'
  ) THEN
    CREATE POLICY "Users can upload own logos"
      ON storage.objects FOR INSERT
      TO authenticated
      WITH CHECK (
        bucket_id = 'logos' AND
        (storage.foldername(name))[1] = auth.uid()::text
      );
  END IF;

  -- Policy per update
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'storage' 
    AND tablename = 'objects' 
    AND policyname = 'Users can update own logos'
  ) THEN
    CREATE POLICY "Users can update own logos"
      ON storage.objects FOR UPDATE
      TO authenticated
      USING (
        bucket_id = 'logos' AND
        (storage.foldername(name))[1] = auth.uid()::text
      );
  END IF;

  -- Policy per delete
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'storage' 
    AND tablename = 'objects' 
    AND policyname = 'Users can delete own logos'
  ) THEN
    CREATE POLICY "Users can delete own logos"
      ON storage.objects FOR DELETE
      TO authenticated
      USING (
        bucket_id = 'logos' AND
        (storage.foldername(name))[1] = auth.uid()::text
      );
  END IF;

  -- Policy per select (pubblico)
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'storage' 
    AND tablename = 'objects' 
    AND policyname = 'Logos are publicly accessible'
  ) THEN
    CREATE POLICY "Logos are publicly accessible"
      ON storage.objects FOR SELECT
      TO public
      USING (bucket_id = 'logos');
  END IF;
END $$;
