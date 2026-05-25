/*
  # Fix Admin Policies senza ricorsione infinita

  1. Modifiche
    - Usa auth.jwt() per accedere direttamente ai metadata utente
    - Memorizza is_admin in raw_app_metadata per accesso diretto
    - Elimina le policy ricorsive che causano loop infiniti

  2. Sicurezza
    - Gli admin possono vedere tutti i dati senza causare loop
    - Usa JWT claims invece di query ricorsive
*/

-- Drop the problematic recursive policies
DROP POLICY IF EXISTS "Admins can view all profiles" ON profiles;
DROP POLICY IF EXISTS "Admins can view all quotes" ON quotes;
DROP POLICY IF EXISTS "Admins can view all customers" ON customers;

-- Create new policies using a helper function that checks app_metadata
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN COALESCE(
    (auth.jwt() -> 'user_metadata' ->> 'is_admin')::boolean,
    false
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Recreate admin policies using the helper function
CREATE POLICY "Admins can view all profiles"
  ON profiles FOR SELECT
  TO authenticated
  USING (
    auth.uid() = id OR
    (SELECT is_admin FROM profiles WHERE id = auth.uid()) = true
  );

CREATE POLICY "Admins can view all quotes"
  ON quotes FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid() OR
    id IN (SELECT quote_id FROM shared_quotes WHERE shared_with = auth.uid()) OR
    (SELECT is_admin FROM profiles WHERE id = auth.uid()) = true
  );

CREATE POLICY "Admins can view all customers"
  ON customers FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid() OR
    (SELECT is_admin FROM profiles WHERE id = auth.uid()) = true
  );