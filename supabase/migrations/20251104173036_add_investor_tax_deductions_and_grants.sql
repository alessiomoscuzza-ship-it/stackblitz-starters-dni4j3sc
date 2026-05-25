/*
  # Add Tax Deductions and Capital Grants for CER

  1. Changes to Tables
    - Add `tax_deduction_rate` to `cer_unit_investors`
      - Percentage of investment eligible for tax deduction (0-1)
      - Default 0.5 (50% - typical Italian tax deduction)
      - Allows per-investor customization
    
    - Add `tax_deduction_years` to `cer_unit_investors`
      - Number of years over which deduction is spread
      - Default 10 years (typical for 50% deduction)
    
    - Add `capital_grant_amount` to `cer_unit`
      - Fondo perduto (capital grant) received
      - Reduces net investment cost
      - Default 0 (no grant)
    
    - Add `capital_grant_percentage` to `cer_unit`
      - Percentage of total cost covered by grant (0-1)
      - Informational field for reporting
      - Default 0

  2. Financial Impact
    - Tax deductions reduce annual tax liability for investors
    - Capital grants reduce upfront investment cost
    - Both improve project economics (NPV, IRR, Payback)

  3. Notes
    - Tax deduction rate can vary by investor (e.g., enterprises vs individuals)
    - Capital grants are project-specific (PNRR, regional funds, etc.)
    - These fields integrate with finance calculations in Step 7
*/

-- Add tax deduction fields to cer_unit_investors
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'cer_unit_investors' AND column_name = 'tax_deduction_rate'
  ) THEN
    ALTER TABLE cer_unit_investors 
    ADD COLUMN tax_deduction_rate numeric DEFAULT 0.5 CHECK (tax_deduction_rate >= 0 AND tax_deduction_rate <= 1);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'cer_unit_investors' AND column_name = 'tax_deduction_years'
  ) THEN
    ALTER TABLE cer_unit_investors 
    ADD COLUMN tax_deduction_years integer DEFAULT 10 CHECK (tax_deduction_years > 0 AND tax_deduction_years <= 25);
  END IF;
END $$;

-- Add capital grant fields to cer_unit
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'cer_unit' AND column_name = 'capital_grant_amount'
  ) THEN
    ALTER TABLE cer_unit 
    ADD COLUMN capital_grant_amount numeric DEFAULT 0 CHECK (capital_grant_amount >= 0);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'cer_unit' AND column_name = 'capital_grant_percentage'
  ) THEN
    ALTER TABLE cer_unit 
    ADD COLUMN capital_grant_percentage numeric DEFAULT 0 CHECK (capital_grant_percentage >= 0 AND capital_grant_percentage <= 1);
  END IF;
END $$;

-- Add comments for documentation
COMMENT ON COLUMN cer_unit_investors.tax_deduction_rate IS 'Percentage of investment eligible for tax deduction (0-1), e.g., 0.5 for 50% deduction';
COMMENT ON COLUMN cer_unit_investors.tax_deduction_years IS 'Number of years over which tax deduction is spread, typically 10 years';
COMMENT ON COLUMN cer_unit.capital_grant_amount IS 'Capital grant (fondo perduto) received in euros, reduces net investment cost';
COMMENT ON COLUMN cer_unit.capital_grant_percentage IS 'Percentage of total unit cost covered by capital grant (0-1), informational';
