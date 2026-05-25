/*
  # Aggiunta campo user_type e rimozione description
  
  1. Modifiche
    - Rimuove il campo `description` dalla tabella `profiles`
    - Aggiunge il campo `user_type` con valori predefiniti
    - Aggiunge check constraint per validare i valori di user_type
  
  2. Valori possibili per user_type
    - Professionista tecnico: ingegnere, architetto, geometra
    - Installatore/Azienda: installatore_fv, elettricista, ditta_impianti
    - Azienda/Ente: impresa_edile, esco, pa_ente
    - Consulente/Commerciale: agente_energetico, cer_promoter
    - Privato/Altro: privato_cittadino, studente, altro
*/

-- Rimuovi il campo description se esiste
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'description'
  ) THEN
    ALTER TABLE profiles DROP COLUMN description;
  END IF;
END $$;

-- Aggiungi il campo user_type
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'user_type'
  ) THEN
    ALTER TABLE profiles ADD COLUMN user_type text;
  END IF;
END $$;

-- Aggiungi check constraint per validare user_type
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.constraint_column_usage
    WHERE constraint_name = 'profiles_user_type_check'
  ) THEN
    ALTER TABLE profiles ADD CONSTRAINT profiles_user_type_check
    CHECK (user_type IS NULL OR user_type IN (
      'ingegnere',
      'architetto',
      'geometra',
      'installatore_fv',
      'elettricista',
      'ditta_impianti',
      'impresa_edile',
      'esco',
      'pa_ente',
      'agente_energetico',
      'cer_promoter',
      'privato_cittadino',
      'studente',
      'altro'
    ));
  END IF;
END $$;