/*
  # Update Welcome Email to Use Resend

  1. Changes
    - Drop old SMTP-based trigger and function
    - Create new function that calls Resend edge function
    - Recreate trigger to use new function
  
  2. Notes
    - Uses edge function for reliable email delivery
    - No SMTP credentials needed
    - Simplified error handling
*/

-- Drop old trigger and function
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS handle_new_user() CASCADE;

-- Create new function that calls Resend edge function
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  service_role_key text;
  supabase_url text;
  email_html text;
BEGIN
  -- Get Supabase configuration
  supabase_url := current_setting('app.settings.supabase_url', true);
  service_role_key := current_setting('app.settings.service_role_key', true);
  
  -- Create welcome email HTML
  email_html := '
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
    .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
    .button { display: inline-block; background: #667eea; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; margin: 20px 0; }
    .footer { text-align: center; margin-top: 30px; color: #666; font-size: 12px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🌞 Benvenuto in PV Planner Pro!</h1>
    </div>
    <div class="content">
      <h2>Ciao!</h2>
      <p>Grazie per esserti registrato su <strong>PV Planner Pro</strong>, la piattaforma professionale per la progettazione di impianti fotovoltaici.</p>
      
      <p>Con PV Planner Pro puoi:</p>
      <ul>
        <li>✅ Calcolare dimensionamento ottimale degli impianti</li>
        <li>✅ Gestire preventivi e clienti</li>
        <li>✅ Analizzare produzione e rendimenti</li>
        <li>✅ Generare report professionali</li>
      </ul>
      
      <p style="text-align: center;">
        <a href="' || supabase_url || '" class="button">Inizia subito</a>
      </p>
      
      <p>Se hai domande o hai bisogno di supporto, non esitare a contattarci.</p>
      
      <p>Buon lavoro!<br>
      <strong>Il Team di PV Planner Pro</strong></p>
    </div>
    <div class="footer">
      <p>© 2025 PV Planner Pro. Tutti i diritti riservati.</p>
      <p>Hai ricevuto questa email perché ti sei registrato su pvplannerpro.com</p>
    </div>
  </div>
</body>
</html>';

  -- Call Resend edge function
  PERFORM net.http_post(
    url := supabase_url || '/functions/v1/send-email-resend',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || service_role_key
    ),
    body := jsonb_build_object(
      'to', NEW.email,
      'subject', 'Benvenuto in PV Planner Pro! 🌞',
      'html', email_html,
      'from', 'PV Planner Pro <info@pvplannerpro.com>'
    )
  );

  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    -- Log error but don't fail user creation
    RAISE WARNING 'Failed to send welcome email: %', SQLERRM;
    RETURN NEW;
END;
$$;

-- Recreate trigger
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION handle_new_user();