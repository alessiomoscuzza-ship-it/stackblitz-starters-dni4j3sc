/*
  # Create CER (Comunità Energetiche Rinnovabili) System
  
  1. New Tables
    - `cer_project` - Main CER project configuration
      - id, owner_id, name, type (CER/GAC/AID)
      - province, comune, zona_mercato
      - same_primary_substation, constituted, date_constitution
      - service_start_year (decorrenza servizio autoconsumo)
    
    - `cer_member` - Members of CER (consumers/producers/prosumers)
      - id, project_id, name, category, type
      - enterprise_flag, is_external_client, esco_referente, esco_uni11352
    
    - `cer_unit` - Production units (UP - impianti)
      - id, project_id, member_id, tech (PV/WIND/HYDRO)
      - sections, kwp, kw_nominal, commissioning_date
      - rid_ceduto_referente, is_post_2021_12_16, eligible_tip, po_kw
    
    - `cer_meter_profile` - Hourly profiles (8760 hours)
      - project_id, entity_type (unit/member), entity_id
      - year, hour_index (1-8760), import_kwh, export_kwh
    
    - `cer_incentive_settings` - TIP/ARERA/PZ parameters
      - project_id, tp_band, tp_base, zonal_corr
      - arera_return, pz, pnrr_eligible, pnrr_cap_45, factor_F_category
    
    - `cer_allocation_rule` - Distribution rules for incentives
      - id, project_id, method (pro_rata_load/fixed_shares/priority), payload
    
    - `cer_billing_params` - Optional billing parameters
      - project_id, use_pun_trajectory, pun_series, pz_series, bill_components
    
    - `cer_counters` - Capacity counters
      - project_id, pct_new_capacity, incentivable_capacity_kw
    
    - `cer_results_hourly` - Hourly calculation results
      - project_id, hour_index, inj_kwh, draw_kwh, ec_kwh
      - eacv_kwh, eaci_kwh, tp_eur, arera_eur, pz_eur
    
    - `cer_results_member_year` - Annual results per member
      - project_id, member_id, year
      - ec_kwh_alloc, tp_eur_alloc, arera_eur_alloc, pz_eur_alloc
      - tip_reduction_po_eur, enterprise_cap_applied, notes
    
    - `cer_finance` - Financial parameters
      - project_id, capex_eur, grant_capex_eur, leasing, noleggio
      - wacc, lifetime_years, co2_factor_kg_per_kwh
  
  2. Security
    - Enable RLS on all cer_* tables
    - Add policies for authenticated users to manage their own CER projects
    - Add policies for admins to view all CER projects
  
  3. Indexes
    - Add indexes for foreign keys and frequently queried columns
*/

-- cer_project
CREATE TABLE IF NOT EXISTS cer_project (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  name text NOT NULL,
  type text NOT NULL CHECK (type IN ('CER','GAC','AID')),
  province text,
  comune text,
  zona_mercato text,
  same_primary_substation boolean DEFAULT true,
  constituted boolean DEFAULT false,
  date_constitution date,
  service_start_year int,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE cer_project ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own CER projects"
  ON cer_project FOR SELECT
  TO authenticated
  USING (auth.uid() = owner_id);

CREATE POLICY "Users can insert own CER projects"
  ON cer_project FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "Users can update own CER projects"
  ON cer_project FOR UPDATE
  TO authenticated
  USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "Users can delete own CER projects"
  ON cer_project FOR DELETE
  TO authenticated
  USING (auth.uid() = owner_id);

CREATE POLICY "Admins can view all CER projects"
  ON cer_project FOR SELECT
  TO authenticated
  USING ((auth.jwt()->>'app_metadata')::jsonb->>'user_type' = 'admin');

CREATE INDEX IF NOT EXISTS idx_cer_project_owner_id ON cer_project(owner_id);
CREATE INDEX IF NOT EXISTS idx_cer_project_created_at ON cer_project(created_at DESC);

-- cer_member
CREATE TABLE IF NOT EXISTS cer_member (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid REFERENCES cer_project(id) ON DELETE CASCADE NOT NULL,
  name text NOT NULL,
  category text NOT NULL,
  type text NOT NULL CHECK (type IN ('consumer','producer','prosumer')),
  enterprise_flag boolean DEFAULT false,
  is_external_client boolean DEFAULT false,
  esco_referente boolean DEFAULT false,
  esco_uni11352 boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE cer_member ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view members of own CER projects"
  ON cer_member FOR SELECT
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM cer_project
    WHERE cer_project.id = cer_member.project_id
    AND cer_project.owner_id = auth.uid()
  ));

