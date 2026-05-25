/*
  # Send Welcome Email After User Signup
  
  1. Changes
    - Create function to send welcome email via Resend
    - Create trigger to send email when new user is created in auth.users
    - Email is sent AFTER user can already log in (non-blocking)
  
  2. Notes
    - Uses the send-email-resend edge function
    - Email is informational only, does not block access
    - Includes user's email and name in welcome message
*/

-- Function to send welcome email using Resend edge function
CREATE OR REPLACE FUNCTION public.send_welcome_email()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
DECLARE
  function_url text;
  user_email text;
  user_name text;
BEGIN
  -- Get user email
  user_email := NEW.email;
  
  -- Get user name from metadata
  user_name := COALESCE(NEW.raw_user_meta_data->>'full_name', 'Cliente');
  
  -- Build function URL
  function_url := current_setting('app.settings.supabase_url', true) || '/functions/v1/send-email-resend';
  
  -- Send welcome email via edge function (async, non-blocking)
  PERFORM
    net.http_post(
      url := function_url,
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer ' || current_setting('app.settings.supabase_anon_key', true)
      ),
      body := jsonb_build_object(
        'to', user_email,
        'subject', 'Benvenuto in PV Planner Pro!',
        'html', '<html><body>' ||
          '<h1>Benvenuto ' || user_name || '!</h1>' ||
          '<p>Grazie per esserti registrato a PV Planner Pro.</p>' ||
          '<p>Ora puoi accedere alla piattaforma e iniziare a creare i tuoi preventivi fotovoltaici.</p>' ||
          '<p>Se hai domande, non esitare a contattarci.</p>' ||
          '<br><p>Il team di PV Planner Pro</p>' ||
          '</body></html>'
      )
    );
  
  RETURN NEW;
END;
$$;

-- Drop existing trigger if exists
DROP TRIGGER IF EXISTS on_auth_user_created_send_welcome ON auth.users;

-- Create trigger on auth.users table
CREATE TRIGGER on_auth_user_created_send_welcome
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.send_welcome_email();
