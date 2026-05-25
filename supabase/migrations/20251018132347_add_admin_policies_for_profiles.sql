/*
  # Policy Admin per Gestione Utenti
  
  1. Nuove Policy
    - Gli admin possono visualizzare tutti i profili
    - Gli admin possono modificare tutti i profili
    
  2. Note
    - Necessarie per la dashboard admin
    - Verificano che user_type = 'admin'
*/

-- Policy per admin per visualizzare tutti i profili
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' 
    AND tablename = 'profiles' 
    AND policyname = 'Admins can view all profiles'
  ) THEN
    CREATE POLICY "Admins can view all profiles"
      ON profiles FOR SELECT
      TO authenticated
      USING (
        EXISTS (
          SELECT 1 FROM profiles 
          WHERE id = auth.uid() AND user_type = 'admin'
        )
      );
  END IF;
END $$;

-- Policy per admin per modificare tutti i profili
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' 
    AND tablename = 'profiles' 
    AND policyname = 'Admins can update all profiles'
  ) THEN
    CREATE POLICY "Admins can update all profiles"
      ON profiles FOR UPDATE
      TO authenticated
      USING (
        EXISTS (
          SELECT 1 FROM profiles 
          WHERE id = auth.uid() AND user_type = 'admin'
        )
      )
      WITH CHECK (
        EXISTS (
          SELECT 1 FROM profiles 
          WHERE id = auth.uid() AND user_type = 'admin'
        )
      );
  END IF;
END $$;

-- Aggiorna is_admin per gli utenti che hanno user_type = 'admin'
UPDATE profiles
SET is_admin = true
WHERE user_type = 'admin' AND (is_admin IS NULL OR is_admin = false);
