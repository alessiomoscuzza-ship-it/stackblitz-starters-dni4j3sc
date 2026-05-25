/*
  # Fix infinite recursion in profiles policies

  1. Problem
    - Current admin policies query the profiles table to check is_admin
    - This creates infinite recursion: to read profiles, we need to check profiles
  
  2. Solution
    - Use auth.jwt() to check user_role from app_metadata
    - This avoids querying the profiles table
    - No recursion because JWT is already available

  3. Changes
    - Drop all existing policies on profiles
    - Recreate policies using auth.jwt() instead of subquery
*/

-- Drop all existing policies
DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
DROP POLICY IF EXISTS "Admins can view all profiles" ON profiles;
DROP POLICY IF EXISTS "Admins can update all profiles" ON profiles;

-- Recreate policies using JWT to avoid recursion
CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Admins can view all profiles"
  ON profiles FOR SELECT
  TO authenticated
  USING (
    auth.uid() = id 
    OR 
    (auth.jwt() -> 'app_metadata' ->> 'user_role') = 'admin'
  );

CREATE POLICY "Admins can update all profiles"
  ON profiles FOR UPDATE
  TO authenticated
  USING (
    auth.uid() = id 
    OR 
    (auth.jwt() -> 'app_metadata' ->> 'user_role') = 'admin'
  )
  WITH CHECK (
    auth.uid() = id 
    OR 
    (auth.jwt() -> 'app_metadata' ->> 'user_role') = 'admin'
  );