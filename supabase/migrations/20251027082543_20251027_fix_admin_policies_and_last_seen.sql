/*
  # Fix Admin Policies e Last Seen

  1. Modifiche
    - Corregge le policy admin per usare `is_admin` invece di `user_type`
    - Rimuove il default value da `last_seen` per tracciare solo accessi reali
    - Imposta NULL per tutti i last_seen esistenti

  2. Sicurezza
    - Gli admin possono vedere tutti i dati
    - last_seen viene popolato solo con accessi reali
*/

-- Remove default value from last_seen
ALTER TABLE profiles ALTER COLUMN last_seen DROP DEFAULT;

-- Set existing last_seen to NULL (will be populated on next real access)
UPDATE profiles SET last_seen = NULL;

-- Fix admin policies to use is_admin instead of user_type

-- PROFILES
DROP POLICY IF EXISTS "Admins can view all profiles" ON profiles;
CREATE POLICY "Admins can view all profiles"
  ON profiles FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid() AND p.is_admin = true
    )
  );

-- QUOTES
DROP POLICY IF EXISTS "Admins can view all quotes" ON quotes;
CREATE POLICY "Admins can view all quotes"
  ON quotes FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid() AND profiles.is_admin = true
    )
  );

-- CUSTOMERS
DROP POLICY IF EXISTS "Admins can view all customers" ON customers;
CREATE POLICY "Admins can view all customers"
  ON customers FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid() AND profiles.is_admin = true
    )
  );

-- SUPPORT REQUESTS
DROP POLICY IF EXISTS "Admins can view all support requests" ON support_requests;
CREATE POLICY "Admins can view all support requests"
  ON support_requests FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid() AND profiles.is_admin = true
    )
  );

DROP POLICY IF EXISTS "Admins can update all support requests" ON support_requests;
CREATE POLICY "Admins can update all support requests"
  ON support_requests FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid() AND profiles.is_admin = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid() AND profiles.is_admin = true
    )
  );