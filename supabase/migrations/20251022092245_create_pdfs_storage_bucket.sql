/*
  # Create PDFs Storage Bucket and Policies

  ## Description
  Crea il bucket Storage 'pdfs' per memorizzare i file PDF generati e configura
  le Row Level Security policies per garantire che ogni utente possa accedere
  solo ai propri PDF.

  ## 1. Storage Bucket
  - Crea bucket 'pdfs' (privato)
  - Configura file size limits e allowed mime types

  ## 2. Security Policies
  - Users can upload own PDFs: permette agli utenti di caricare PDF nella propria cartella
  - Users can read own PDFs: permette agli utenti di leggere solo i propri PDF
  - Users can update own PDFs: permette agli utenti di aggiornare i propri PDF
  - Users can delete own PDFs: permette agli utenti di eliminare i propri PDF

  ## 3. Folder Structure
  - I PDF sono organizzati per user: {user_id}/{filename}
  - Ogni utente accede solo alla propria cartella grazie a RLS
*/

-- Crea il bucket Storage per i PDF
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'pdfs',
  'pdfs',
  false,
  10485760, -- 10MB limit
  ARRAY['application/pdf']::text[]
)
ON CONFLICT (id) DO UPDATE SET
  file_size_limit = 10485760,
  allowed_mime_types = ARRAY['application/pdf']::text[];

-- Policy: Users can upload own PDFs
DROP POLICY IF EXISTS "Users can upload own PDFs" ON storage.objects;
CREATE POLICY "Users can upload own PDFs"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'pdfs'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

-- Policy: Users can read own PDFs
DROP POLICY IF EXISTS "Users can read own PDFs" ON storage.objects;
CREATE POLICY "Users can read own PDFs"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'pdfs'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

-- Policy: Users can update own PDFs
DROP POLICY IF EXISTS "Users can update own PDFs" ON storage.objects;
CREATE POLICY "Users can update own PDFs"
ON storage.objects FOR UPDATE
TO authenticated
USING (
  bucket_id = 'pdfs'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

-- Policy: Users can delete own PDFs
DROP POLICY IF EXISTS "Users can delete own PDFs" ON storage.objects;
CREATE POLICY "Users can delete own PDFs"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'pdfs'
  AND (storage.foldername(name))[1] = auth.uid()::text
);
