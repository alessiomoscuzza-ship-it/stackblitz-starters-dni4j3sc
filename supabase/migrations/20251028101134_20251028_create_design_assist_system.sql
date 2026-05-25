/*
  # Sistema di Progettazione Assistita - Schema Database

  1. Nuova Tabella
    - `design_assist`
      - `id` (uuid, primary key) - ID univoco della progettazione
      - `project_id` (uuid, foreign key) - Riferimento al progetto (quotes)
      - `user_id` (uuid, foreign key) - Proprietario della progettazione
      - `version` (text) - Versione della progettazione (es. "1.0.0")
      - `inputs` (jsonb) - Dati di input (modulo, inverter, batteria, site, targets)
      - `results` (jsonb) - Risultati per MPPT, proposte top-k, configurazione accettata
      - `diagram` (jsonb) - Schema unifilare (nodes, edges, legend)
      - `cable_sizing` (jsonb) - Risultati dimensionamento cavi per ogni tratto
      - `created_at` (timestamptz) - Data creazione
      - `updated_at` (timestamptz) - Data ultimo aggiornamento

  2. Sicurezza
    - Enable RLS su `design_assist`
    - Policy SELECT: utenti autenticati possono vedere solo le proprie progettazioni
    - Policy INSERT: utenti autenticati possono creare progettazioni per i propri progetti
    - Policy UPDATE: utenti autenticati possono aggiornare solo le proprie progettazioni
    - Policy DELETE: utenti autenticati possono eliminare solo le proprie progettazioni
    - Policy ADMIN: gli admin possono vedere tutte le progettazioni

  3. Note Importanti
    - I dati sono completamente isolati dalle tabelle esistenti
    - Nessuna modifica a quotes, customers o altre tabelle
    - Tutti i calcoli sono stateless e non impattano i flussi esistenti
    - La tabella può essere disabilitata senza side-effects
*/

-- Crea tabella design_assist
CREATE TABLE IF NOT EXISTS design_assist (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES quotes(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  version text NOT NULL DEFAULT '1.0.0',
  inputs jsonb NOT NULL DEFAULT '{}'::jsonb,
  results jsonb DEFAULT '{}'::jsonb,
  diagram jsonb DEFAULT '{}'::jsonb,
  cable_sizing jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Abilita RLS
ALTER TABLE design_assist ENABLE ROW LEVEL SECURITY;

-- Policy SELECT: utenti vedono solo le proprie progettazioni
CREATE POLICY "Users can view own design assists"
  ON design_assist FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Policy INSERT: utenti possono creare progettazioni per i propri progetti
CREATE POLICY "Users can create own design assists"
  ON design_assist FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id AND
    EXISTS (
      SELECT 1 FROM quotes
      WHERE quotes.id = project_id
      AND quotes.user_id = auth.uid()
    )
  );

-- Policy UPDATE: utenti possono aggiornare solo le proprie progettazioni
CREATE POLICY "Users can update own design assists"
  ON design_assist FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Policy DELETE: utenti possono eliminare solo le proprie progettazioni
CREATE POLICY "Users can delete own design assists"
  ON design_assist FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Policy ADMIN: admin possono vedere tutte le progettazioni
CREATE POLICY "Admins can view all design assists"
  ON design_assist FOR SELECT
  TO authenticated
  USING (
    (auth.jwt()->>'app_metadata')::jsonb->>'is_admin' = 'true'
  );

-- Indice per performance
CREATE INDEX IF NOT EXISTS idx_design_assist_project_id ON design_assist(project_id);
CREATE INDEX IF NOT EXISTS idx_design_assist_user_id ON design_assist(user_id);

-- Trigger per aggiornamento automatico updated_at
CREATE OR REPLACE FUNCTION update_design_assist_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_design_assist_timestamp
  BEFORE UPDATE ON design_assist
  FOR EACH ROW
  EXECUTE FUNCTION update_design_assist_updated_at();
