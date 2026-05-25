/*
  # Disable Welcome Email Trigger
  
  1. Changes
    - Drop the problematic send_welcome_email trigger
    - Drop the send_welcome_email function
    - This fixes the "Database error saving new user" issue
  
  2. Reason
    - The trigger was causing user registration to fail
    - It was trying to send emails synchronously during user creation
    - Missing or incorrect configuration for app.settings
  
  3. Future Improvement
    - Welcome emails can be sent via a separate async process
    - Or using Supabase Auth email templates
*/

-- Drop the trigger first
DROP TRIGGER IF EXISTS on_auth_user_created_send_welcome ON auth.users;

-- Drop the function
DROP FUNCTION IF EXISTS send_welcome_email();
