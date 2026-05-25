/*
  # Add Safe Admin Policy for Viewing All Profiles

  ## Problem
  Admins need to view all user profiles for statistics, but recursive
  policies cause infinite loops when checking is_admin from profiles table.

  ## Solution
  Create a security definer function that safely checks admin status
  and use it in the policy to avoid recursion.

  ## Changes
  1. Create secure function to check if current user is admin
  2. Add policy using this function for admins to view all profiles
  3. Add policy for admins to view all quotes
  4. Add policy for admins to view all customers

  ## Security
  - Function uses SECURITY DEFINER to bypass RLS
  - Function only returns boolean, no data leakage
  - Policies still require authentication
*/

-- Create function to safely check admin status (bypasses RLS)
CREATE OR REPLACE FUNCTION is_admin()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM profiles
    WHERE id = auth.uid()
    AND is_admin = true
  );
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION is_admin() TO authenticated;

-- Drop existing admin policies if they exist
DROP POLICY IF EXISTS "Admins can view all profiles" ON profiles;
DROP POLICY IF EXISTS "Admins can view all quotes" ON quotes;
DROP POLICY IF EXISTS "Admins can view all customers" ON customers;

-- Create safe admin policy for profiles
CREATE POLICY "Admins can view all profiles"
  ON profiles
  FOR SELECT
  TO authenticated
  USING (is_admin());

-- Create safe admin policy for quotes
CREATE POLICY "Admins can view all quotes"
  ON quotes
  FOR SELECT
  TO authenticated
  USING (is_admin());

-- Create safe admin policy for customers
CREATE POLICY "Admins can view all customers"
  ON customers
  FOR SELECT
  TO authenticated
  USING (is_admin());
