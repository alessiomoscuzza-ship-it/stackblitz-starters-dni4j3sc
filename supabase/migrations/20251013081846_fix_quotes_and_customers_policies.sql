/*
  # Fix Recursive Policies in Quotes and Customers Tables

  ## Problem
  The quotes and customers table policies also have infinite recursion issues
  because they query the profiles table to check admin status.

  ## Solution
  Remove the recursive admin checks from these policies and use simple
  user ownership checks.

  ## Changes
  1. Update quotes policies to remove profile table lookups
  2. Update customers policies to remove profile table lookups
  3. Keep simple user_id checks for security

  ## Security
  - Users can only access their own quotes and customers
  - Admin functionality removed temporarily (can be re-added via JWT claims)
*/

-- Fix quotes policies
DROP POLICY IF EXISTS "Users can view own quotes" ON quotes;
CREATE POLICY "Users can view own quotes"
  ON quotes FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- Fix customers policies  
DROP POLICY IF EXISTS "Users can view own customers" ON customers;
CREATE POLICY "Users can view own customers"
  ON customers FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());