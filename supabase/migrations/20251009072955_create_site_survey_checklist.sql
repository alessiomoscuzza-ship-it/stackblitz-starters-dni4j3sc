/*
  # Checklist Sopralluogo FV (Site Survey)

  1. New Table
    - `site_surveys`
      - `id` (uuid, primary key)
      - `customer_id` (uuid, foreign key to customers)
      - `user_id` (uuid, foreign key to auth.users)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)
      - `status` (text) - 'draft', 'completed', 'blocked'
      - Survey data stored as JSONB for flexibility
      
  2. JSONB Structure
    Contains all checklist sections with fields marked as:
    - [R] = Required
    - [B] = Blocks completion if KO
    - Photo URLs stored in arrays
    - Signatures (base64 or URLs)
    - GPS coordinates
    - Measurements with units
    
  3. Security
    - Enable RLS on `site_surveys` table
    - Users can only access their own surveys
    - Policies for authenticated users to CRUD own data
*/

CREATE TABLE IF NOT EXISTS site_surveys (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'completed', 'blocked')),
  
  -- Metadata pratica (Section 1)
  survey_date timestamptz,
  technician_name text,
  technician_signature text,
  client_name text,
  client_signature text,
  gps_latitude numeric,
  gps_longitude numeric,
  site_address text,
  context_photos text[] DEFAULT '{}',
  
  -- Accessi & logistica (Section 2)
  vehicle_access text,
  vehicle_access_critical boolean DEFAULT false,
  storage_space_sqm numeric,
  storage_photos text[] DEFAULT '{}',
  scaffolding_needed boolean DEFAULT false,
  scaffolding_type text,
  scaffolding_heights text,
  distance_panel_to_ground numeric,
  cable_route text,
  cable_obstacles text,
  
  -- Copertura/struttura (Section 3)
  roof_type text,
  roof_slope numeric,
  roof_condition text,
  roof_condition_ok boolean DEFAULT true,
  roof_photos text[] DEFAULT '{}',
  beams_visible boolean,
  beam_spacing text,
  load_capacity_documented boolean,
  load_capacity_critical boolean DEFAULT false,
  waterproofing_recent boolean,
  waterproofing_year integer,
  lifeline_present boolean,
  lifeline_photos text[] DEFAULT '{}',
  
  -- Tetto piano / suolo (Section 4)
  flat_roof_type text,
  flat_roof_load_capacity numeric,
  flat_roof_load_documented boolean,
  flat_roof_critical boolean DEFAULT false,
  parapet_height numeric,
  drainage_ok boolean DEFAULT true,
  drainage_photos text[] DEFAULT '{}',
  
  -- Layout & moduli (Section 5)
  usable_area_sqm numeric,
  azimuth numeric,
  roof_uniformity text,
  obstacles text,
  obstacles_distances text,
  obstacles_photos text[] DEFAULT '{}',
  preliminary_config text,
  
  -- Ombreggiamenti (Section 6)
  shading_obstacles text,
  shading_360_photos text[] DEFAULT '{}',
  shading_measurements text,
  optimizers_needed boolean DEFAULT false,
  optimizers_reason text,
  
  -- Inverter & quadri (Section 7)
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
  
  -- Contatore & allaccio (Section 8)
  supply_type text,
  available_power_kw numeric,
  meter_space_available boolean DEFAULT true,
  meter_room_accessible boolean DEFAULT true,
  meter_room_critical boolean DEFAULT false,
  
  -- Impianto di terra & SPD (Section 9)
  equipotential_node_present boolean,
  equipotential_photos text[] DEFAULT '{}',
  equipotential_critical boolean DEFAULT false,
  earth_resistance numeric,
  earth_resistance_documented boolean,
  spd_required boolean DEFAULT true,
  spd_class text,
  
  -- Storage & altri carichi (Section 10)
  battery_space_suitable boolean DEFAULT true,
  battery_space_critical boolean DEFAULT false,
  special_loads text,
  special_loads_power text,
  data_connectivity text,
  
  -- Documenti raccolti (Section 11)
  bill_acquired boolean DEFAULT false,
  cadastral_docs boolean DEFAULT false,
  access_consent boolean DEFAULT false,
  constraints text,
  constraints_critical boolean DEFAULT false,
  
  -- Sicurezza cantiere (Section 12)
  particular_risks text,
  risks_critical boolean DEFAULT false,
  required_ppe text,
  installation_plan text,
  
  -- Note commerciali (Section 13)
  aesthetic_preferences text,
  color_preferences text,
  work_date text,
  access_timeframes text,
  
  -- Additional notes
  general_notes text,
  blocking_issues text[]
);

ALTER TABLE site_surveys ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own site surveys"
  ON site_surveys FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create own site surveys"
  ON site_surveys FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own site surveys"
  ON site_surveys FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own site surveys"
  ON site_surveys FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_site_surveys_customer ON site_surveys(customer_id);
CREATE INDEX IF NOT EXISTS idx_site_surveys_user ON site_surveys(user_id);
CREATE INDEX IF NOT EXISTS idx_site_surveys_status ON site_surveys(status);