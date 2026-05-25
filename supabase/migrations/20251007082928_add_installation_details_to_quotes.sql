/*
  # Aggiunta campo installation_details alla tabella quotes
  
  1. Modifiche
    - Aggiunge il campo `installation_details` di tipo jsonb alla tabella `quotes`
    - Questo campo conterrà un array di oggetti con dettagli su materiali e manodopera
  
  2. Struttura dati
    - Ogni elemento avrà: id, category, description, quantity, unit, unitPrice
    - Categorie: Moduli, Inverter, Strutture, Batterie, Cavi/Quadri, Manodopera, Altro
*/

-- Aggiungi il campo installation_details se non esiste
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'quotes' AND column_name = 'installation_details'
  ) THEN
    ALTER TABLE quotes ADD COLUMN installation_details jsonb DEFAULT '[]'::jsonb;
  END IF;
END $$;