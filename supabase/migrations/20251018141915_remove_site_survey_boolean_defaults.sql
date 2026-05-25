/*
  # Remove Default Values from Site Survey Boolean Fields

  1. Changes
    - Remove DEFAULT values from boolean fields that should start as NULL
    - This ensures new checklists don't have pre-selected radio buttons
    
  2. Affected Fields
    - scaffolding_needed: Remove DEFAULT false
    - load_capacity_critical: Remove DEFAULT false
    - optimizers_needed: Remove DEFAULT false
    - panel_space_for_spd: Remove DEFAULT true
    - meter_room_accessible: Remove DEFAULT true
    - battery_space_suitable: Remove DEFAULT true
    - bill_acquired: Remove DEFAULT false
    - constraints_critical: Remove DEFAULT false
*/

-- Remove default values for checklist boolean fields
ALTER TABLE site_survey_checklist 
  ALTER COLUMN scaffolding_needed DROP DEFAULT,
  ALTER COLUMN load_capacity_critical DROP DEFAULT,
  ALTER COLUMN optimizers_needed DROP DEFAULT,
  ALTER COLUMN panel_space_for_spd DROP DEFAULT,
  ALTER COLUMN meter_room_accessible DROP DEFAULT,
  ALTER COLUMN battery_space_suitable DROP DEFAULT,
  ALTER COLUMN bill_acquired DROP DEFAULT,
  ALTER COLUMN constraints_critical DROP DEFAULT;
