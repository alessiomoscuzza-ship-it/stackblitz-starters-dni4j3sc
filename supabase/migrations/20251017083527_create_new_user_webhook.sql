/*
  # Create webhook for new user notifications

  1. Changes
    - Creates a database webhook trigger on auth.users table
    - Sends notification email when a new user registers
    - Webhook calls the notify-new-user edge function

  2. Security
    - Webhook is triggered automatically on INSERT
    - No RLS needed as this is a system trigger
*/

-- Note: Database webhooks must be configured via Supabase Dashboard
-- This migration documents the required setup

-- Go to: Database → Webhooks → Create a new hook
-- Configuration:
--   Name: notify-new-user
--   Table: auth.users
--   Events: INSERT
--   Type: HTTP Request
--   Method: POST
--   URL: https://vkmmpequqfjjfwlghstu.supabase.co/functions/v1/notify-new-user
--   Headers: 
--     Content-Type: application/json

-- This is a documentation-only migration as webhooks must be configured via Dashboard
SELECT 'Webhook configuration required in Supabase Dashboard' as reminder;
