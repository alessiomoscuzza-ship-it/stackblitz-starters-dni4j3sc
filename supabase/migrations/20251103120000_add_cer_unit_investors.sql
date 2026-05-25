/*
  # Add CER Unit Investors Table

  1. New Tables
    - `cer_unit_investors`
      - Maps members who invested in each production unit
      - Tracks investment share percentage (0-1)
      - Enables pro-rata investment allocation method

  2. Changes
    - Allows multiple members to co-finance a single unit
    - Investment shares must sum to 1.0 (100%) per unit
    - Used for distributing incentives based on capital contribution

  3. Security
    - Enable RLS on cer_unit_investors
    - Authenticated users can view investors for their CER projects
    - Only project owner can modify investors
*/

-- Create cer_unit_investors table
CREATE TABLE IF NOT EXISTS cer_unit_investors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  unit_id uuid NOT NULL REFERENCES cer_units(id) ON DELETE CASCADE,
  member_id uuid NOT NULL REFERENCES cer_members(id) ON DELETE CASCADE,
  investment_share numeric NOT NULL CHECK (investment_share >= 0 AND investment_share <= 1),
  investment_amount numeric DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(unit_id, member_id)
);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_cer_unit_investors_unit ON cer_unit_investors(unit_id);
CREATE INDEX IF NOT EXISTS idx_cer_unit_investors_member ON cer_unit_investors(member_id);

-- Enable RLS
ALTER TABLE cer_unit_investors ENABLE ROW LEVEL SECURITY;

-- Policy: Authenticated users can view investors for their CER projects
CREATE POLICY "Users can view unit investors for their projects"
  ON cer_unit_investors
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM cer_units u
      JOIN cer_members m ON m.id = u.member_id
      JOIN cer_projects p ON p.id = m.project_id
      WHERE u.id = cer_unit_investors.unit_id
      AND p.user_id = auth.uid()
    )
  );

-- Policy: Users can insert investors for their units
CREATE POLICY "Users can add investors to their units"
  ON cer_unit_investors
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM cer_units u
      JOIN cer_members m ON m.id = u.member_id
      JOIN cer_projects p ON p.id = m.project_id
      WHERE u.id = cer_unit_investors.unit_id
      AND p.user_id = auth.uid()
    )
  );

-- Policy: Users can update investors for their units
CREATE POLICY "Users can update investors for their units"
  ON cer_unit_investors
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM cer_units u
      JOIN cer_members m ON m.id = u.member_id
      JOIN cer_projects p ON p.id = m.project_id
      WHERE u.id = cer_unit_investors.unit_id
      AND p.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM cer_units u
      JOIN cer_members m ON m.id = u.member_id
      JOIN cer_projects p ON p.id = m.project_id
      WHERE u.id = cer_unit_investors.unit_id
      AND p.user_id = auth.uid()
    )
  );

-- Policy: Users can delete investors from their units
CREATE POLICY "Users can delete investors from their units"
  ON cer_unit_investors
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM cer_units u
      JOIN cer_members m ON m.id = u.member_id
      JOIN cer_projects p ON p.id = m.project_id
      WHERE u.id = cer_unit_investors.unit_id
      AND p.user_id = auth.uid()
    )
  );

-- Function to validate investment shares sum to 1.0 per unit
CREATE OR REPLACE FUNCTION validate_investment_shares()
RETURNS TRIGGER AS $$
DECLARE
  total_share numeric;
BEGIN
  -- Calculate total investment share for this unit
  SELECT COALESCE(SUM(investment_share), 0)
  INTO total_share
  FROM cer_unit_investors
  WHERE unit_id = NEW.unit_id
  AND (TG_OP = 'INSERT' OR id != OLD.id);

  -- Add the new/updated share
  total_share := total_share + NEW.investment_share;

  -- Allow slight floating point tolerance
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

-- Add comment
COMMENT ON TABLE cer_unit_investors IS 'Maps members who invested in each production unit with their investment share';
