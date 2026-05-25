/*
  # Update trigger to send welcome email

  1. Changes
    - Updates handle_new_user function to call send-welcome-email edge function
    - Sends welcome email to new users using Resend API
    - Maintains profile creation and registration logging

  2. Security
    - Function runs as SECURITY DEFINER
    - Automatic execution on user creation
*/

-- Update the trigger function to send welcome email
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  request_id bigint;
  supabase_url text := 'https://drfbfohzcoasuraihetj.supabase.co';
  service_role_key text;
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
  
  -- Send welcome email via edge function
  -- Note: This requires RESEND_API_KEY to be configured in edge function secrets
  BEGIN
    SELECT net.http_post(
      url := supabase_url || '/functions/v1/send-welcome-email',
      headers := jsonb_build_object(
        'Content-Type', 'application/json'
      ),
      body := jsonb_build_object(
        'record', jsonb_build_object(
          'id', NEW.id,
          'email', NEW.email,
          'created_at', NEW.created_at
        )
      )
    ) INTO request_id;
  EXCEPTION
    WHEN OTHERS THEN
      -- Log error but don't fail user creation
      RAISE WARNING 'Failed to send welcome email: %', SQLERRM;
  END;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;