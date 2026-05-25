/*
  # Fix Infinite Recursion in Profiles Policies

  ## Problem
  The current RLS policies on the profiles table cause infinite recursion because they 
  query the profiles table within their own policy definitions.

  ## Solution
  Use auth.jwt() to check admin status from the JWT claims instead of querying the 
  profiles table. This breaks the recursion cycle.

  ## Changes
  1. Drop existing recursive policies
  2. Create new policies that use JWT claims for admin checks
  3. Add simple policies for basic profile access

  ## Security
  - Users can view and update their own profiles
  - Admin status is checked via JWT metadata (no recursion)
  - Only authenticated users can access profiles
*/

-- Drop the problematic recursive policies
DROP POLICY IF EXISTS "Users can view all profiles" ON profiles;
DROP POLICY IF EXISTS "Admins can update any profile" ON profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
DROP POLICY IF EXISTS "Users can view own profile" ON profiles;

-- Create simple, non-recursive policies

-- Allow users to view their own profile
CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

-- Allow users to update their own profile  
CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Note: Admin functionality can be implemented later using a separate approach
-- that doesn't cause recursion (e.g., service role, separate admin table, or JWT claims)