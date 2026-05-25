/*
  # Creazione tabella Clienti

  ## Descrizione
  Questo migration crea il sistema per la gestione dei clienti separati dai preventivi.
  Ogni cliente può avere più preventivi/analisi associate.

  ## 1. Nuova Tabella

  ### `customers`
  Tabella clienti
  - `id` (uuid, primary key) - ID univoco cliente
  - `user_id` (uuid, foreign key) - Professionista/azienda proprietaria del cliente
  - `name` (text) - Nome completo del cliente
  - `email` (text, optional) - Email del cliente
  - `phone` (text, optional) - Telefono del cliente
  - `vat_number` (text, optional) - Partita IVA o Codice Fiscale
  - `address` (text, optional) - Indirizzo completo
  - `city` (text, optional) - Città
  - `postal_code` (text, optional) - CAP
  - `province` (text, optional) - Provincia
  - `notes` (text, optional) - Note aggiuntive
  - `created_at` (timestamptz) - Data creazione
  - `updated_at` (timestamptz) - Data ultimo aggiornamento

  ## 2. Modifica Tabella Quotes
  
  ### Aggiunta campi a `quotes`
  - `customer_id` (uuid, foreign key) - Collegamento al cliente
  - Mantenimento `customer_name` per retrocompatibilità

  ## 3. Sicurezza (RLS)

  ### Policies per `customers`
  - Gli utenti possono vedere solo i propri clienti
  - Gli utenti possono creare nuovi clienti
  - Gli utenti possono modificare i propri clienti
  - Gli utenti possono eliminare i propri clienti

  ## 4. Indici
  - Indice su customers.user_id per query veloci
  - Indice su customers.name per ricerche
  - Indice su quotes.customer_id per join veloci
*/

-- Tabella customers
CREATE TABLE IF NOT EXISTS customers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  name text NOT NULL,
  email text,
  phone text,
  vat_number text,
  address text,
  city text,
  postal_code text,
  province text,
  notes text,
  created_at timestamptz DEFAULT now() NOT NULL,
  updated_at timestamptz DEFAULT now() NOT NULL
);

-- Aggiungi customer_id alla tabella quotes se non esiste
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'quotes' AND column_name = 'customer_id'
  ) THEN
    ALTER TABLE quotes ADD COLUMN customer_id uuid REFERENCES customers(id) ON DELETE SET NULL;
  END IF;
END $$;

-- Indici per performance
CREATE INDEX IF NOT EXISTS idx_customers_user_id ON customers(user_id);
CREATE INDEX IF NOT EXISTS idx_customers_name ON customers(name);
CREATE INDEX IF NOT EXISTS idx_customers_created_at ON customers(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_quotes_customer_id ON quotes(customer_id);

-- Trigger per updated_at su customers
DROP TRIGGER IF EXISTS update_customers_updated_at ON customers;
CREATE TRIGGER update_customers_updated_at
  BEFORE UPDATE ON customers
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- RLS POLICIES
-- ============================================

-- Abilita RLS sulla tabella customers
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;

-- Gli utenti possono vedere i propri clienti
CREATE POLICY "Users can view own customers"
  ON customers
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- Gli utenti possono creare clienti
CREATE POLICY "Users can create own customers"
  ON customers
  FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

-- Gli utenti possono aggiornare i propri clienti
CREATE POLICY "Users can update own customers"
  ON customers
  FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Gli utenti possono eliminare i propri clienti
CREATE POLICY "Users can delete own customers"
  ON customers
  FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());
