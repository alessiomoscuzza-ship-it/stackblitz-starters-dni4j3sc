import { supabase } from './authService';

export interface SiteSurvey {
  id: string;
  customer_id: string;
  user_id: string;
  created_at: string;
  updated_at: string;
  status: 'draft' | 'completed' | 'blocked';

  survey_date: string | null;
  technician_name: string | null;
  technician_signature: string | null;
  client_name: string | null;
  client_signature: string | null;
  gps_latitude: number | null;
  gps_longitude: number | null;
  site_address: string | null;
  context_photos: string[];

  vehicle_access: string | null;
  vehicle_access_critical: boolean;
  storage_space_sqm: number | null;
  storage_photos: string[];
  scaffolding_needed: boolean | null;
  scaffolding_type: string | null;
  scaffolding_heights: string | null;
  distance_panel_to_ground: number | null;
  cable_route: string | null;
  cable_obstacles: string | null;

  roof_type: string | null;
  roof_slope: number | null;
  roof_condition: string | null;
  roof_condition_ok: boolean;
  roof_photos: string[];
  beams_visible: boolean | null;
  beam_spacing: string | null;
  load_capacity_documented: boolean | null;
  load_capacity_critical: boolean | null;
  waterproofing_recent: boolean | null;
  waterproofing_year: number | null;
  lifeline_present: boolean | null;
  lifeline_photos: string[];

  flat_roof_type: string | null;
  flat_roof_load_capacity: number | null;
  flat_roof_load_documented: boolean | null;
  flat_roof_critical: boolean;
  parapet_height: number | null;
  drainage_ok: boolean;
  drainage_photos: string[];

  usable_area_sqm: number | null;
  azimuth: number | null;
  roof_uniformity: string | null;
  obstacles: string | null;
  obstacles_distances: string | null;
  obstacles_photos: string[];
  preliminary_config: string | null;

  shading_obstacles: string | null;
  shading_360_photos: string[];
  shading_measurements: string | null;
  optimizers_needed: boolean | null;
  optimizers_reason: string | null;

  inverter_position: string | null;
  inverter_position_suitable: boolean;
  inverter_position_critical: boolean;
  panel_space_for_spd: boolean | null;
  panel_space_critical: boolean;
  cable_sections: string | null;
  cable_lengths: string | null;
  grounding_present: boolean | null;
  grounding_value: number | null;
  grounding_documented: boolean | null;

  supply_type: string | null;
  available_power_kw: number | null;
  meter_space_available: boolean;
  meter_room_accessible: boolean | null;
  meter_room_critical: boolean;

  equipotential_node_present: boolean | null;
  equipotential_photos: string[];
  equipotential_critical: boolean;
  earth_resistance: number | null;
  earth_resistance_documented: boolean | null;
  spd_required: boolean;
  spd_class: string | null;

  battery_space_suitable: boolean | null;
  battery_space_critical: boolean;
  special_loads: string | null;
  special_loads_power: string | null;
  data_connectivity: string | null;

  bill_acquired: boolean | null;
  cadastral_docs: boolean;
  access_consent: boolean;
  constraints: string | null;
  constraints_critical: boolean | null;

  particular_risks: string | null;
  risks_critical: boolean;
  required_ppe: string | null;
  installation_plan: string | null;

  aesthetic_preferences: string | null;
  color_preferences: string | null;
  work_date: string | null;
  access_timeframes: string | null;

  general_notes: string | null;
  blocking_issues: string[] | null;
}

class SiteSurveyService {
  async getByCustomerId(customerId: string): Promise<SiteSurvey | null> {
    const { data, error } = await supabase
      .from('site_surveys')
      .select('*')
      .eq('customer_id', customerId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) throw error;
    return data;
  }

  async create(customerId: string): Promise<SiteSurvey> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');

