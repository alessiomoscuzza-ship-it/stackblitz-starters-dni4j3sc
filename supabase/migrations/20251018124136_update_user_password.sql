/*
  # Update User Password Function

  1. Function
    - Creates an admin function to update user password
    - Only accessible by admin users
    - Updates password in auth.users table

  2. Security
    - Function requires admin privileges
    - Uses security definer to access auth schema
*/

-- Create function to update user password (admin only)
CREATE OR REPLACE FUNCTION admin_update_user_password(
  user_id uuid,
  new_password text
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  is_caller_admin boolean;
  result json;
BEGIN
  -- Check if caller is admin
  SELECT user_type = 'admin' INTO is_caller_admin
  FROM profiles
  WHERE id = auth.uid();

  IF NOT is_caller_admin THEN
    RAISE EXCEPTION 'Only admins can update user passwords';
  END IF;

  -- Update password in auth.users
  UPDATE auth.users
  SET 
    encrypted_password = crypt(new_password, gen_salt('bf')),
    updated_at = now()
  WHERE id = user_id;

  result := json_build_object(
    'success', true,
    'message', 'Password updated successfully'
  );

  RETURN result;
END;
$$;

GRANT EXECUTE ON FUNCTION admin_update_user_password(uuid, text) TO authenticated;