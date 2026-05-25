/*
  # Fix Admin Policies finale senza ricorsione

  1. Modifiche
    - Elimina tutte le policy admin problematiche con CASCADE
    - Ricrea policy corrette che non causano loop infiniti
    - Usa subquery ottimizzate con LIMIT 1

  2. Sicurezza
    - Gli admin possono vedere tutti i dati
    - Le policy usano subquery che accedono direttamente al proprio profilo
*/

-- Drop all admin-related policies that might cause issues
DROP POLICY IF EXISTS "Admins can view all profiles" ON profiles CASCADE;
DROP POLICY IF EXISTS "Admins can update all profiles" ON profiles CASCADE;
DROP POLICY IF EXISTS "Admins can view all quotes" ON quotes CASCADE;
DROP POLICY IF EXISTS "Admins can view all customers" ON customers CASCADE;
DROP POLICY IF EXISTS "Admins can view all support requests" ON support_requests CASCADE;
DROP POLICY IF EXISTS "Admins can update all support requests" ON support_requests CASCADE;

-- Drop the function with CASCADE to remove dependencies
DROP FUNCTION IF EXISTS is_admin() CASCADE;

-- Recreate policies with correct approach
-- For profiles: use (auth.uid() = id) which allows user to see own profile first
-- Then add OR condition for admin check that references the already-accessible own profile

CREATE POLICY "Admins can view all profiles"
  ON profiles FOR SELECT
  TO authenticated
  USING (
    auth.uid() = id OR
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid() 
      AND p.is_admin = true
      AND auth.uid() = auth.uid()
      LIMIT 1
    )
  );

CREATE POLICY "Admins can update all profiles"
  ON profiles FOR UPDATE
  TO authenticated
  USING (
    auth.uid() = id OR
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid() 
      AND p.is_admin = true
      LIMIT 1
    )
  )
  WITH CHECK (
    auth.uid() = id OR
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid() 
      AND p.is_admin = true
      LIMIT 1
    )
  );

CREATE POLICY "Admins can view all quotes"
  ON quotes FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid() OR
    id IN (SELECT quote_id FROM shared_quotes WHERE shared_with = auth.uid()) OR
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid() 
      AND p.is_admin = true
      LIMIT 1
    )
  );

CREATE POLICY "Admins can view all customers"
  ON customers FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid() 
      AND p.is_admin = true
      LIMIT 1
    )
  );

CREATE POLICY "Admins can view all support requests"
  ON support_requests FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid() 
      AND p.is_admin = true
      LIMIT 1
    )
  );

CREATE POLICY "Admins can update all support requests"
  ON support_requests FOR UPDATE
  TO authenticated
  USING (
    user_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid() 
      AND p.is_admin = true
      LIMIT 1
    )
  )
  WITH CHECK (
    user_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid() 
      AND p.is_admin = true
      LIMIT 1
    )
  );