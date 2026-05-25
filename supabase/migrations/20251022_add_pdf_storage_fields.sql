/*
  # Add PDF Storage Fields to Quotes

  ## Description
  Questa migration aggiunge i campi necessari per memorizzare i PDF pre-generati
  dell'analisi tecnico-economica e del preventivo.

  ## 1. Campi Aggiunti

  ### PDF Storage
  - `analysis_pdf_url` (text) - URL del PDF analisi tecnico-economica in Supabase Storage
  - `analysis_pdf_generated_at` (timestamptz) - Timestamp generazione PDF analisi
  - `quote_pdf_url` (text) - URL del PDF preventivo in Supabase Storage
  - `quote_pdf_generated_at` (timestamptz) - Timestamp generazione PDF preventivo
  - `site_survey_pdf_url` (text) - URL del PDF checklist sopralluogo
  - `site_survey_pdf_generated_at` (timestamptz) - Timestamp generazione PDF sopralluogo

  ## 2. Storage Bucket
  - Crea bucket 'pdfs' in Supabase Storage per memorizzare i PDF
  - Policy RLS per permettere agli utenti di leggere i propri PDF

  ## 3. Security
  - RLS attivo: gli utenti possono vedere solo i PDF dei propri preventivi
*/

-- Aggiungi colonne per memorizzare URL dei PDF
DO $$
BEGIN
  -- PDF Analisi Tecnico-Economica
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'quotes' AND column_name = 'analysis_pdf_url') THEN
    ALTER TABLE quotes ADD COLUMN analysis_pdf_url TEXT;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'quotes' AND column_name = 'analysis_pdf_generated_at') THEN
    ALTER TABLE quotes ADD COLUMN analysis_pdf_generated_at TIMESTAMPTZ;
  END IF;

  -- PDF Preventivo
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'quotes' AND column_name = 'quote_pdf_url') THEN
    ALTER TABLE quotes ADD COLUMN quote_pdf_url TEXT;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'quotes' AND column_name = 'quote_pdf_generated_at') THEN
    ALTER TABLE quotes ADD COLUMN quote_pdf_generated_at TIMESTAMPTZ;
  END IF;
END $$;

-- Aggiungi colonne per PDF sopralluogo nella tabella site_surveys
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'site_surveys' AND column_name = 'pdf_url') THEN
    ALTER TABLE site_surveys ADD COLUMN pdf_url TEXT;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'site_surveys' AND column_name = 'pdf_generated_at') THEN
    ALTER TABLE site_surveys ADD COLUMN pdf_generated_at TIMESTAMPTZ;
  END IF;
END $$;

-- Indici per performance
CREATE INDEX IF NOT EXISTS idx_quotes_analysis_pdf_url ON quotes(analysis_pdf_url) WHERE analysis_pdf_url IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_quotes_quote_pdf_url ON quotes(quote_pdf_url) WHERE quote_pdf_url IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_site_surveys_pdf_url ON site_surveys(pdf_url) WHERE pdf_url IS NOT NULL;

-- Crea il bucket Storage per i PDF (se non esiste)
-- Nota: questo comando deve essere eseguito manualmente o tramite Supabase Dashboard
-- INSERT INTO storage.buckets (id, name, public)
-- VALUES ('pdfs', 'pdfs', false)
-- ON CONFLICT (id) DO NOTHING;

-- Policy RLS per Storage: gli utenti possono leggere solo i propri PDF
-- Nota: le policy Storage devono essere create tramite Supabase Dashboard
-- Policy name: "Users can read own PDFs"
-- Definition: (bucket_id = 'pdfs' AND auth.uid()::text = (storage.foldername(name))[1])
