/*
  # Add executive_summary field to quotes

  1. Changes
    - Add `executive_summary` text field to quotes table
    - This field stores the editable executive summary text for the quote cover page
    - Nullable field with default null value

  2. Notes
    - The executive summary provides a professional introduction to the quote
    - Can be customized for each quote
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'quotes' AND column_name = 'executive_summary'
  ) THEN
    ALTER TABLE quotes ADD COLUMN executive_summary text DEFAULT NULL;
  END IF;
END $$;
