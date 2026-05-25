/*
  # Sistema di Welcome Email

  1. Configurazione
    - Prepara il sistema per l'invio di email di benvenuto ai nuovi utenti
    - Il trigger esistente `handle_new_user` viene mantenuto per creare il profilo
    - Le email verranno inviate tramite Edge Function chiamata dal client dopo registrazione
  
  2. Note
    - Supabase Auth gestisce già l'email di conferma (se abilitata)
    - La welcome email personalizzata verrà inviata dalla Edge Function
    - Il sistema è configurato per supportare email da info@pvplannerpro.com
*/

-- Verifica che il trigger per la creazione del profilo esista già
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger 
    WHERE tgname = 'on_auth_user_created'
  ) THEN
    RAISE NOTICE 'Trigger on_auth_user_created non trovato. Crealo manualmente.';
  ELSE
    RAISE NOTICE 'Trigger on_auth_user_created già configurato.';
  END IF;
END $$;
