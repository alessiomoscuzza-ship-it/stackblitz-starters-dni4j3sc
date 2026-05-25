/*
  # Fix CER Unit Investors Foreign Keys

  1. Changes
    - Drop existing cer_unit_investors table if exists
    - Recreate with correct foreign key references to singular table names
    - cer_units -> cer_unit
    - cer_members -> cer_member
    - cer_projects -> cer_project

  2. Security
    - Recreate RLS policies with correct table names
*/

-- Drop existing table and policies
DROP TABLE IF EXISTS cer_unit_investors CASCADE;

-- Create cer_unit_investors table with correct references
CREATE TABLE cer_unit_investors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  unit_id uuid NOT NULL REFERENCES cer_unit(id) ON DELETE CASCADE,
  member_id uuid NOT NULL REFERENCES cer_member(id) ON DELETE CASCADE,
  investment_share numeric NOT NULL CHECK (investment_share >= 0 AND investment_share <= 1),
  investment_amount numeric DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(unit_id, member_id)
);

-- Create indexes
CREATE INDEX idx_cer_unit_investors_unit ON cer_unit_investors(unit_id);
CREATE INDEX idx_cer_unit_investors_member ON cer_unit_investors(member_id);

-- Enable RLS
ALTER TABLE cer_unit_investors ENABLE ROW LEVEL SECURITY;

-- Policy: Authenticated users can view investors for their CER projects
CREATE POLICY "Users can view unit investors for their projects"
  ON cer_unit_investors
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM cer_unit u
      JOIN cer_member m ON m.id = u.member_id
      JOIN cer_project p ON p.id = m.project_id
      WHERE u.id = cer_unit_investors.unit_id
      AND p.owner_id = auth.uid()
    )
  );

-- Policy: Users can insert investors for their units
CREATE POLICY "Users can add investors to their units"
  ON cer_unit_investors
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM cer_unit u
      JOIN cer_member m ON m.id = u.member_id
      JOIN cer_project p ON p.id = m.project_id
      WHERE u.id = cer_unit_investors.unit_id
      AND p.owner_id = auth.uid()
    )
  );

-- Policy: Users can update investors for their units
CREATE POLICY "Users can update investors for their units"
  ON cer_unit_investors
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM cer_unit u
      JOIN cer_member m ON m.id = u.member_id
      JOIN cer_project p ON p.id = m.project_id
      WHERE u.id = cer_unit_investors.unit_id
      AND p.owner_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM cer_unit u
      JOIN cer_member m ON m.id = u.member_id
      JOIN cer_project p ON p.id = m.project_id
      WHERE u.id = cer_unit_investors.unit_id
      AND p.owner_id = auth.uid()
    )
  );

-- Policy: Users can delete investors from their units
CREATE POLICY "Users can delete investors from their units"
  ON cer_unit_investors
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM cer_unit u
      JOIN cer_member m ON m.id = u.member_id
      JOIN cer_project p ON p.id = m.project_id
      WHERE u.id = cer_unit_investors.unit_id
      AND p.owner_id = auth.uid()
    )
  );

-- Function to validate investment shares sum to 1.0 per unit
CREATE OR REPLACE FUNCTION validate_investment_shares()
RETURNS TRIGGER AS $$
DECLARE
  total_share numeric;
BEGIN
  SELECT COALESCE(SUM(investment_share), 0)
  INTO total_share
  FROM cer_unit_investors
  WHERE unit_id = NEW.unit_id
  AND (TG_OP = 'INSERT' OR id != OLD.id);

  total_share := total_share + NEW.investment_share;

  IF total_share > 1.001 THEN
    RAISE EXCEPTION 'Total investment shares for unit % exceed 100%% (current: %)',
      NEW.unit_id, (total_share * 100);
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to validate shares
DROP TRIGGER IF EXISTS check_investment_shares ON cer_unit_investors;
CREATE TRIGGER check_investment_shares
  BEFORE INSERT OR UPDATE ON cer_unit_investors
  FOR EACH ROW
  EXECUTE FUNCTION validate_investment_shares();

COMMENT ON TABLE cer_unit_investors IS 'Maps members who invested in each production unit with their investment share';
