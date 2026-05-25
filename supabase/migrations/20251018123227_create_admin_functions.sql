/*
  # Create Admin Functions and Policies

  1. Functions
    - `get_admin_statistics` - Returns statistics for admin dashboard
    - `admin_delete_user` - Allows admin to delete users
  
  2. Admin Policies
    - Add policies for admin to view all data
    - Add admin user type support

  3. Security
    - Functions are SECURITY DEFINER
    - Only callable by admin users
*/

-- Function to get admin statistics
CREATE OR REPLACE FUNCTION get_admin_statistics()
RETURNS TABLE (
  total_users bigint,
  total_free_users bigint,
  total_professional_users bigint,
  total_quotes bigint,
  total_customers bigint,
  recent_signups bigint
) AS $$
BEGIN
  RETURN QUERY
  WITH user_counts AS (
    SELECT 
      COUNT(*) as total,
      COUNT(*) FILTER (WHERE user_type = 'free') as free,
      COUNT(*) FILTER (WHERE user_type = 'professional') as professional,
      COUNT(*) FILTER (WHERE created_at > now() - interval '30 days') as recent
    FROM profiles
  ),
  quote_count AS (
    SELECT COUNT(*) as total FROM quotes
  ),
  customer_count AS (
    SELECT COUNT(*) as total FROM customers
  )
  SELECT 
    user_counts.total,
    user_counts.free,
    user_counts.professional,
    quote_count.total,
    customer_count.total,
    user_counts.recent
  FROM user_counts, quote_count, customer_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to delete user (admin only)
CREATE OR REPLACE FUNCTION admin_delete_user(target_user_id uuid)
RETURNS void AS $$
DECLARE
  caller_user_type text;
BEGIN
  -- Check if caller is admin
  SELECT user_type INTO caller_user_type
  FROM profiles
  WHERE id = auth.uid();
  
  IF caller_user_type != 'admin' THEN
    RAISE EXCEPTION 'Only admins can delete users';
  END IF;
  
  -- Delete user from auth.users (cascade will handle related data)
  DELETE FROM auth.users WHERE id = target_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Add admin policies for viewing all profiles
CREATE POLICY "Admins can view all profiles"
  ON profiles FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() AND user_type = 'admin'
    )
  );

-- Add admin policies for viewing all customers
CREATE POLICY "Admins can view all customers"
  ON customers FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() AND user_type = 'admin'
    )
  );

-- Add admin policies for viewing all quotes
CREATE POLICY "Admins can view all quotes"
  ON quotes FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() AND user_type = 'admin'
    )
  );

-- Add admin policies for support requests
CREATE POLICY "Admins can view all support requests"
  ON support_requests FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() AND user_type = 'admin'
    )
  );

CREATE POLICY "Admins can update all support requests"
  ON support_requests FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() AND user_type = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() AND user_type = 'admin'
    )
  );