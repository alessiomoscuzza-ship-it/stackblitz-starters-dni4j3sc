/*
  # Aggiungere tracciamento ultimo accesso utente

  1. Modifiche
    - Aggiunge campo `last_seen` alla tabella `profiles` per tracciare l'ultimo accesso
    - Crea funzione `update_last_seen()` per aggiornare automaticamente il timestamp

  2. Sicurezza
    - Gli utenti autenticati possono aggiornare solo il proprio last_seen
*/

-- Add last_seen column to profiles
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'last_seen'
  ) THEN
    ALTER TABLE profiles ADD COLUMN last_seen timestamptz DEFAULT now();
  END IF;
END $$;

-- Create function to update last_seen
CREATE OR REPLACE FUNCTION update_last_seen()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE profiles
  SET last_seen = now()
  WHERE id = auth.uid();
END $$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION update_last_seen() TO authenticated;