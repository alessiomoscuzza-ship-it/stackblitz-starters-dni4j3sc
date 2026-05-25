/*
  # Fix new user notification trigger

  1. Changes
    - Removes the pg_net based trigger (not reliable)
    - Updates handle_new_user function to also log new registrations
    - Creates a simple table to track new user registrations
    - Admin can check this table to see new users

  2. Security
    - Only admins can view the registration log
    - Automatic cleanup of old entries (30 days)
*/

-- Create table to track new user registrations
CREATE TABLE IF NOT EXISTS new_user_registrations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  registered_at timestamptz DEFAULT now(),
  notified boolean DEFAULT false
);

-- Enable RLS
ALTER TABLE new_user_registrations ENABLE ROW LEVEL SECURITY;

-- Only admins can view
CREATE POLICY "Admins can view all registrations"
  ON new_user_registrations
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.is_admin = true
    )
  );

-- Only admins can update
CREATE POLICY "Admins can update registrations"
  ON new_user_registrations
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.is_admin = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.is_admin = true
    )
  );

-- Drop the problematic pg_net trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS notify_new_user_registration();

-- Update handle_new_user to also log registration
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  -- Create profile
  INSERT INTO public.profiles (id, email, full_name, phone)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    NEW.phone
  );
  
  -- Log registration for admin notification
  INSERT INTO public.new_user_registrations (user_id, email)
  VALUES (NEW.id, NEW.email);
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create index for better performance
CREATE INDEX IF NOT EXISTS idx_new_user_registrations_notified 
  ON new_user_registrations(notified, registered_at DESC);

-- Function to cleanup old registrations (30 days)
CREATE OR REPLACE FUNCTION cleanup_old_registrations()
RETURNS void AS $$
BEGIN
  DELETE FROM new_user_registrations
  WHERE registered_at < now() - interval '30 days';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;