CREATE POLICY "Users can insert members to own CER projects"
  ON cer_member FOR INSERT
  TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM cer_project
    WHERE cer_project.id = cer_member.project_id
    AND cer_project.owner_id = auth.uid()
  ));

CREATE POLICY "Users can update members of own CER projects"
  ON cer_member FOR UPDATE
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM cer_project
    WHERE cer_project.id = cer_member.project_id
    AND cer_project.owner_id = auth.uid()
  ));

CREATE POLICY "Users can delete members from own CER projects"
  ON cer_member FOR DELETE
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM cer_project
    WHERE cer_project.id = cer_member.project_id
    AND cer_project.owner_id = auth.uid()
  ));

CREATE INDEX IF NOT EXISTS idx_cer_member_project_id ON cer_member(project_id);

-- cer_unit (UP - Production Units)
CREATE TABLE IF NOT EXISTS cer_unit (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid REFERENCES cer_project(id) ON DELETE CASCADE NOT NULL,
  member_id uuid REFERENCES cer_member(id) ON DELETE CASCADE NOT NULL,
  tech text NOT NULL CHECK (tech IN ('PV','WIND','HYDRO')) DEFAULT 'PV',
  sections int DEFAULT 1,
  section_index int DEFAULT 1,
  kwp numeric,
  kw_nominal numeric,
  commissioning_date date,
  rid_ceduto_referente boolean DEFAULT false,
  is_post_2021_12_16 boolean,
  eligible_tip boolean,
  po_kw numeric DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE cer_unit ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view units of own CER projects"
  ON cer_unit FOR SELECT
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM cer_project
    WHERE cer_project.id = cer_unit.project_id
    AND cer_project.owner_id = auth.uid()
  ));

CREATE POLICY "Users can insert units to own CER projects"
  ON cer_unit FOR INSERT
  TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM cer_project
    WHERE cer_project.id = cer_unit.project_id
    AND cer_project.owner_id = auth.uid()
  ));

CREATE POLICY "Users can update units of own CER projects"
  ON cer_unit FOR UPDATE
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM cer_project
    WHERE cer_project.id = cer_unit.project_id
    AND cer_project.owner_id = auth.uid()
  ));

CREATE POLICY "Users can delete units from own CER projects"
  ON cer_unit FOR DELETE
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM cer_project
    WHERE cer_project.id = cer_unit.project_id
    AND cer_project.owner_id = auth.uid()
  ));

CREATE INDEX IF NOT EXISTS idx_cer_unit_project_id ON cer_unit(project_id);
CREATE INDEX IF NOT EXISTS idx_cer_unit_member_id ON cer_unit(member_id);

-- cer_meter_profile (8760 hourly profiles)
CREATE TABLE IF NOT EXISTS cer_meter_profile (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid REFERENCES cer_project(id) ON DELETE CASCADE NOT NULL,
  entity_type text NOT NULL CHECK (entity_type IN ('unit','member')),
  entity_id uuid NOT NULL,
  year int NOT NULL,
  hour_index int NOT NULL CHECK (hour_index BETWEEN 1 AND 8760),
  import_kwh numeric DEFAULT 0,
  export_kwh numeric DEFAULT 0
);

ALTER TABLE cer_meter_profile ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view profiles of own CER projects"
  ON cer_meter_profile FOR SELECT
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM cer_project
    WHERE cer_project.id = cer_meter_profile.project_id
    AND cer_project.owner_id = auth.uid()
  ));

