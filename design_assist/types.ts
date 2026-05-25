export interface ModuleData {
  make: string;
  model: string;
  Pmpp_W: number;
  Vmpp_V: number;
  Impp_A: number;
  Voc_V: number;
  Isc_A: number;
  gamma_Vmp_perC: number;
  gamma_Voc_perC: number;
  quantity: number;
}

export interface InverterData {
  id: string;
  make: string;
  model: string;
  n_mppt: number;
  inputs_per_mppt: number;
  Vmp_min_V: number;
  Vmp_max_V: number;
  Vdc_max_V: number;
  Iin_max_A_per_mppt: number;
  Pac_nom_W: number;
  hybrid: boolean;
  Vbatt_min_V?: number;
  Vbatt_max_V?: number;
  Ibatt_max_A?: number;
  Pbatt_max_W?: number;
}

export type BatteryCoupling = 'DC-HV' | 'DC-LV' | 'AC-coupled';

export interface BatteryData {
  present: boolean;
  coupling: BatteryCoupling;
  make?: string;
  model?: string;
  capacity_kWh: number;
  V_nom_V: number;
  V_min_V: number;
  V_max_V: number;
  I_charge_max_A: number;
  I_discharge_max_A: number;
  DOD_percent: number;
  efficiency_roundtrip_percent: number;
  communication?: string;
}

export type CablePosing = 'aria' | 'canale' | 'interrata';

export interface CableSegmentInput {
  id: string;
  name: string;
  from: string;
  to: string;
  length_m: number;
  cable_type: string;
  posing: CablePosing;
  cables_in_conduit: number;
}

export interface SiteData {
  Tmin_C: number;
  Tmax_C: number;
  location?: string;
}

export interface SectionAData {
  modules: ModuleData;
  inverters: InverterData[];
  batteries: BatteryData[];
}

export interface SectionBData {
  cable_segments: CableSegmentInput[];
}

export interface SectionCData {
  site: SiteData;
  dc_ac_ratio_target?: number;
  voc_margin_percent?: number;
}

export interface PanelInverterVerification {
  inverter_id: string;
  inverter_name: string;
  compatible: boolean;
  issues: string[];
  details: {
    total_modules: number;
    strings_per_mppt: Array<{
      mppt_id: number;
      Ns: number;
      Np: number;
      Vmp_string_V: number;
      Voc_string_V: number;
      Istring_A: number;
      within_vmp_range: boolean;
      within_voc_limit: boolean;
      within_current_limit: boolean;
    }>;
    total_power_dc_W: number;
    total_power_ac_W: number;
    dc_ac_ratio: number;
  };
}

export interface InverterBatteryVerification {
  inverter_id: string;
  battery_index: number;
  compatible: boolean;
  issues: string[];
  details: {
    battery_voltage_V: number;
    within_voltage_range: boolean;
    battery_current_A: number;
    within_current_limit: boolean;
    battery_power_W: number;
    within_power_limit: boolean;
  };
}

export interface CableSegmentVerification {
  segment_id: string;
  segment_name: string;
  valid: boolean;
  issues: string[];
  warnings: string[];
  details: {
    length_m: number;
    section_mm2: number;
    I_design_A: number;
    Iz_corrected_A: number;
    current_ok: boolean;
    deltaV_percent: number;
    deltaV_max_percent: number;
    voltage_drop_ok: boolean;
    cable_type: string;
    posing: CablePosing;
  };
}

export interface SectionDResults {
  panel_inverter_verifications: PanelInverterVerification[];
  inverter_battery_verifications: InverterBatteryVerification[];
  cable_verifications: CableSegmentVerification[];
  global_summary: {
    total_panels: number;
    total_power_modules_W: number;
    total_inverters: number;
    total_power_inverters_W: number;
    total_batteries: number;
    total_capacity_batteries_kWh: number;
    all_verifications_passed: boolean;
  };
}

export type NodeType =
  | 'pv_string'
  | 'combiner'
  | 'spd'
  | 'dc_disconnect'
  | 'inverter'
  | 'battery'
  | 'battery_disconnect'
  | 'ac_breaker'
  | 'main_panel'
  | 'grid';

export interface DiagramNode {
  id: string;
  type: NodeType;
  label: string;
  meta?: {
    [key: string]: any;
  };
}

export interface DiagramEdge {
  from: string;
  to: string;
  meta?: {
    [key: string]: any;
  };
}

export interface DiagramLegend {
  notes: string[];
}

export interface Diagram {
  nodes: DiagramNode[];
  edges: DiagramEdge[];
  legend: DiagramLegend;
}

export interface DesignAssistData {
  sectionA: SectionAData;
  sectionB: SectionBData;
  sectionC: SectionCData;
  sectionD?: SectionDResults;
  diagram?: Diagram;
}

export interface DesignAssist {
  id: string;
  project_id: string;
  user_id: string;
  version: string;
  data: DesignAssistData;
  created_at: string;
  updated_at: string;
}

export type SystemType = 'DC' | 'AC_1PH' | 'AC_3PH';

export interface MPPTProposal {
  Ns: number;
  Np: number;
  Pdc_W: number;
  Vmp_string_Tmax_V: number;
  Voc_string_Tmin_V: number;
  Voc_margin_V: number;
  Istring_mpp_A: number;
  Istring_sc_A: number;
  Iin_total_A: number;
  dc_ac_ratio: number;
  clipping_estimate_percent: number;
  needs_combiner: boolean;
  needs_string_fuses: boolean;
  fuse_rating_A?: number;
  warnings: string[];
  score: number;
}

export interface MPPTResults {
  mppt_id: number;
  proposals: MPPTProposal[];
  selected_index: number;
}

export interface DesignAssistInputs {
  module: ModuleData;
  inverter: InverterData;
  battery: BatteryData;
  site: SiteData;
  targets: {
    total_panels: number;
    dc_ac_ratio: number;
    voc_margin: number;
    top_k: number;
  };
}

export interface DesignAssistResults {
  mppts: MPPTResults[];
  global_dc_ac_ratio: number;
  global_warnings: string[];
}

export interface CableSegment {
  segment_id: string;
  system: SystemType;
  from_node: string;
  to_node: string;
  length_m: number;
  cable_family: string;
  section_mm2: number;
  I_design_A: number;
  I_protection_A: number;
  V_ref_V: number;
  deltaV_percent: number;
  deltaV_max_percent: number;
  Iz_corrected_A: number;
  I_required_A: number;
  margine_Iz_percent: number;
  R_ohm_per_km: number;
  X_ohm_per_km?: number;
  cos_phi?: number;
  K: {
    KT: number;
    KG: number;
    Kposa: number;
  };
  notes: string[];
  warnings: string[];
  posing: CablePosing;
  temp_ambient_C: number;
  grouping: number;
}

export interface CableSizing {
  segments: CableSegment[];
}

export interface CableInputData {
  segment_id: string;
  system: SystemType;
  from_node: string;
  to_node: string;
  length_m: number;
  posing: CablePosing;
  temp_ambient_C: number;
  grouping: number;
  deltaV_max_percent: number;
  V_ref: number;
  I_design: number;
  I_protection?: number;
}

export interface CableData {
  family: string;
  sections_mm2: number[];
  Iz_base: Record<number, Record<CablePosing, number>>;
  rho_ohm_mm2_per_m: number;
  temp_base_C: number;
}

export interface KFactors {
  KT: Record<number, number>;
  KG: Record<number, number>;
  Kposa: Record<CablePosing, number>;
}
