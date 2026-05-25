/*
  # Create Site Survey and Support Tables

  1. New Tables
    - `site_survey_checklist`
      - `id` (uuid, primary key)
      - `quote_id` (uuid, references quotes)
      - Roof inspection fields
      - Electrical system fields
      - Access and logistics fields
      - Photos and documentation
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
    
    - `support_requests`
      - `id` (uuid, primary key)
      - `user_id` (uuid, references profiles)
      - `subject` (text)
      - `message` (text)
      - `status` (text: 'open', 'in_progress', 'resolved')
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Security
    - Enable RLS on all tables
    - Add policies for authenticated users to manage their own data
*/

-- Create site_survey_checklist table
CREATE TABLE IF NOT EXISTS site_survey_checklist (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  quote_id uuid REFERENCES quotes(id) ON DELETE CASCADE NOT NULL UNIQUE,
  
  -- General info
  survey_date date,
  surveyor_name text,
  weather_conditions text,
  
  -- Roof inspection
  roof_type text,
  roof_condition text,
  roof_age integer,
  roof_material text,
  roof_orientation text,
  roof_tilt numeric,
  roof_accessible boolean,
  roof_structural_ok boolean,
  roof_notes text,
  
  -- Shading analysis
  shading_present boolean,
  shading_source text,
  shading_severity text,
  shading_notes text,
  
  -- Electrical system
  electrical_panel_location text,
  electrical_panel_capacity numeric,
  electrical_panel_space_available boolean,
  meter_location text,
  meter_type text,
  main_breaker_size numeric,
  grounding_system_ok boolean,
  electrical_notes text,
  
  -- Installation requirements
  scaffolding_required boolean,
  crane_access boolean,
  distance_to_electrical_panel numeric,
  cable_routing_path text,
  special_equipment_needed text,
  installation_notes text,
  
  -- Access and logistics
  site_accessible boolean,
  parking_available boolean,
  working_hours_restrictions text,
  access_notes text,
  
  -- Documentation
  photos jsonb DEFAULT '[]'::jsonb,
  documents jsonb DEFAULT '[]'::jsonb,
  
  -- Additional notes
  general_notes text,
  recommendations text,
  
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create support_requests table
CREATE TABLE IF NOT EXISTS support_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  subject text NOT NULL,
  message text NOT NULL,
  status text DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved')),
  admin_response text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE site_survey_checklist ENABLE ROW LEVEL SECURITY;
ALTER TABLE support_requests ENABLE ROW LEVEL SECURITY;

-- Site survey policies
CREATE POLICY "Users can view surveys for own quotes"
  ON site_survey_checklist FOR SELECT
  TO authenticated
  USING (
    quote_id IN (
      SELECT id FROM quotes WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create surveys for own quotes"
  ON site_survey_checklist FOR INSERT
  TO authenticated
  WITH CHECK (
    quote_id IN (
      SELECT id FROM quotes WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update surveys for own quotes"
  ON site_survey_checklist FOR UPDATE
  TO authenticated
  USING (
    quote_id IN (
      SELECT id FROM quotes WHERE user_id = auth.uid()
    )
  )
  WITH CHECK (
    quote_id IN (
      SELECT id FROM quotes WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete surveys for own quotes"
  ON site_survey_checklist FOR DELETE
  TO authenticated
  USING (
    quote_id IN (
      SELECT id FROM quotes WHERE user_id = auth.uid()
    )
  );

-- Support requests policies
CREATE POLICY "Users can view own support requests"
  ON support_requests FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can create own support requests"
  ON support_requests FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update own support requests"
  ON support_requests FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_site_survey_quote_id ON site_survey_checklist(quote_id);
CREATE INDEX IF NOT EXISTS idx_support_requests_user_id ON support_requests(user_id);
CREATE INDEX IF NOT EXISTS idx_support_requests_status ON support_requests(status);

-- Create trigger for updated_at
CREATE TRIGGER update_site_survey_updated_at
  BEFORE UPDATE ON site_survey_checklist
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_support_requests_updated_at
  BEFORE UPDATE ON support_requests
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();