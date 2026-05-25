/*
  # Remove Default Values from Site Surveys Boolean Fields

  1. Changes
    - Remove DEFAULT values from boolean fields in site_surveys table
    - This ensures new checklists don't have pre-selected radio buttons
    
  2. Affected Fields in site_surveys table
    - scaffolding_needed: Remove DEFAULT false
    - load_capacity_critical: Remove DEFAULT false
    - optimizers_needed: Remove DEFAULT false
    - panel_space_for_spd: Remove DEFAULT true
    - meter_room_accessible: Remove DEFAULT true
    - battery_space_suitable: Remove DEFAULT true
    - bill_acquired: Remove DEFAULT false
    - constraints_critical: Remove DEFAULT false
*/

-- Remove default values for boolean fields in site_surveys table
ALTER TABLE site_surveys 
  ALTER COLUMN scaffolding_needed DROP DEFAULT,
  ALTER COLUMN load_capacity_critical DROP DEFAULT,
  ALTER COLUMN optimizers_needed DROP DEFAULT,
  ALTER COLUMN panel_space_for_spd DROP DEFAULT,
  ALTER COLUMN meter_room_accessible DROP DEFAULT,
  ALTER COLUMN battery_space_suitable DROP DEFAULT,
  ALTER COLUMN bill_acquired DROP DEFAULT,
  ALTER COLUMN constraints_critical DROP DEFAULT;
