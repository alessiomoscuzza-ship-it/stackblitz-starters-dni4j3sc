/*
  # Recreate handle_new_user trigger

  1. Changes
    - Recreates the trigger function that automatically creates profiles
    - Recreates the trigger on auth.users table
    - Logs new registrations for admin notification

  2. Security
    - Function runs as SECURITY DEFINER to bypass RLS
    - Automatic execution on user creation
*/

-- Recreate the trigger function
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  -- Create profile
  INSERT INTO public.profiles (id, email, full_name, company_name, phone)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'company_name', ''),
    NEW.phone
  );
  
  -- Log registration for admin notification
  INSERT INTO public.new_user_registrations (user_id, email)
  VALUES (NEW.id, NEW.email);
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Drop trigger if exists
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Recreate trigger on auth.users table
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION handle_new_user();