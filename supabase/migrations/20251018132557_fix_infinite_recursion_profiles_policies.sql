/*
  # Fix Ricorsione Infinita Policy Profiles
  
  1. Problema
    - Le policy admin causano ricorsione infinita perché interrogano profiles mentre valutano l'accesso a profiles
    
  2. Soluzione
    - Elimina le policy admin ricorsive
    - Crea funzione helper che usa auth.jwt() per verificare user_type
    - Usa la funzione nelle policy senza interrogare la tabella profiles
    
  3. Note
    - user_type viene salvato in raw_app_meta_data durante la registrazione
    - auth.jwt() può accedere ai metadati senza query alla tabella
*/

-- Elimina le policy problematiche
DROP POLICY IF EXISTS "Admins can view all profiles" ON profiles;
DROP POLICY IF EXISTS "Admins can update all profiles" ON profiles;

-- Crea funzione helper per verificare se l'utente è admin
CREATE OR REPLACE FUNCTION is_admin()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT COALESCE(
    auth.jwt() -> 'app_metadata' ->> 'user_type' = 'admin',
    false
  );
$$;

-- Policy admin per SELECT usando la funzione
CREATE POLICY "Admins can view all profiles"
  ON profiles FOR SELECT
  TO authenticated
  USING (is_admin() = true);

-- Policy admin per UPDATE usando la funzione
CREATE POLICY "Admins can update all profiles"
  ON profiles FOR UPDATE
  TO authenticated
  USING (is_admin() = true)
  WITH CHECK (is_admin() = true);

-- Assicurati che user_type sia nei metadati degli utenti admin esistenti
-- Questo aggiorna auth.users.raw_app_meta_data per gli admin
DO $$
DECLARE
  admin_record RECORD;
BEGIN
  FOR admin_record IN 
    SELECT id, email FROM profiles WHERE user_type = 'admin'
  LOOP
    UPDATE auth.users
    SET raw_app_meta_data = jsonb_set(
      COALESCE(raw_app_meta_data, '{}'::jsonb),
      '{user_type}',
      '"admin"'::jsonb
    )
    WHERE id = admin_record.id;
  END LOOP;
END $$;
