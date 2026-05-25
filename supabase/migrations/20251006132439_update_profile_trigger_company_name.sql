/*
  # Aggiornamento Trigger Profilo Utente
  
  ## Descrizione
  Aggiorna la funzione handle_new_user per usare company_name invece di full_name
  durante la creazione automatica del profilo utente.
  
  ## Modifiche
  - Aggiorna handle_new_user per inserire company_name dai metadata
  - Rimuove il campo full_name dalla creazione automatica
*/

CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, company_name, phone)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'company_name', ''),
    NEW.phone
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;