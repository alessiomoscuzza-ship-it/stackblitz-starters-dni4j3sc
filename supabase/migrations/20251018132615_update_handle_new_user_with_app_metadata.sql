/*
  # Aggiorna Trigger handle_new_user
  
  1. Modifica
    - Il trigger ora copia user_type anche in raw_app_meta_data
    - Questo previene problemi con le policy admin
    
  2. Note
    - raw_app_meta_data è usato da auth.jwt() per le policy
    - raw_user_meta_data è modificabile dall'utente
*/

CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  user_type_val text;
BEGIN
  -- Ottieni user_type dai metadati (prima da app_metadata, poi da user_metadata)
  user_type_val := COALESCE(
    NEW.raw_app_meta_data->>'user_type',
    NEW.raw_user_meta_data->>'user_type',
    'free'
  );

  -- Inserisci il profilo
  INSERT INTO public.profiles (id, email, company_name, phone, full_name, user_type)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'company_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'phone', ''),
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    user_type_val
  );
  
  -- Assicurati che user_type sia anche in raw_app_meta_data
  UPDATE auth.users
  SET raw_app_meta_data = jsonb_set(
    COALESCE(raw_app_meta_data, '{}'::jsonb),
    '{user_type}',
    to_jsonb(user_type_val)
  )
  WHERE id = NEW.id;
  
  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    RAISE LOG 'Error in handle_new_user: %', SQLERRM;
    RETURN NEW;
END;
$$;