CREATE POLICY "Users can insert profiles to own CER projects"
  ON cer_meter_profile FOR INSERT
  TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM cer_project
    WHERE cer_project.id = cer_meter_profile.project_id
    AND cer_project.owner_id = auth.uid()
  ));

CREATE POLICY "Users can update profiles of own CER projects"
  ON cer_meter_profile FOR UPDATE
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM cer_project
    WHERE cer_project.id = cer_meter_profile.project_id
    AND cer_project.owner_id = auth.uid()
  ));

CREATE POLICY "Users can delete profiles from own CER projects"
  ON cer_meter_profile FOR DELETE
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM cer_project
    WHERE cer_project.id = cer_meter_profile.project_id
    AND cer_project.owner_id = auth.uid()
  ));

CREATE INDEX IF NOT EXISTS idx_cer_meter_profile_project_id ON cer_meter_profile(project_id);
CREATE INDEX IF NOT EXISTS idx_cer_meter_profile_entity ON cer_meter_profile(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_cer_meter_profile_hour ON cer_meter_profile(project_id, hour_index);

-- cer_incentive_settings
CREATE TABLE IF NOT EXISTS cer_incentive_settings (
  project_id uuid PRIMARY KEY REFERENCES cer_project(id) ON DELETE CASCADE,
  tp_band text CHECK (tp_band IN ('<200','200-600','>600')),
  tp_base_eur_per_kwh numeric,
  zonal_corr_eur_per_kwh numeric,
  arera_return_eur_per_kwh numeric DEFAULT 0.01,
  pz_eur_per_kwh numeric DEFAULT 0.10,
  pnrr_eligible boolean DEFAULT false,
  pnrr_cap_45 boolean DEFAULT false,
  factor_F_category jsonb DEFAULT '{}'::jsonb
);

ALTER TABLE cer_incentive_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view incentive settings of own CER projects"
  ON cer_incentive_settings FOR SELECT
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM cer_project
    WHERE cer_project.id = cer_incentive_settings.project_id
    AND cer_project.owner_id = auth.uid()
  ));

CREATE POLICY "Users can insert incentive settings to own CER projects"
  ON cer_incentive_settings FOR INSERT
  TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM cer_project
    WHERE cer_project.id = cer_incentive_settings.project_id
    AND cer_project.owner_id = auth.uid()
  ));

CREATE POLICY "Users can update incentive settings of own CER projects"
  ON cer_incentive_settings FOR UPDATE
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM cer_project
    WHERE cer_project.id = cer_incentive_settings.project_id
    AND cer_project.owner_id = auth.uid()
  ));

CREATE POLICY "Users can delete incentive settings from own CER projects"
  ON cer_incentive_settings FOR DELETE
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM cer_project
    WHERE cer_project.id = cer_incentive_settings.project_id
    AND cer_project.owner_id = auth.uid()
  ));

-- cer_allocation_rule
CREATE TABLE IF NOT EXISTS cer_allocation_rule (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid REFERENCES cer_project(id) ON DELETE CASCADE NOT NULL,
  method text NOT NULL CHECK (method IN ('pro_rata_load','fixed_shares','priority')),
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE cer_allocation_rule ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view allocation rules of own CER projects"
  ON cer_allocation_rule FOR SELECT
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM cer_project
    WHERE cer_project.id = cer_allocation_rule.project_id
    AND cer_project.owner_id = auth.uid()
  ));

CREATE POLICY "Users can insert allocation rules to own CER projects"
  ON cer_allocation_rule FOR INSERT
  TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM cer_project
    WHERE cer_project.id = cer_allocation_rule.project_id
    AND cer_project.owner_id = auth.uid()
  ));

CREATE POLICY "Users can update allocation rules of own CER projects"
  ON cer_allocation_rule FOR UPDATE
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM cer_project
    WHERE cer_project.id = cer_allocation_rule.project_id
    AND cer_project.owner_id = auth.uid()
  ));

CREATE POLICY "Users can delete allocation rules from own CER projects"
  ON cer_allocation_rule FOR DELETE
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM cer_project
    WHERE cer_project.id = cer_allocation_rule.project_id
    AND cer_project.owner_id = auth.uid()
  ));

