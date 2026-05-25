/*
  # Fix Profiles Table Infinite Recursion

  ## Problem
  The policy "Admins can view all profiles" causes infinite recursion because it queries 
  the profiles table within its own policy definition (checking is_admin from profiles).

  ## Solution
  Remove the recursive admin policy. Admin functionality should be implemented using 
  service role or JWT claims to avoid recursion.

  ## Changes
  1. Drop the problematic "Admins can view all profiles" policy
  2. Keep simple non-recursive policies for users to access their own profiles

  ## Security
  - Users can view and update their own profiles (non-recursive)
  - Admin access should be handled separately via service role if needed
*/

-- Drop the problematic recursive admin policy
DROP POLICY IF EXISTS "Admins can view all profiles" ON profiles;

-- Verify remaining policies are non-recursive
-- "Users can view own profile" - SAFE: uses auth.uid() = id
-- "Users can update own profile" - SAFE: uses auth.uid() = id  
-- "Users can view profiles of quote sharers" - SAFE: checks shared_quotes table, not profiles
