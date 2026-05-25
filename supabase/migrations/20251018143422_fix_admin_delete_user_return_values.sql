/*
  # Fix admin_delete_user function to return deletion counts

  1. Changes
    - Modify admin_delete_user function to return counts of deleted records
    - Count quotes, customers, and site surveys before deletion
    - Return JSON object with deletion statistics
  
  2. Security
    - Maintains admin-only access check
    - Uses existing cascade deletion behavior
*/

-- Drop existing function
DROP FUNCTION IF EXISTS admin_delete_user(uuid);

-- Recreate with return values
CREATE OR REPLACE FUNCTION admin_delete_user(target_user_id uuid)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  caller_is_admin boolean;
  quotes_count int;
  customers_count int;
  surveys_count int;
BEGIN
  -- Check if caller is admin using the is_admin() function
  SELECT is_admin() INTO caller_is_admin;
  
  IF NOT caller_is_admin THEN
    RAISE EXCEPTION 'Only admins can delete users';
  END IF;

  -- Count records before deletion
  SELECT COUNT(*) INTO quotes_count FROM quotes WHERE user_id = target_user_id;
  SELECT COUNT(*) INTO customers_count FROM customers WHERE user_id = target_user_id;
  SELECT COUNT(*) INTO surveys_count FROM site_surveys WHERE user_id = target_user_id;

  -- Delete from related tables first (in correct order to respect foreign keys)
  DELETE FROM site_surveys WHERE user_id = target_user_id;
  DELETE FROM quotes WHERE user_id = target_user_id;
  DELETE FROM customers WHERE user_id = target_user_id;
  DELETE FROM profiles WHERE id = target_user_id;
  
  -- Delete user from auth.users
  DELETE FROM auth.users WHERE id = target_user_id;

  -- Return counts
  RETURN json_build_object(
    'deleted_quotes', quotes_count,
    'deleted_customers', customers_count,
    'deleted_surveys', surveys_count
  );
END;
$$;
