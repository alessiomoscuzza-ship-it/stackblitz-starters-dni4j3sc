/*
  # Sistema Gestione Preventivi FV
  
  ## Descrizione
  Questo migration crea il sistema completo per la gestione dei preventivi fotovoltaici
  con supporto multi-utente, autenticazione e condivisione.
  
  ## 1. Nuove Tabelle
  
  ### `profiles`
  Tabella profili utente collegata a auth.users
  - `id` (uuid, primary key) - Collegato a auth.users.id
  - `email` (text) - Email dell'utente
  - `full_name` (text) - Nome completo
  - `company_name` (text, optional) - Nome azienda
  - `vat_number` (text, optional) - Partita IVA
  - `created_at` (timestamptz) - Data creazione profilo
  - `updated_at` (timestamptz) - Data ultimo aggiornamento
  
  ### `quotes`
  Tabella preventivi
  - `id` (uuid, primary key) - ID univoco preventivo
  - `user_id` (uuid, foreign key) - Proprietario del preventivo
  - `title` (text) - Titolo/nome preventivo
  - `customer_name` (text) - Nome cliente
  - `input_data` (jsonb) - Tutti i dati di input del preventivo
  - `result_data` (jsonb) - Risultati del calcolo
  - `status` (text) - Stato: 'draft', 'completed', 'archived'
  - `created_at` (timestamptz) - Data creazione
  - `updated_at` (timestamptz) - Data ultimo aggiornamento
  - `notes` (text, optional) - Note aggiuntive
  
  ### `shared_quotes`
  Tabella per condivisione preventivi tra utenti
  - `id` (uuid, primary key)
  - `quote_id` (uuid, foreign key) - Preventivo condiviso
  - `shared_by` (uuid, foreign key) - Chi ha condiviso
  - `shared_with` (uuid, foreign key) - Con chi è condiviso
  - `can_edit` (boolean) - Permessi di modifica
  - `shared_at` (timestamptz) - Data condivisione
  
  ## 2. Sicurezza (RLS - Row Level Security)
  
  ### Policies per `profiles`
  - Gli utenti autenticati possono leggere il proprio profilo
  - Gli utenti autenticati possono aggiornare il proprio profilo
  - Il profilo viene creato automaticamente alla registrazione
  
  ### Policies per `quotes`
  - Gli utenti possono vedere solo i propri preventivi
  - Gli utenti possono creare nuovi preventivi
  - Gli utenti possono modificare i propri preventivi
  - Gli utenti possono eliminare i propri preventivi
  - Gli utenti possono vedere i preventivi condivisi con loro
  
  ### Policies per `shared_quotes`
  - Gli utenti possono vedere le condivisioni dei propri preventivi
  - Gli utenti possono creare condivisioni per i propri preventivi
  - Gli utenti possono revocare condivisioni dei propri preventivi
  
  ## 3. Indici
  - Indice su quotes.user_id per query veloci
  - Indice su quotes.status per filtraggio
  - Indice su shared_quotes per lookup rapidi
  
  ## 4. Trigger
  - Trigger per aggiornamento automatico updated_at
  - Trigger per creazione automatica profilo alla registrazione
*/

-- Estensione per UUID (se non già presente)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Tabella profiles
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text UNIQUE NOT NULL,
  full_name text,
  company_name text,
  vat_number text,
  created_at timestamptz DEFAULT now() NOT NULL,
  updated_at timestamptz DEFAULT now() NOT NULL
);

-- Tabella quotes
CREATE TABLE IF NOT EXISTS quotes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  customer_name text NOT NULL,
  input_data jsonb NOT NULL,
  result_data jsonb,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'completed', 'archived')),
  created_at timestamptz DEFAULT now() NOT NULL,
  updated_at timestamptz DEFAULT now() NOT NULL,
  notes text
);

-- Tabella shared_quotes
CREATE TABLE IF NOT EXISTS shared_quotes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  quote_id uuid NOT NULL REFERENCES quotes(id) ON DELETE CASCADE,
  shared_by uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  shared_with uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  can_edit boolean DEFAULT false NOT NULL,
  shared_at timestamptz DEFAULT now() NOT NULL,
  UNIQUE(quote_id, shared_with)
);

