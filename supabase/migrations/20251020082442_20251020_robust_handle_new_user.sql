/*
  # Robust handle_new_user trigger
  
  1. Changes
    - Extremely defensive error handling
    - Handle all edge cases
    - Never fail user creation
    - Log all errors for debugging
    
  2. Security
    - Maintains SECURITY DEFINER
    - Safe error handling
*/

-- Drop and recreate trigger to ensure clean state
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Recreate function with robust error handling
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  user_type_val text := 'free';
  v_email text;
  v_company text := '';
  v_phone text := '';
  v_fullname text := '';
BEGIN
  -- Safely extract values with null handling
  BEGIN
    v_email := COALESCE(NEW.email, '');
    user_type_val := COALESCE(
      NEW.raw_app_meta_data->>'user_type',
      NEW.raw_user_meta_data->>'user_type',
      'free'
    );
    v_company := COALESCE(NEW.raw_user_meta_data->>'company_name', '');
    v_phone := COALESCE(NEW.raw_user_meta_data->>'phone', '');
    v_fullname := COALESCE(NEW.raw_user_meta_data->>'full_name', '');
  EXCEPTION
    WHEN OTHERS THEN
      RAISE WARNING 'Error extracting user metadata: %', SQLERRM;
  END;

  -- Try to insert profile
  BEGIN
    INSERT INTO public.profiles (id, email, company_name, phone, full_name, user_type)
    VALUES (NEW.id, v_email, v_company, v_phone, v_fullname, user_type_val)
    ON CONFLICT (id) DO NOTHING;
  EXCEPTION
    WHEN OTHERS THEN
      RAISE WARNING 'Error inserting profile for user %: %', NEW.id, SQLERRM;
  END;

  -- Always return NEW to allow user creation to succeed
  RETURN NEW;
END;
$$;

-- Recreate trigger
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION handle_new_user();
