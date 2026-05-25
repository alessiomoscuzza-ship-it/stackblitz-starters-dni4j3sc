/*
  # Espansione checklist sopralluogo con campi dettagliati

  1. Modifiche alla tabella `site_survey_checklist`
    - Aggiunge campi per informazioni generali dettagliate (GPS, indirizzo, foto, firme)
    - Aggiunge campi per accesso e logistica (veicoli, deposito, ponteggi, cavi)
    - Aggiunge campi dettagliati tetto (travi, portanza, impermeabilizzazione, linea vita)
    - Aggiunge campi per tetto piano (tipo, portanza, parapetto, drenaggio)
    - Aggiunge campi per area utile e configurazione (azimut, uniformità, ostacoli)
    - Aggiunge campi per ombreggiamento dettagliato (foto 360°, misurazioni, ottimizzatori)
    - Aggiunge campi per posizione inverter e quadro elettrico
    - Aggiunge campi per alimentazione e contatore
    - Aggiunge campi per nodo equipotenziale e SPD
    - Aggiunge campi per batterie e carichi speciali
    - Aggiunge campi per documentazione e vincoli
    - Aggiunge campi per rischi e DPI
    - Aggiunge campi per preferenze estetiche e pianificazione
    - Aggiunge campo per status (draft/completed/blocked)
    - Aggiunge campo per problemi bloccanti

  2. Note
    - Tutti i nuovi campi sono nullable per retrocompatibilità
    - I campi boolean hanno valori di default appropriati dove necessario
    - Le foto sono gestite come array JSONB
*/

-- Aggiungi status alla checklist
ALTER TABLE site_survey_checklist 
ADD COLUMN IF NOT EXISTS status text DEFAULT 'draft' CHECK (status IN ('draft', 'completed', 'blocked'));

-- Informazioni generali dettagliate
ALTER TABLE site_survey_checklist 
ADD COLUMN IF NOT EXISTS technician_name text,
ADD COLUMN IF NOT EXISTS technician_signature text,
ADD COLUMN IF NOT EXISTS client_name text,
ADD COLUMN IF NOT EXISTS client_signature text,
ADD COLUMN IF NOT EXISTS gps_latitude numeric,
ADD COLUMN IF NOT EXISTS gps_longitude numeric,
ADD COLUMN IF NOT EXISTS site_address text,
ADD COLUMN IF NOT EXISTS context_photos jsonb DEFAULT '[]';

-- Accesso e logistica
ALTER TABLE site_survey_checklist 
ADD COLUMN IF NOT EXISTS vehicle_access text,
ADD COLUMN IF NOT EXISTS vehicle_access_critical boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS storage_space_sqm numeric,
ADD COLUMN IF NOT EXISTS storage_photos jsonb DEFAULT '[]',
ADD COLUMN IF NOT EXISTS scaffolding_needed boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS scaffolding_type text,
ADD COLUMN IF NOT EXISTS scaffolding_heights text,
ADD COLUMN IF NOT EXISTS distance_panel_to_ground numeric,
ADD COLUMN IF NOT EXISTS cable_obstacles text;

-- Dettagli tetto a falda
ALTER TABLE site_survey_checklist 
ADD COLUMN IF NOT EXISTS roof_slope numeric,
ADD COLUMN IF NOT EXISTS roof_condition_ok boolean DEFAULT true,
ADD COLUMN IF NOT EXISTS roof_photos jsonb DEFAULT '[]',
ADD COLUMN IF NOT EXISTS beams_visible boolean,
ADD COLUMN IF NOT EXISTS beam_spacing text,
ADD COLUMN IF NOT EXISTS load_capacity_documented boolean,
ADD COLUMN IF NOT EXISTS load_capacity_critical boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS waterproofing_recent boolean,
ADD COLUMN IF NOT EXISTS waterproofing_year integer,
ADD COLUMN IF NOT EXISTS lifeline_present boolean,
ADD COLUMN IF NOT EXISTS lifeline_photos jsonb DEFAULT '[]';

-- Tetto piano
ALTER TABLE site_survey_checklist 
ADD COLUMN IF NOT EXISTS flat_roof_type text,
ADD COLUMN IF NOT EXISTS flat_roof_load_capacity numeric,
ADD COLUMN IF NOT EXISTS flat_roof_load_documented boolean,
ADD COLUMN IF NOT EXISTS flat_roof_critical boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS parapet_height numeric,
ADD COLUMN IF NOT EXISTS drainage_ok boolean DEFAULT true,
ADD COLUMN IF NOT EXISTS drainage_photos jsonb DEFAULT '[]';

