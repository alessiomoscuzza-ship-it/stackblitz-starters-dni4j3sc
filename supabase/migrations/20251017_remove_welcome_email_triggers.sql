/*
  # Remove Welcome Email Triggers (Migration to Vercel Webhooks)

  1. Changes
    - Drop all triggers and functions related to welcome emails
    - Clean up new_user_registrations table (no longer needed)
    - System will use Supabase Webhooks → Vercel API Route instead

  2. Security
    - No security changes (RLS unchanged)
*/

-- Drop triggers first
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP TRIGGER IF EXISTS handle_new_user_trigger ON auth.users;

-- Drop functions
DROP FUNCTION IF EXISTS public.handle_new_user() CASCADE;
DROP FUNCTION IF EXISTS public.send_welcome_email() CASCADE;

-- Drop table if exists
DROP TABLE IF EXISTS public.new_user_registrations CASCADE;
