/*
  # Admin Delete User Function

  1. New Functions
    - `admin_delete_user(target_user_id uuid)` - Allows admins to delete users and all their data

  2. Changes
    - Creates a function that:
      - Verifies the caller is an admin
      - Deletes all user data (quotes, customers, site_surveys)
      - Deletes the profile
      - Deletes the auth user

  3. Security
    - Only admins can execute this function
    - Uses SECURITY DEFINER to access auth.users table
    - Prevents admins from deleting themselves
*/

-- Function to delete a user and all their data (admin only)
CREATE OR REPLACE FUNCTION admin_delete_user(target_user_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  calling_user_id uuid;
  is_caller_admin boolean;
  deleted_quotes_count int;
  deleted_customers_count int;
  deleted_surveys_count int;
BEGIN
  -- Get the ID of the user making the request
  calling_user_id := auth.uid();

  -- Check if caller exists and is authenticated
  IF calling_user_id IS NULL THEN
    RAISE EXCEPTION 'Non autenticato';
  END IF;

  -- Check if caller is admin
  SELECT is_admin INTO is_caller_admin
  FROM profiles
  WHERE id = calling_user_id;

  IF NOT is_caller_admin THEN
    RAISE EXCEPTION 'Accesso negato: solo gli amministratori possono eliminare utenti';
  END IF;

  -- Prevent admin from deleting themselves
  IF calling_user_id = target_user_id THEN
    RAISE EXCEPTION 'Non puoi eliminare il tuo stesso account';
  END IF;

  -- Check if target user exists
  IF NOT EXISTS (SELECT 1 FROM profiles WHERE id = target_user_id) THEN
    RAISE EXCEPTION 'Utente non trovato';
  END IF;

  -- Delete all user data (cascading deletes should handle this, but being explicit)

  -- Delete site surveys
  DELETE FROM site_survey_checklist WHERE user_id = target_user_id;
  GET DIAGNOSTICS deleted_surveys_count = ROW_COUNT;

  -- Delete quotes
  DELETE FROM quotes WHERE user_id = target_user_id;
  GET DIAGNOSTICS deleted_quotes_count = ROW_COUNT;

  -- Delete customers
  DELETE FROM customers WHERE user_id = target_user_id;
  GET DIAGNOSTICS deleted_customers_count = ROW_COUNT;

  -- Delete profile
  DELETE FROM profiles WHERE id = target_user_id;

  -- Delete from auth.users (requires SECURITY DEFINER)
  DELETE FROM auth.users WHERE id = target_user_id;

  -- Return summary
  RETURN jsonb_build_object(
    'success', true,
    'user_id', target_user_id,
    'deleted_quotes', deleted_quotes_count,
    'deleted_customers', deleted_customers_count,
    'deleted_surveys', deleted_surveys_count
  );

EXCEPTION
  WHEN OTHERS THEN
    RAISE EXCEPTION 'Errore durante l''eliminazione: %', SQLERRM;
END;
$$;

-- Grant execute permission to authenticated users (function will check admin status internally)
GRANT EXECUTE ON FUNCTION admin_delete_user(uuid) TO authenticated;

-- Add comment
COMMENT ON FUNCTION admin_delete_user IS 'Allows administrators to delete a user and all their associated data';