-- Area utile e configurazione
ALTER TABLE site_survey_checklist 
ADD COLUMN IF NOT EXISTS usable_area_sqm numeric,
ADD COLUMN IF NOT EXISTS azimuth numeric,
ADD COLUMN IF NOT EXISTS roof_uniformity text,
ADD COLUMN IF NOT EXISTS obstacles text,
ADD COLUMN IF NOT EXISTS obstacles_distances text,
ADD COLUMN IF NOT EXISTS obstacles_photos jsonb DEFAULT '[]',
ADD COLUMN IF NOT EXISTS preliminary_config text;

-- Ombreggiamento dettagliato
ALTER TABLE site_survey_checklist 
ADD COLUMN IF NOT EXISTS shading_obstacles text,
ADD COLUMN IF NOT EXISTS shading_360_photos jsonb DEFAULT '[]',
ADD COLUMN IF NOT EXISTS shading_measurements text,
ADD COLUMN IF NOT EXISTS optimizers_needed boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS optimizers_reason text;

-- Inverter e quadro
ALTER TABLE site_survey_checklist 
ADD COLUMN IF NOT EXISTS inverter_position text,
ADD COLUMN IF NOT EXISTS inverter_position_suitable boolean DEFAULT true,
ADD COLUMN IF NOT EXISTS inverter_position_critical boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS panel_space_for_spd boolean DEFAULT true,
ADD COLUMN IF NOT EXISTS panel_space_critical boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS cable_sections text,
ADD COLUMN IF NOT EXISTS cable_lengths text,
ADD COLUMN IF NOT EXISTS grounding_present boolean,
ADD COLUMN IF NOT EXISTS grounding_value numeric,
ADD COLUMN IF NOT EXISTS grounding_documented boolean;

-- Alimentazione
ALTER TABLE site_survey_checklist 
ADD COLUMN IF NOT EXISTS supply_type text,
ADD COLUMN IF NOT EXISTS available_power_kw numeric,
ADD COLUMN IF NOT EXISTS meter_space_available boolean DEFAULT true,
ADD COLUMN IF NOT EXISTS meter_room_accessible boolean DEFAULT true,
ADD COLUMN IF NOT EXISTS meter_room_critical boolean DEFAULT false;

-- Nodo equipotenziale e SPD
ALTER TABLE site_survey_checklist 
ADD COLUMN IF NOT EXISTS equipotential_node_present boolean,
ADD COLUMN IF NOT EXISTS equipotential_photos jsonb DEFAULT '[]',
ADD COLUMN IF NOT EXISTS equipotential_critical boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS earth_resistance numeric,
ADD COLUMN IF NOT EXISTS earth_resistance_documented boolean,
ADD COLUMN IF NOT EXISTS spd_required boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS spd_class text;

-- Batterie e carichi
ALTER TABLE site_survey_checklist 
ADD COLUMN IF NOT EXISTS battery_space_suitable boolean DEFAULT true,
ADD COLUMN IF NOT EXISTS battery_space_critical boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS special_loads text,
ADD COLUMN IF NOT EXISTS special_loads_power text,
ADD COLUMN IF NOT EXISTS data_connectivity text;

-- Documentazione
ALTER TABLE site_survey_checklist 
ADD COLUMN IF NOT EXISTS bill_acquired boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS cadastral_docs boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS access_consent boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS constraints text,
ADD COLUMN IF NOT EXISTS constraints_critical boolean DEFAULT false;

-- Rischi e DPI
ALTER TABLE site_survey_checklist 
ADD COLUMN IF NOT EXISTS particular_risks text,
ADD COLUMN IF NOT EXISTS risks_critical boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS required_ppe text,
ADD COLUMN IF NOT EXISTS installation_plan text;

-- Preferenze e pianificazione
ALTER TABLE site_survey_checklist 
ADD COLUMN IF NOT EXISTS aesthetic_preferences text,
ADD COLUMN IF NOT EXISTS color_preferences text,
ADD COLUMN IF NOT EXISTS work_date date,
ADD COLUMN IF NOT EXISTS access_timeframes text;

-- Problemi bloccanti
ALTER TABLE site_survey_checklist 
ADD COLUMN IF NOT EXISTS blocking_issues jsonb DEFAULT '[]';

-- Indice per status
CREATE INDEX IF NOT EXISTS idx_site_survey_status ON site_survey_checklist(status);