-- Indici per performance
CREATE INDEX IF NOT EXISTS idx_quotes_user_id ON quotes(user_id);
CREATE INDEX IF NOT EXISTS idx_quotes_status ON quotes(status);
CREATE INDEX IF NOT EXISTS idx_quotes_created_at ON quotes(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_shared_quotes_quote_id ON shared_quotes(quote_id);
CREATE INDEX IF NOT EXISTS idx_shared_quotes_shared_with ON shared_quotes(shared_with);

-- Funzione per aggiornare updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger per updated_at su profiles
DROP TRIGGER IF EXISTS update_profiles_updated_at ON profiles;
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Trigger per updated_at su quotes
DROP TRIGGER IF EXISTS update_quotes_updated_at ON quotes;
CREATE TRIGGER update_quotes_updated_at
  BEFORE UPDATE ON quotes
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Funzione per creare profilo automaticamente
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', '')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger per creazione automatica profilo
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION handle_new_user();

-- ============================================
-- RLS POLICIES
-- ============================================

-- Abilita RLS su tutte le tabelle
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE quotes ENABLE ROW LEVEL SECURITY;
ALTER TABLE shared_quotes ENABLE ROW LEVEL SECURITY;

-- ============================================
-- POLICIES PER PROFILES
-- ============================================

-- Gli utenti possono leggere il proprio profilo
CREATE POLICY "Users can view own profile"
  ON profiles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

-- Gli utenti possono aggiornare il proprio profilo
CREATE POLICY "Users can update own profile"
  ON profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Gli utenti possono vedere i profili di chi condivide preventivi con loro
CREATE POLICY "Users can view profiles of quote sharers"
  ON profiles
  FOR SELECT
  TO authenticated
  USING (
    id IN (
      SELECT shared_by FROM shared_quotes WHERE shared_with = auth.uid()
    )
  );

-- ============================================
-- POLICIES PER QUOTES
-- ============================================

-- Gli utenti possono vedere i propri preventivi
CREATE POLICY "Users can view own quotes"
  ON quotes
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- Gli utenti possono vedere i preventivi condivisi con loro
CREATE POLICY "Users can view shared quotes"
  ON quotes
  FOR SELECT
  TO authenticated
  USING (
    id IN (
      SELECT quote_id FROM shared_quotes WHERE shared_with = auth.uid()
    )
  );

-- Gli utenti possono creare preventivi
CREATE POLICY "Users can create own quotes"
  ON quotes
  FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

-- Gli utenti possono aggiornare i propri preventivi
CREATE POLICY "Users can update own quotes"
  ON quotes
  FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Gli utenti possono aggiornare preventivi condivisi con permessi edit
CREATE POLICY "Users can update shared quotes with edit permission"
  ON quotes
  FOR UPDATE
  TO authenticated
  USING (
    id IN (
      SELECT quote_id FROM shared_quotes 
      WHERE shared_with = auth.uid() AND can_edit = true
    )
  )
  WITH CHECK (
    id IN (
      SELECT quote_id FROM shared_quotes 
      WHERE shared_with = auth.uid() AND can_edit = true
    )
  );

-- Gli utenti possono eliminare i propri preventivi
CREATE POLICY "Users can delete own quotes"
  ON quotes
  FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- ============================================
-- POLICIES PER SHARED_QUOTES
-- ============================================

-- Gli utenti possono vedere le condivisioni dei propri preventivi
CREATE POLICY "Users can view own quote shares"
  ON shared_quotes
  FOR SELECT
  TO authenticated
  USING (
    shared_by = auth.uid() OR shared_with = auth.uid()
  );

-- Gli utenti possono creare condivisioni per i propri preventivi
CREATE POLICY "Users can share own quotes"
  ON shared_quotes
  FOR INSERT
  TO authenticated
  WITH CHECK (
    shared_by = auth.uid() AND
    EXISTS (SELECT 1 FROM quotes WHERE id = quote_id AND user_id = auth.uid())
  );

-- Gli utenti possono eliminare le proprie condivisioni
CREATE POLICY "Users can delete own shares"
  ON shared_quotes
  FOR DELETE
  TO authenticated
  USING (shared_by = auth.uid());