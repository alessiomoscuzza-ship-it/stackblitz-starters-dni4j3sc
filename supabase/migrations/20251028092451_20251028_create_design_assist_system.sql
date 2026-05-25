/*
  # Sistema Progettazione Assistita Fotovoltaica
  
  ## Descrizione
  Questo migration crea il sistema completo per la progettazione automatica assistita
  di impianti fotovoltaici con calcolo Ns/Np, schema unifilare e dimensionamento cavi.
  
  ## 1. Nuove Tabelle
  
  ### `design_assist_projects`
  Tabella principale per progetti di progettazione assistita
  - `id` (uuid, primary key) - ID univoco progetto di design
  - `project_id` (uuid, foreign key) - Collegamento al progetto/quote principale
  - `user_id` (uuid, foreign key) - Proprietario del progetto
  - `version` (text) - Versione del progetto (es. "1.0.0")
  - `inputs` (jsonb) - Dati di input (modulo, inverter, batteria, condizioni sito)
  - `results` (jsonb, nullable) - Risultati calcolo Ns/Np per tutti gli MPPT
  - `diagram` (jsonb, nullable) - Schema unifilare (nodes/edges)
  - `cable_sizing` (jsonb, nullable) - Dimensionamento cavi e cadute di tensione
  - `status` (text) - Stato: 'draft', 'configured', 'completed'
  - `created_at` (timestamptz) - Data creazione
  - `updated_at` (timestamptz) - Data ultimo aggiornamento
  
  ## 2. Sicurezza (RLS - Row Level Security)
  
  ### Policies per `design_assist_projects`
  - Gli utenti autenticati possono vedere solo i propri progetti di design
  - Gli utenti autenticati possono creare nuovi progetti di design
  - Gli utenti autenticati possono modificare i propri progetti di design
  - Gli utenti autenticati possono eliminare i propri progetti di design
  - Gli admin possono vedere tutti i progetti di design
  
  ## 3. Indici
  - Indice su project_id per lookup veloci
  - Indice su user_id per filtraggio utente
  - Indice su status per filtraggio stato
  
  ## 4. Note Importanti
  - Questa tabella è completamente isolata dalle tabelle esistenti
  - Non modifica né impatta i calcoli o dati esistenti
  - Può essere eliminata senza conseguenze sul sistema principale
  - Supporta versionamento per future evoluzioni
*/

-- Tabella design_assist_projects
CREATE TABLE IF NOT EXISTS design_assist_projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES quotes(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  version text NOT NULL DEFAULT '1.0.0',
  inputs jsonb NOT NULL,
  results jsonb,
  diagram jsonb,
  cable_sizing jsonb,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'configured', 'completed')),
  created_at timestamptz DEFAULT now() NOT NULL,
  updated_at timestamptz DEFAULT now() NOT NULL
);

-- Indici per performance
CREATE INDEX IF NOT EXISTS idx_design_assist_project_id ON design_assist_projects(project_id);
CREATE INDEX IF NOT EXISTS idx_design_assist_user_id ON design_assist_projects(user_id);
CREATE INDEX IF NOT EXISTS idx_design_assist_status ON design_assist_projects(status);
CREATE INDEX IF NOT EXISTS idx_design_assist_created_at ON design_assist_projects(created_at DESC);

-- Trigger per updated_at
DROP TRIGGER IF EXISTS update_design_assist_projects_updated_at ON design_assist_projects;
CREATE TRIGGER update_design_assist_projects_updated_at
  BEFORE UPDATE ON design_assist_projects
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Abilita RLS
ALTER TABLE design_assist_projects ENABLE ROW LEVEL SECURITY;

-- Policy: Gli utenti possono vedere i propri progetti di design
CREATE POLICY "Users can view own design projects"
  ON design_assist_projects
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- Policy: Gli utenti possono creare progetti di design
CREATE POLICY "Users can create design projects"
  ON design_assist_projects
  FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

-- Policy: Gli utenti possono aggiornare i propri progetti di design
CREATE POLICY "Users can update own design projects"
  ON design_assist_projects
  FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Policy: Gli utenti possono eliminare i propri progetti di design
CREATE POLICY "Users can delete own design projects"
  ON design_assist_projects
  FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- Policy: Gli admin possono vedere tutti i progetti di design
CREATE POLICY "Admins can view all design projects"
  ON design_assist_projects
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.is_admin = true
    )
  );