CREATE INDEX IF NOT EXISTS idx_cer_allocation_rule_project_id ON cer_allocation_rule(project_id);

-- cer_billing_params (optional)
CREATE TABLE IF NOT EXISTS cer_billing_params (
  project_id uuid PRIMARY KEY REFERENCES cer_project(id) ON DELETE CASCADE,
  use_pun_trajectory boolean DEFAULT false,
  pun_series jsonb,
  pz_series jsonb,
  bill_components jsonb
);

ALTER TABLE cer_billing_params ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view billing params of own CER projects"
  ON cer_billing_params FOR SELECT
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM cer_project
    WHERE cer_project.id = cer_billing_params.project_id
    AND cer_project.owner_id = auth.uid()
  ));

CREATE POLICY "Users can insert billing params to own CER projects"
  ON cer_billing_params FOR INSERT
  TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM cer_project
    WHERE cer_project.id = cer_billing_params.project_id
    AND cer_project.owner_id = auth.uid()
  ));

CREATE POLICY "Users can update billing params of own CER projects"
  ON cer_billing_params FOR UPDATE
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM cer_project
    WHERE cer_project.id = cer_billing_params.project_id
    AND cer_project.owner_id = auth.uid()
  ));

CREATE POLICY "Users can delete billing params from own CER projects"
  ON cer_billing_params FOR DELETE
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM cer_project
    WHERE cer_project.id = cer_billing_params.project_id
    AND cer_project.owner_id = auth.uid()
  ));

-- cer_counters
CREATE TABLE IF NOT EXISTS cer_counters (
  project_id uuid PRIMARY KEY REFERENCES cer_project(id) ON DELETE CASCADE,
  pct_new_capacity numeric,
  incentivable_capacity_kw numeric
);

ALTER TABLE cer_counters ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view counters of own CER projects"
  ON cer_counters FOR SELECT
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM cer_project
    WHERE cer_project.id = cer_counters.project_id
    AND cer_project.owner_id = auth.uid()
  ));

CREATE POLICY "Users can insert counters to own CER projects"
  ON cer_counters FOR INSERT
  TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM cer_project
    WHERE cer_project.id = cer_counters.project_id
    AND cer_project.owner_id = auth.uid()
  ));

CREATE POLICY "Users can update counters of own CER projects"
  ON cer_counters FOR UPDATE
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM cer_project
    WHERE cer_project.id = cer_counters.project_id
    AND cer_project.owner_id = auth.uid()
  ));

CREATE POLICY "Users can delete counters from own CER projects"
  ON cer_counters FOR DELETE
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM cer_project
    WHERE cer_project.id = cer_counters.project_id
    AND cer_project.owner_id = auth.uid()
  ));

-- cer_results_hourly
CREATE TABLE IF NOT EXISTS cer_results_hourly (
  project_id uuid REFERENCES cer_project(id) ON DELETE CASCADE NOT NULL,
  hour_index int NOT NULL CHECK (hour_index BETWEEN 1 AND 8760),
  inj_kwh numeric DEFAULT 0,
  draw_kwh numeric DEFAULT 0,
  ec_kwh numeric DEFAULT 0,
  eacv_kwh numeric DEFAULT 0,
  eaci_kwh numeric DEFAULT 0,
  tp_eur numeric DEFAULT 0,
  arera_eur numeric DEFAULT 0,
  pz_eur numeric DEFAULT 0,
  PRIMARY KEY (project_id, hour_index)
);

ALTER TABLE cer_results_hourly ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view hourly results of own CER projects"
  ON cer_results_hourly FOR SELECT
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM cer_project
    WHERE cer_project.id = cer_results_hourly.project_id
    AND cer_project.owner_id = auth.uid()
  ));

CREATE POLICY "Users can insert hourly results to own CER projects"
  ON cer_results_hourly FOR INSERT
  TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM cer_project
    WHERE cer_project.id = cer_results_hourly.project_id
    AND cer_project.owner_id = auth.uid()
  ));

