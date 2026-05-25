DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'quotes' AND column_name = 'executive_summary'
  ) THEN
    ALTER TABLE quotes ADD COLUMN executive_summary text DEFAULT NULL;
  END IF;
END $$;