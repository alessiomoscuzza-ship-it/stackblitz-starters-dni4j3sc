/*
  # Aggiungi Campi Avanzati Preventivo
  
  ## Descrizione
  Questa migration estende la tabella quotes con tutti i campi necessari per un sistema
  di preventivazione professionale completo.
  
  ## 1. Campi Aggiunti
  
  ### Numerazione e Stato
  - `quote_number` (text) - Numero progressivo formato PP-YYYY-#####, editabile
  - `quote_status` (text) - Stato: 'draft', 'sent', 'accepted', 'expired'
  - `validity_days` (integer) - Giorni validità offerta (default 30)
  - `issue_date` (date) - Data emissione preventivo
  - `expiry_date` (date) - Data scadenza preventivo
  
  ### Identità Visiva
  - `custom_logo_url` (text) - URL logo custom per questo preventivo (override)
  - `show_company_logo` (boolean) - Mostra logo aziendale (default true)
  
  ### Riepilogo Impianto
  - `site_summary` (jsonb) - Box riepilogo: kWp, kW, kWh, tetto, indirizzo, coordinate
  - `show_site_summary` (boolean) - Mostra riepilogo nel PDF (default true)
  
  ### Calcoli Economici
  - `global_discount_type` (text) - Tipo sconto: 'percentage' | 'fixed'
  - `global_discount_value` (decimal) - Valore sconto globale
  - `profit_margin_percentage` (decimal) - Margine commerciale % (default 0)
  - `vat_rate` (decimal) - Aliquota IVA % (default 22)
  - `subtotal` (decimal) - Imponibile calcolato
  - `vat_amount` (decimal) - Importo IVA calcolato
  - `total_amount` (decimal) - Totale finale calcolato
  
  ### Condizioni Generali
  - `terms_and_conditions` (jsonb) - Array di clausole editabili con flag ON/OFF
  - `payment_terms` (text) - Condizioni di pagamento
  - `delivery_terms` (text) - Tempi consegna e posa
  - `warranties` (text) - Garanzie
  - `exclusions` (text) - Esclusioni
  
  ### Versioning
  - `quote_version` (integer) - Versione preventivo (default 1)
  - `parent_quote_id` (uuid) - Riferimento a preventivo padre se è una versione
  
  ### Note e Allegati
  - `internal_notes` (text) - Note interne (non stampate)
  - `customer_notes` (text) - Note per il cliente (stampate)
  - `attachments` (jsonb) - Array allegati {name, url, type}
  
  ## 2. Indici
  - Indice su quote_number per ricerca rapida
  - Indice su quote_status per filtraggio
  - Indice su issue_date per ordinamento
  
  ## 3. Funzioni
  - Funzione per generare numero preventivo progressivo
  
  ## 4. Trigger
  - Trigger per generare quote_number automatico
  - Trigger per calcolare expiry_date da validity_days
*/

-- Estensione per sequenze (se non già presente)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Funzione per generare numero preventivo
CREATE OR REPLACE FUNCTION generate_quote_number()
RETURNS TEXT AS $$
DECLARE
  current_year TEXT;
  next_number INTEGER;
  quote_num TEXT;
BEGIN
  current_year := TO_CHAR(CURRENT_DATE, 'YYYY');
  
  -- Trova l'ultimo numero dell'anno corrente
  SELECT COALESCE(MAX(
    CAST(
      SUBSTRING(quote_number FROM 'PP-' || current_year || '-(\d+)') 
      AS INTEGER
    )
  ), 0) + 1
  INTO next_number
  FROM quotes
  WHERE quote_number LIKE 'PP-' || current_year || '-%';
  
  -- Formatta il numero con padding
  quote_num := 'PP-' || current_year || '-' || LPAD(next_number::TEXT, 5, '0');
  
  RETURN quote_num;
END;
$$ LANGUAGE plpgsql;

