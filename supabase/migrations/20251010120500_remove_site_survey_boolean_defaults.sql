/*
  # Remove Default Values from Site Survey Boolean Fields
  
  This migration removes DEFAULT values from boolean fields in the site_surveys table
  to allow checklist forms to start completely empty without any preselected values.
  
  ## Changes
  
  1. Remove DEFAULT false from:
     - scaffolding_needed
     - load_capacity_critical
     - optimizers_needed
     - bill_acquired
     - constraints_critical
     
  2. Remove DEFAULT true from:
     - panel_space_for_spd
     - meter_room_accessible
     - battery_space_suitable
     
  ## Impact
  
  - New site survey records will have NULL values for these fields instead of true/false
  - Existing records are not affected
  - Frontend forms will display no preselected radio buttons
*/

-- Remove defaults from boolean fields that currently default to false
ALTER TABLE site_surveys 
  ALTER COLUMN scaffolding_needed DROP DEFAULT;

ALTER TABLE site_surveys 
  ALTER COLUMN load_capacity_critical DROP DEFAULT;

ALTER TABLE site_surveys 
  ALTER COLUMN optimizers_needed DROP DEFAULT;

ALTER TABLE site_surveys 
  ALTER COLUMN bill_acquired DROP DEFAULT;

ALTER TABLE site_surveys 
  ALTER COLUMN constraints_critical DROP DEFAULT;

-- Remove defaults from boolean fields that currently default to true
ALTER TABLE site_surveys 
  ALTER COLUMN panel_space_for_spd DROP DEFAULT;

ALTER TABLE site_surveys 
  ALTER COLUMN meter_room_accessible DROP DEFAULT;

ALTER TABLE site_surveys 
  ALTER COLUMN battery_space_suitable DROP DEFAULT;
