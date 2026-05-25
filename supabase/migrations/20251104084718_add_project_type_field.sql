/*
  # Add project_type field to quotes table

  1. Changes
    - Add `project_type` column to `quotes` table
      - Type: text with check constraint ('ritiro' or 'cessione')
      - Default: 'ritiro' (for backward compatibility)
      - Not null
    - Add fields for cessione diretta pricing:
      - `sale_price_per_kwh`: numeric (default 0.10)
      - `incentive_per_kwh`: numeric (default 0)
  
  2. Backward Compatibility
    - Existing projects will automatically have project_type = 'ritiro'
    - All existing projects continue to work as before
    - No data loss or breaking changes

  3. Security
    - No RLS changes needed (inherits from quotes table policies)
*/

-- Add project_type column with default value for backward compatibility
ALTER TABLE quotes 
ADD COLUMN IF NOT EXISTS project_type text NOT NULL DEFAULT 'ritiro'
CHECK (project_type IN ('ritiro', 'cessione'));

-- Add cessione diretta pricing fields
ALTER TABLE quotes
ADD COLUMN IF NOT EXISTS sale_price_per_kwh numeric DEFAULT 0.10;

ALTER TABLE quotes
ADD COLUMN IF NOT EXISTS incentive_per_kwh numeric DEFAULT 0;

-- Add comment for documentation
COMMENT ON COLUMN quotes.project_type IS 'Project type: ritiro (Ritiro Dedicato) or cessione (Cessione Diretta)';
COMMENT ON COLUMN quotes.sale_price_per_kwh IS 'Sale price per kWh for Cessione Diretta projects (€/kWh)';
COMMENT ON COLUMN quotes.incentive_per_kwh IS 'Incentive per kWh for Cessione Diretta projects (€/kWh)';
