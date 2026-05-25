/*
  # Remove CER Tables

  1. Changes
    - Drop `cer_projects` table and all related policies
    - Remove all indexes
  
  2. Reason
    - CER functionality was added but is not currently used
    - Removing to simplify database schema
*/

DROP TABLE IF EXISTS cer_projects CASCADE;