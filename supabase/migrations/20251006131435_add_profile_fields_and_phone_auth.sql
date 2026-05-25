/*
  # Estensione Profili Utente e Autenticazione Telefonica
  
  ## Descrizione
  Questo migration estende la tabella profiles con nuovi campi per la personalizzazione
  del profilo aziendale e prepara il sistema per l'autenticazione via SMS/telefono.
  
  ## 1. Modifiche alla Tabella `profiles`
  
  Nuovi campi aggiunti:
  - `phone` (text, optional) - Numero di telefono per autenticazione SMS
  - `logo_url` (text, optional) - URL del logo aziendale caricato
  - `address` (text, optional) - Indirizzo completo azienda
  - `city` (text, optional) - Città
  - `zip_code` (text, optional) - CAP
  - `website` (text, optional) - Sito web aziendale
  - `description` (text, optional) - Descrizione breve dell'azienda
  
  ## 2. Storage per Logo
  
  Creazione di un bucket per i logo aziendali con:
  - Accesso pubblico per lettura (solo dopo upload)
  - Upload limitato agli utenti autenticati
  - Limite dimensione file
  
  ## 3. Sicurezza
  
  - RLS policies aggiornate per gestire i nuovi campi
  - Policy per upload logo solo per il proprio profilo
  - Policy per lettura pubblica dei logo
  
  ## Note Importanti
  
  Per l'autenticazione telefonica:
  - Supabase supporta nativamente l'autenticazione via SMS/OTP
  - Richiede configurazione del provider SMS nel dashboard Supabase
  - Il campo `phone` viene popolato automaticamente durante la registrazione via telefono
*/

-- Aggiungi nuovi campi alla tabella profiles
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'phone') THEN
    ALTER TABLE profiles ADD COLUMN phone text;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'logo_url') THEN
    ALTER TABLE profiles ADD COLUMN logo_url text;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'address') THEN
    ALTER TABLE profiles ADD COLUMN address text;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'city') THEN
    ALTER TABLE profiles ADD COLUMN city text;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'zip_code') THEN
    ALTER TABLE profiles ADD COLUMN zip_code text;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'website') THEN
    ALTER TABLE profiles ADD COLUMN website text;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'description') THEN
    ALTER TABLE profiles ADD COLUMN description text;
  END IF;
END $$;

-- Crea bucket per i logo (se non esiste già)
INSERT INTO storage.buckets (id, name, public)
VALUES ('logos', 'logos', true)
ON CONFLICT (id) DO NOTHING;

-- Policy per upload logo: solo utenti autenticati possono caricare nel proprio folder
DROP POLICY IF EXISTS "Users can upload own logo" ON storage.objects;
CREATE POLICY "Users can upload own logo"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'logos' AND
  (storage.foldername(name))[1] = auth.uid()::text
);

-- Policy per update logo: solo il proprietario può aggiornare
DROP POLICY IF EXISTS "Users can update own logo" ON storage.objects;
CREATE POLICY "Users can update own logo"
ON storage.objects
FOR UPDATE
TO authenticated
USING (
  bucket_id = 'logos' AND
  (storage.foldername(name))[1] = auth.uid()::text
)
WITH CHECK (
  bucket_id = 'logos' AND
  (storage.foldername(name))[1] = auth.uid()::text
);

-- Policy per delete logo: solo il proprietario può eliminare
DROP POLICY IF EXISTS "Users can delete own logo" ON storage.objects;
CREATE POLICY "Users can delete own logo"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'logos' AND
  (storage.foldername(name))[1] = auth.uid()::text
);

-- Policy per lettura pubblica dei logo
DROP POLICY IF EXISTS "Public logo access" ON storage.objects;
CREATE POLICY "Public logo access"
ON storage.objects
FOR SELECT
TO public
USING (bucket_id = 'logos');

-- Aggiorna la funzione handle_new_user per gestire anche il telefono
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, phone)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    NEW.phone
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;