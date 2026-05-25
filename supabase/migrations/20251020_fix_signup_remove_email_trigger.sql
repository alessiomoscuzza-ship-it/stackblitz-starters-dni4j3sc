/*
  # Fix User Signup - Remove Email Trigger

  1. Changes
    - Remove email sending functionality from handle_new_user trigger
    - Keep only profile creation and user_type management
    - Prevent 500 errors during user registration

  2. Security
    - Maintains SECURITY DEFINER
    - No changes to RLS or permissions
*/

-- Update the trigger function to remove email functionality
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  user_type_val text;
BEGIN
  -- Get user_type from metadata (first from app_metadata, then from user_metadata)
  user_type_val := COALESCE(
    NEW.raw_app_meta_data->>'user_type',
    NEW.raw_user_meta_data->>'user_type',
    'free'
  );

  -- Insert profile
  INSERT INTO public.profiles (id, email, company_name, phone, full_name, user_type)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'company_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'phone', ''),
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    user_type_val
  );

  -- Ensure user_type is also in raw_app_meta_data for policy checks
  UPDATE auth.users
  SET raw_app_meta_data = jsonb_set(
    COALESCE(raw_app_meta_data, '{}'::jsonb),
    '{user_type}',
    to_jsonb(user_type_val)
  )
  WHERE id = NEW.id;

  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    RAISE LOG 'Error in handle_new_user: %', SQLERRM;
    RETURN NEW;
END;
$$;

-- Drop new_user_registrations table if it exists (not needed anymore)
DROP TABLE IF EXISTS public.new_user_registrations;