    const { data, error } = await supabase
      .from('site_surveys')
      .insert({
        customer_id: customerId,
        user_id: user.id,
        status: 'draft',
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  async update(id: string, updates: Partial<SiteSurvey>): Promise<SiteSurvey> {
    const cleanedUpdates = this.cleanEmptyDates(updates);

    const { data, error } = await supabase
      .from('site_surveys')
      .update({
        ...cleanedUpdates,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  private cleanEmptyDates(data: any): any {
    const cleaned = { ...data };
    const dateFields = ['survey_date', 'work_date'];

    dateFields.forEach(field => {
      if (field in cleaned && cleaned[field] === '') {
        cleaned[field] = null;
      }
    });

    return cleaned;
  }

  async delete(id: string): Promise<void> {
    const { error } = await supabase
      .from('site_surveys')
      .delete()
      .eq('id', id);

    if (error) throw error;
  }

  validateRequired(survey: SiteSurvey): string[] {
    const errors: string[] = [];

    if (!survey.survey_date) errors.push('Data/ora sopralluogo');
    if (!survey.technician_name) errors.push('Nome tecnico');
    if (!survey.gps_latitude || !survey.gps_longitude) errors.push('GPS sito');
    if (!survey.site_address) errors.push('Indirizzo sito');
    if (!survey.context_photos || survey.context_photos.length === 0) errors.push('Foto panoramica');
    if (!survey.distance_panel_to_ground) errors.push('Distanza quadro-tetto');
    if (!survey.roof_type) errors.push('Tipo copertura');
    if (!survey.roof_slope) errors.push('Pendenza tetto');
    if (!survey.usable_area_sqm) errors.push('Area utile');
    if (!survey.azimuth) errors.push('Orientamento');
    if (!survey.shading_obstacles) errors.push('Ostacoli ombreggiamento');
    if (!survey.shading_360_photos || survey.shading_360_photos.length === 0) errors.push('Foto 360°');
    if (!survey.supply_type) errors.push('Tipo fornitura');
    if (!survey.available_power_kw) errors.push('Potenza disponibile');
    if (survey.spd_required && !survey.spd_class) errors.push('Classe SPD');
    if (!survey.bill_acquired) errors.push('Bolletta recente');
    if (!survey.access_consent) errors.push('Consenso accesso');
    if (!survey.required_ppe) errors.push('DPI necessari');

    return errors;
  }

  validateBlocking(survey: SiteSurvey): string[] {
    const blockingIssues: string[] = [];

    if (survey.vehicle_access_critical) {
      blockingIssues.push('Accesso mezzi critico');
    }
    if (!survey.load_capacity_documented && survey.load_capacity_critical) {
      blockingIssues.push('Portanza tetto non documentata e tetto fragile');
    }
    if (!survey.flat_roof_load_documented && survey.flat_roof_critical) {
      blockingIssues.push('Portata tetto piano sconosciuta e zavorra necessaria');
    }
    if (!survey.inverter_position_suitable && survey.inverter_position_critical) {
      blockingIssues.push('Posizione inverter inadatta');
    }
    if (!survey.panel_space_for_spd && survey.panel_space_critical) {
      blockingIssues.push('Spazio in quadro insufficiente per SPD/DI');
    }
    if (!survey.meter_room_accessible && survey.meter_room_critical) {
      blockingIssues.push('Locale contatore non accessibile');
    }
    if (!survey.equipotential_node_present && survey.equipotential_critical) {
      blockingIssues.push('Nodo equipotenziale assente');
    }
    if (!survey.battery_space_suitable && survey.battery_space_critical) {
      blockingIssues.push('Spazio batterie inadatto');
    }
    if (survey.constraints && survey.constraints_critical) {
      blockingIssues.push('Vincoli senza iter: ' + survey.constraints);
    }
    if (survey.particular_risks && survey.risks_critical) {
      blockingIssues.push('Rischi non gestiti: ' + survey.particular_risks);
    }

    return blockingIssues;
  }
}

export const siteSurveyService = new SiteSurveyService();