CREATE POLICY "Users can update hourly results of own CER projects"
  ON cer_results_hourly FOR UPDATE
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM cer_project
    WHERE cer_project.id = cer_results_hourly.project_id
    AND cer_project.owner_id = auth.uid()
  ));

CREATE POLICY "Users can delete hourly results from own CER projects"
  ON cer_results_hourly FOR DELETE
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM cer_project
    WHERE cer_project.id = cer_results_hourly.project_id
    AND cer_project.owner_id = auth.uid()
  ));

CREATE INDEX IF NOT EXISTS idx_cer_results_hourly_project_id ON cer_results_hourly(project_id);

-- cer_results_member_year
CREATE TABLE IF NOT EXISTS cer_results_member_year (
  project_id uuid REFERENCES cer_project(id) ON DELETE CASCADE NOT NULL,
  member_id uuid REFERENCES cer_member(id) ON DELETE CASCADE NOT NULL,
  year int NOT NULL,
  ec_kwh_alloc numeric DEFAULT 0,
  tp_eur_alloc numeric DEFAULT 0,
  arera_eur_alloc numeric DEFAULT 0,
  pz_eur_alloc numeric DEFAULT 0,
  tip_reduction_po_eur numeric DEFAULT 0,
  enterprise_cap_applied boolean DEFAULT false,
  notes text,
  PRIMARY KEY (project_id, member_id, year)
);

ALTER TABLE cer_results_member_year ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view member results of own CER projects"
  ON cer_results_member_year FOR SELECT
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM cer_project
    WHERE cer_project.id = cer_results_member_year.project_id
    AND cer_project.owner_id = auth.uid()
  ));

CREATE POLICY "Users can insert member results to own CER projects"
  ON cer_results_member_year FOR INSERT
  TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM cer_project
    WHERE cer_project.id = cer_results_member_year.project_id
    AND cer_project.owner_id = auth.uid()
  ));

CREATE POLICY "Users can update member results of own CER projects"
  ON cer_results_member_year FOR UPDATE
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM cer_project
    WHERE cer_project.id = cer_results_member_year.project_id
    AND cer_project.owner_id = auth.uid()
  ));

CREATE POLICY "Users can delete member results from own CER projects"
  ON cer_results_member_year FOR DELETE
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM cer_project
    WHERE cer_project.id = cer_results_member_year.project_id
    AND cer_project.owner_id = auth.uid()
  ));

CREATE INDEX IF NOT EXISTS idx_cer_results_member_year_project_id ON cer_results_member_year(project_id);
CREATE INDEX IF NOT EXISTS idx_cer_results_member_year_member_id ON cer_results_member_year(member_id);

-- cer_finance
CREATE TABLE IF NOT EXISTS cer_finance (
  project_id uuid PRIMARY KEY REFERENCES cer_project(id) ON DELETE CASCADE,
  capex_eur numeric DEFAULT 0,
  grant_capex_eur numeric DEFAULT 0,
  leasing jsonb DEFAULT '{}'::jsonb,
  noleggio jsonb DEFAULT '{}'::jsonb,
  wacc numeric DEFAULT 0.05,
  lifetime_years int DEFAULT 20,
  co2_factor_kg_per_kwh numeric DEFAULT 0.4
);

ALTER TABLE cer_finance ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view finance of own CER projects"
  ON cer_finance FOR SELECT
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM cer_project
    WHERE cer_project.id = cer_finance.project_id
    AND cer_project.owner_id = auth.uid()
  ));

CREATE POLICY "Users can insert finance to own CER projects"
  ON cer_finance FOR INSERT
  TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM cer_project
    WHERE cer_project.id = cer_finance.project_id
    AND cer_project.owner_id = auth.uid()
  ));

CREATE POLICY "Users can update finance of own CER projects"
  ON cer_finance FOR UPDATE
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM cer_project
    WHERE cer_project.id = cer_finance.project_id
    AND cer_project.owner_id = auth.uid()
  ));

CREATE POLICY "Users can delete finance from own CER projects"
  ON cer_finance FOR DELETE
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM cer_project
    WHERE cer_project.id = cer_finance.project_id
    AND cer_project.owner_id = auth.uid()
  ));