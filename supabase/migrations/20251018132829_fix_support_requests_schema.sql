/*
  # Fix Schema support_requests
  
  1. Modifiche
    - Aggiungi colonna user_email (text)
    - Aggiungi colonna user_name (text)
    - Rimuovi colonna subject (non usata dal codice)
    - Aggiorna valori status possibili (pending invece di open)
    
  2. Note
    - Il codice invia: user_id, user_email, user_name, message, status: 'pending'
    - La tabella aveva: subject che non viene usato
*/

-- Aggiungi colonne mancanti
ALTER TABLE support_requests 
  ADD COLUMN IF NOT EXISTS user_email text,
  ADD COLUMN IF NOT EXISTS user_name text;

-- Rimuovi il vincolo CHECK esistente su status
ALTER TABLE support_requests 
  DROP CONSTRAINT IF EXISTS support_requests_status_check;

-- Aggiungi nuovo vincolo CHECK con i valori corretti
ALTER TABLE support_requests
  ADD CONSTRAINT support_requests_status_check 
  CHECK (status IN ('pending', 'in_progress', 'resolved', 'open'));

-- Rimuovi la colonna subject se esiste (opzionale, non usata)
-- Commentata per sicurezza, rimuove dati esistenti
-- ALTER TABLE support_requests DROP COLUMN IF EXISTS subject;

-- Imposta default status a 'pending' invece di 'open'
ALTER TABLE support_requests 
  ALTER COLUMN status SET DEFAULT 'pending';