-- Aggiungi colonne alla tabella quotes
DO $$
BEGIN
  -- Numerazione e Stato
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'quotes' AND column_name = 'quote_number') THEN
    ALTER TABLE quotes ADD COLUMN quote_number TEXT UNIQUE;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'quotes' AND column_name = 'quote_status') THEN
    ALTER TABLE quotes ADD COLUMN quote_status TEXT DEFAULT 'draft' CHECK (quote_status IN ('draft', 'sent', 'accepted', 'expired'));
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'quotes' AND column_name = 'validity_days') THEN
    ALTER TABLE quotes ADD COLUMN validity_days INTEGER DEFAULT 30;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'quotes' AND column_name = 'issue_date') THEN
    ALTER TABLE quotes ADD COLUMN issue_date DATE DEFAULT CURRENT_DATE;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'quotes' AND column_name = 'expiry_date') THEN
    ALTER TABLE quotes ADD COLUMN expiry_date DATE;
  END IF;
  
  -- Identità Visiva
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'quotes' AND column_name = 'custom_logo_url') THEN
    ALTER TABLE quotes ADD COLUMN custom_logo_url TEXT;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'quotes' AND column_name = 'show_company_logo') THEN
    ALTER TABLE quotes ADD COLUMN show_company_logo BOOLEAN DEFAULT true;
  END IF;
  
  -- Riepilogo Impianto
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'quotes' AND column_name = 'site_summary') THEN
    ALTER TABLE quotes ADD COLUMN site_summary JSONB DEFAULT '{}'::jsonb;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'quotes' AND column_name = 'show_site_summary') THEN
    ALTER TABLE quotes ADD COLUMN show_site_summary BOOLEAN DEFAULT true;
  END IF;
  
  -- Calcoli Economici
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'quotes' AND column_name = 'global_discount_type') THEN
    ALTER TABLE quotes ADD COLUMN global_discount_type TEXT DEFAULT 'percentage' CHECK (global_discount_type IN ('percentage', 'fixed'));
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'quotes' AND column_name = 'global_discount_value') THEN
    ALTER TABLE quotes ADD COLUMN global_discount_value DECIMAL(10, 2) DEFAULT 0;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'quotes' AND column_name = 'profit_margin_percentage') THEN
    ALTER TABLE quotes ADD COLUMN profit_margin_percentage DECIMAL(5, 2) DEFAULT 0;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'quotes' AND column_name = 'vat_rate') THEN
    ALTER TABLE quotes ADD COLUMN vat_rate DECIMAL(5, 2) DEFAULT 22;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'quotes' AND column_name = 'subtotal') THEN
    ALTER TABLE quotes ADD COLUMN subtotal DECIMAL(12, 2) DEFAULT 0;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'quotes' AND column_name = 'vat_amount') THEN
    ALTER TABLE quotes ADD COLUMN vat_amount DECIMAL(12, 2) DEFAULT 0;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'quotes' AND column_name = 'total_amount') THEN
    ALTER TABLE quotes ADD COLUMN total_amount DECIMAL(12, 2) DEFAULT 0;
  END IF;
  
  -- Condizioni Generali
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'quotes' AND column_name = 'terms_and_conditions') THEN
    ALTER TABLE quotes ADD COLUMN terms_and_conditions JSONB DEFAULT '[]'::jsonb;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'quotes' AND column_name = 'payment_terms') THEN
    ALTER TABLE quotes ADD COLUMN payment_terms TEXT;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'quotes' AND column_name = 'delivery_terms') THEN
    ALTER TABLE quotes ADD COLUMN delivery_terms TEXT;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'quotes' AND column_name = 'warranties') THEN
    ALTER TABLE quotes ADD COLUMN warranties TEXT;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'quotes' AND column_name = 'exclusions') THEN
    ALTER TABLE quotes ADD COLUMN exclusions TEXT;
  END IF;
  
  -- Versioning
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'quotes' AND column_name = 'quote_version') THEN
    ALTER TABLE quotes ADD COLUMN quote_version INTEGER DEFAULT 1;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'quotes' AND column_name = 'parent_quote_id') THEN
    ALTER TABLE quotes ADD COLUMN parent_quote_id UUID REFERENCES quotes(id) ON DELETE SET NULL;
  END IF;
  
  -- Note e Allegati
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'quotes' AND column_name = 'internal_notes') THEN
    ALTER TABLE quotes ADD COLUMN internal_notes TEXT;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'quotes' AND column_name = 'customer_notes') THEN
    ALTER TABLE quotes ADD COLUMN customer_notes TEXT;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'quotes' AND column_name = 'attachments') THEN
    ALTER TABLE quotes ADD COLUMN attachments JSONB DEFAULT '[]'::jsonb;
  END IF;
END $$;

-- Indici per performance
CREATE INDEX IF NOT EXISTS idx_quotes_quote_number ON quotes(quote_number);
CREATE INDEX IF NOT EXISTS idx_quotes_quote_status ON quotes(quote_status);
CREATE INDEX IF NOT EXISTS idx_quotes_issue_date ON quotes(issue_date DESC);
CREATE INDEX IF NOT EXISTS idx_quotes_parent_quote_id ON quotes(parent_quote_id);

-- Trigger per generare quote_number automatico
CREATE OR REPLACE FUNCTION set_quote_number()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.quote_number IS NULL THEN
    NEW.quote_number := generate_quote_number();
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_set_quote_number ON quotes;
CREATE TRIGGER trigger_set_quote_number
  BEFORE INSERT ON quotes
  FOR EACH ROW
  EXECUTE FUNCTION set_quote_number();

-- Trigger per calcolare expiry_date automatico
CREATE OR REPLACE FUNCTION set_expiry_date()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.expiry_date IS NULL AND NEW.issue_date IS NOT NULL AND NEW.validity_days IS NOT NULL THEN
    NEW.expiry_date := NEW.issue_date + (NEW.validity_days || ' days')::INTERVAL;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_set_expiry_date ON quotes;
CREATE TRIGGER trigger_set_expiry_date
  BEFORE INSERT OR UPDATE ON quotes
  FOR EACH ROW
  EXECUTE FUNCTION set_expiry_date();

-- Popola quote_number per preventivi esistenti
UPDATE quotes 
SET quote_number = generate_quote_number()
WHERE quote_number IS NULL;