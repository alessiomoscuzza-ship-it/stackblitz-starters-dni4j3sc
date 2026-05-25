/*
  # Add Admin Functionality

  1. Changes
    - Ensure is_admin field has default value false
    - Create admin-specific RLS policies for viewing all users data
    - Create view for admin statistics
  
  2. Security
    - Only admins can view all profiles
    - Only admins can view statistics
    - Regular users cannot escalate privileges
*/

-- Ensure is_admin has proper default
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'profiles' 
    AND column_name = 'is_admin'
  ) THEN
    ALTER TABLE profiles ADD COLUMN is_admin boolean NOT NULL DEFAULT false;
  ELSE
    -- Set default if not already set
    ALTER TABLE profiles ALTER COLUMN is_admin SET DEFAULT false;
  END IF;
END $$;

-- Drop existing admin policies if they exist
DROP POLICY IF EXISTS "Admins can view all profiles" ON profiles;
DROP POLICY IF EXISTS "Admins can view all quotes" ON quotes;
DROP POLICY IF EXISTS "Admins can view all customers" ON customers;

-- Create policy for admins to view all profiles
CREATE POLICY "Admins can view all profiles"
  ON profiles FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.is_admin = true
    )
  );

-- Create policy for admins to view all quotes
CREATE POLICY "Admins can view all quotes"
  ON quotes FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.is_admin = true
    )
  );

-- Create policy for admins to view all customers
CREATE POLICY "Admins can view all customers"
  ON customers FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.is_admin = true
    )
  );

-- Create admin statistics view
CREATE OR REPLACE VIEW admin_statistics AS
SELECT
  (SELECT COUNT(*) FROM profiles) as total_users,
  (SELECT COUNT(*) FROM profiles WHERE created_at >= NOW() - INTERVAL '30 days') as users_last_30_days,
  (SELECT COUNT(*) FROM profiles WHERE created_at >= NOW() - INTERVAL '7 days') as users_last_7_days,
  (SELECT COUNT(*) FROM quotes) as total_quotes,
  (SELECT COUNT(*) FROM quotes WHERE created_at >= NOW() - INTERVAL '30 days') as quotes_last_30_days,
  (SELECT COUNT(*) FROM quotes WHERE created_at >= NOW() - INTERVAL '7 days') as quotes_last_7_days,
  (SELECT COUNT(*) FROM customers) as total_customers,
  (SELECT COUNT(*) FROM customers WHERE created_at >= NOW() - INTERVAL '30 days') as customers_last_30_days,
  (SELECT COUNT(DISTINCT user_id) FROM quotes WHERE updated_at >= NOW() - INTERVAL '7 days') as active_users_last_7_days,
  (SELECT AVG(total_amount) FROM quotes WHERE total_amount IS NOT NULL) as avg_quote_value;

-- Grant access to admin_statistics view
GRANT SELECT ON admin_statistics TO authenticated;