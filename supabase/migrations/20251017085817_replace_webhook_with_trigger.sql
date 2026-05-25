/*
  # Replace webhook with SQL trigger for new user notifications

  1. Changes
    - Creates a trigger function that sends email when new user registers
    - Uses pg_net extension to make HTTP POST request to edge function
    - Automatically executes on INSERT to auth.users table
    - No manual webhook configuration needed

  2. Security
    - Trigger executes automatically on user creation
    - Uses service role internally for function call
    - No RLS needed as this is a system trigger
*/

-- Enable pg_net extension if not already enabled
CREATE EXTENSION IF NOT EXISTS pg_net;

-- Create trigger function to notify when new user registers
CREATE OR REPLACE FUNCTION notify_new_user_registration()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  request_id bigint;
BEGIN
  -- Make async HTTP request to edge function
  SELECT net.http_post(
    url := 'https://vkmmpequqfjjfwlghstu.supabase.co/functions/v1/notify-new-user',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || current_setting('app.settings.service_role_key', true)
    ),
    body := jsonb_build_object(
      'user_id', NEW.id,
      'email', NEW.email,
      'created_at', NEW.created_at
    )
  ) INTO request_id;

  RETURN NEW;
END;
$$;

-- Drop trigger if exists (to allow re-running migration)
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Create trigger on auth.users table
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION notify_new_user_registration();

-- Grant necessary permissions
GRANT USAGE ON SCHEMA net TO postgres, anon, authenticated, service_role;