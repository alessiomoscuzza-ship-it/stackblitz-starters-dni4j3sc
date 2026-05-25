/*
  # Disable welcome email trigger
  
  ## Description
  Drops the trigger that automatically sends welcome emails when users register.
  This prevents duplicate emails and allows full control from Supabase Auth settings.
  
  ## Changes
  1. Drops the on_auth_user_created trigger from auth.users table
  2. Keeps the handle_new_user function in case we want to re-enable it later
  
  ## Note
  Users will still get their profiles created via RLS policies or application code.
  No automatic emails will be sent from database triggers.
*/

-- Drop the trigger that sends welcome emails
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Update handle_new_user to only create profile, no emails
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  -- Only create profile, no email sending
  INSERT INTO public.profiles (id, email, full_name, company_name, phone)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'company_name', ''),
    NEW.phone
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
