/*
  # Fix Site Survey Boolean Fields to Allow NULL

  1. Changes
    - Modify boolean fields to allow NULL values
    - This prevents pre-selected radio buttons in the checklist
    
  2. Affected Fields
    - scaffolding_needed
    - load_capacity_critical
    - optimizers_needed
    - panel_space_for_spd
    - meter_room_accessible
    - battery_space_suitable
    - bill_acquired
    - constraints_critical
*/

-- Allow NULL values for checklist boolean fields
ALTER TABLE site_survey_checklist 
  ALTER COLUMN scaffolding_needed DROP NOT NULL,
  ALTER COLUMN load_capacity_critical DROP NOT NULL,
  ALTER COLUMN optimizers_needed DROP NOT NULL,
  ALTER COLUMN panel_space_for_spd DROP NOT NULL,
  ALTER COLUMN meter_room_accessible DROP NOT NULL,
  ALTER COLUMN battery_space_suitable DROP NOT NULL,
  ALTER COLUMN bill_acquired DROP NOT NULL,
  ALTER COLUMN constraints_critical DROP NOT NULL;
