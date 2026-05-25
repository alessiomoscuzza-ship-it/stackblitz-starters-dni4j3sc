/*
  # Fix support_requests - subject nullable
  
  1. Modifica
    - Rendi colonna subject nullable (il codice non la usa)
    - Oppure rimuovi la colonna (sicuro)
    
  2. Note
    - Il codice invia: user_id, user_email, user_name, message, status
    - Non invia mai subject
*/

-- Rendi subject nullable
ALTER TABLE support_requests 
  ALTER COLUMN subject DROP NOT NULL;

-- Opzionale: aggiungi default vuoto
ALTER TABLE support_requests 
  ALTER COLUMN subject SET DEFAULT '';
