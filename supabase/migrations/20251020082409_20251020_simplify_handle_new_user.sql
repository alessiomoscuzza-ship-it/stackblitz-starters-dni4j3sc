/*
  # Simplify handle_new_user trigger

  1. Changes
    - Remove UPDATE on auth.users that could cause conflicts
    - Keep only profile creation
    - Prevent 500 errors during registration

  2. Security
    - Maintains SECURITY DEFINER
    - No changes to RLS or permissions
*/

-- Simplified trigger function
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  user_type_val text;
BEGIN
  -- Get user_type from metadata
  user_type_val := COALESCE(
    NEW.raw_app_meta_data->>'user_type',
    NEW.raw_user_meta_data->>'user_type',
    'free'
  );

  -- Insert profile only
  INSERT INTO public.profiles (id, email, company_name, phone, full_name, user_type)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'company_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'phone', ''),
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    user_type_val
  );

  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    -- Log but don't block user creation
    RAISE WARNING 'Error in handle_new_user: %', SQLERRM;
    RETURN NEW;
END;
$$;
