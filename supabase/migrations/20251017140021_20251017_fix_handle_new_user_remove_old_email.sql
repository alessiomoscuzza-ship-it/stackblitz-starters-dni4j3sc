/*
  # Fix handle_new_user function - Remove old email system
  
  ## Description
  Updates the handle_new_user trigger function to remove the reference to the old
  Supabase project and the edge function call. Email notifications should be handled
  by Supabase's native SMTP configuration.
  
  ## Changes
  1. Removes the call to send-welcome-email edge function on old project
  2. Keeps profile creation and registration logging
  3. Simplifies the function to be more maintainable
  
  ## Note
  Welcome emails will now be sent by Supabase's auth system using the configured
  SMTP settings (Hostinger in this case).
*/

CREATE OR REPLACE FUNCTION public.handle_new_user()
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