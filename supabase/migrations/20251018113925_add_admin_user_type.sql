/*
  # Add admin user type

  1. Changes
    - Add 'admin' as a valid user_type value in the profiles table check constraint
    - This allows marking users as administrators for administrative functions
  
  2. Security
    - Maintains existing RLS policies
    - Admin type is just a designation, actual permissions controlled by policies
*/

-- Drop the existing check constraint
ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_user_type_check;

-- Recreate the check constraint with 'admin' included
ALTER TABLE profiles ADD CONSTRAINT profiles_user_type_check 
  CHECK (
    user_type IS NULL OR 
    user_type IN (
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
      'altro',
      'admin'
    )
  );
