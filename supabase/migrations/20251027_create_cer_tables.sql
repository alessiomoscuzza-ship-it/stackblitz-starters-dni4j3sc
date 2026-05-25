/*
  # Create CER (Comunità Energetiche Rinnovabili) Tables

  1. New Tables
    - `cer_projects`
      - `id` (uuid, primary key)
      - `user_id` (uuid, foreign key to auth.users)
      - `context` (jsonb) - Nome CER, cabina primaria, zona, compliance, incentivi
      - `plants` (jsonb) - Array di impianti FV con tutte le caratteristiche
      - `members` (jsonb) - Array di membri (consumatori/prosumer/produttori)
      - `incentives` (jsonb) - TP, ARERA, Pz, orizzonte, cap imprese
      - `distribution_mode` (text) - Modalità riparto incentivi
      - `pz_mode` (text) - Modalità distribuzione Pz
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Security
    - Enable RLS on `cer_projects` table
    - Add policies for authenticated users to manage their own CER projects
*/

CREATE TABLE IF NOT EXISTS cer_projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  context jsonb NOT NULL DEFAULT '{}',
  plants jsonb DEFAULT '[]',
  members jsonb DEFAULT '[]',
  incentives jsonb NOT NULL DEFAULT '{}',
  distribution_mode text NOT NULL DEFAULT 'proporzionale_consumi',
  pz_mode text NOT NULL DEFAULT 'pz_cer',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE cer_projects ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own CER projects"
  ON cer_projects
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own CER projects"
  ON cer_projects
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own CER projects"
  ON cer_projects
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own CER projects"
  ON cer_projects
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all CER projects"
  ON cer_projects
  FOR SELECT
  TO authenticated
  USING (
    (auth.jwt()->>'app_metadata')::jsonb->>'user_type' = 'admin'
  );

CREATE INDEX IF NOT EXISTS idx_cer_projects_user_id ON cer_projects(user_id);
CREATE INDEX IF NOT EXISTS idx_cer_projects_created_at ON cer_projects(created_at DESC);
