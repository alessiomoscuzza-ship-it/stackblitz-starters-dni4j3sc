export type CERType = 'CER' | 'GAC' | 'AID';
export type MemberType = 'consumer' | 'producer' | 'prosumer';
export type TechType = 'PV' | 'WIND' | 'HYDRO';
export type TPBand = '<200' | '200-600' | '>600';
export type AllocationMethod = 'pro_rata_load' | 'fixed_shares' | 'priority' | 'pro_rata_investment';

export interface CERProject {
  id: string;
  owner_id: string;
  name: string;
  type: CERType;
  province?: string;
  comune?: string;
  zona_mercato?: string;
  same_primary_substation: boolean;
  constituted: boolean;
  date_constitution?: string;
  service_start_year?: number;
  created_at: string;
  updated_at: string;
}

export interface CERMember {
  id: string;
  project_id: string;
  name: string;
  category: string;
  type: MemberType;
  enterprise_flag: boolean;
  is_external_client: boolean;
  esco_referente: boolean;
  esco_uni11352: boolean;
  load_profile_type?: string;
  load_subprofile?: Record<string, any>;
  annual_consumption_kwh?: number;
  created_at: string;
}

export interface CERUnit {
  id: string;
  project_id: string;
  member_id: string;
  tech: TechType;
  sections: number;
  section_index: number;
  kwp?: number;
  kw_nominal?: number;
  commissioning_date?: string;
  rid_ceduto_referente: boolean;
  is_post_2021_12_16?: boolean;
  eligible_tip?: boolean;
  po_kw: number;
  tilt?: number;
  azimuth?: number;
  latitude?: number;
  longitude?: number;
  system_losses?: number;
  shading_losses?: number;
  province?: string;
  battery_capacity_kwh?: number;
  battery_roundtrip_efficiency?: number;
  battery_enabled?: boolean;
  capital_grant_amount?: number;
  capital_grant_percentage?: number;
  created_at: string;
}

export interface CERUnitInvestor {
  id: string;
  unit_id: string;
  member_id: string;
  investment_share: number;
  investment_amount?: number;
  tax_deduction_rate?: number;
  tax_deduction_years?: number;
  created_at: string;
  updated_at: string;
}

export interface CERMeterProfile {
  id: string;
  project_id: string;
  entity_type: 'unit' | 'member';
  entity_id: string;
  year: number;
  hour_index: number;
  import_kwh: number;
  export_kwh: number;
}

export interface CERIncentiveSettings {
  project_id: string;
  tp_band?: TPBand;
  tp_base_eur_per_kwh?: number;
  zonal_corr_eur_per_kwh?: number;
  arera_return_eur_per_kwh: number;
  pz_eur_per_kwh: number;
  pnrr_eligible: boolean;
  pnrr_cap_45: boolean;
  factor_F_category: Record<string, number>;
}

export interface CERAllocationRule {
  id: string;
  project_id: string;
  method: AllocationMethod;
  payload: Record<string, any>;
  created_at: string;
}

export interface CERBillingParams {
  project_id: string;
  use_pun_trajectory: boolean;
  pun_series?: Record<string, number>;
  pz_series?: Record<string, number>;
  bill_components?: Record<string, any>;
}

export interface CERCounters {
  project_id: string;
  pct_new_capacity?: number;
  incentivable_capacity_kw?: number;
}

export interface CERResultsHourly {
  project_id: string;
  hour_index: number;
  inj_kwh: number;
  draw_kwh: number;
  ec_kwh: number;
  eacv_kwh: number;
  eaci_kwh: number;
  tp_eur: number;
  arera_eur: number;
  pz_eur: number;
}

export interface CERResultsMemberYear {
  project_id: string;
  member_id: string;
  year: number;
  ec_kwh_alloc: number;
  tp_eur_alloc: number;
  arera_eur_alloc: number;
  pz_eur_alloc: number;
  tip_reduction_po_eur: number;
  enterprise_cap_applied: boolean;
  notes?: string;
}

export interface CERFinance {
  project_id: string;
  capex_eur: number;
  grant_capex_eur: number;
  leasing: Record<string, any>;
  noleggio: Record<string, any>;
  wacc: number;
  lifetime_years: number;
  co2_factor_kg_per_kwh: number;
  opex_eur_y1?: number;
  pnrr_grant_eur?: number;
  energy_price_growth_pct?: number;
  opex_inflation_pct?: number;
  pv_degradation_pct?: number;
  residual_value_pct?: number;
  inverter_replacement_year?: number;
  inverter_replacement_cost?: number;
  pz_revenue_assignment?: 'producer' | 'investors' | 'members';
  energy_retail_price_eur_per_kwh?: number;
  kpi_npv_eur?: number;
  kpi_irr_pct?: number;
  kpi_payback_years?: number;
  kpi_computed_at?: string;
}

export interface UnitHourlyData {
  unit_id: string;
  member_id: string;
  tech: TechType;
  kwp: number;
  kw_nominal: number;
  commissioning_date: string;
  is_post_2021_12_16: boolean;
  eligible_tip: boolean;
  po_kw: number;
  tilt?: number;
  azimuth?: number;
  latitude?: number;
  longitude?: number;
  system_losses?: number;
  shading_losses?: number;
  province?: string;
  battery_capacity_kwh?: number;
  battery_roundtrip_efficiency?: number;
  battery_enabled?: boolean;
  hourly_export: number[];
  investors?: Array<{
    member_id: string;
    investment_share: number;
  }>;
}

export interface MemberHourlyData {
  member_id: string;
  name: string;
  category: string;
  type: MemberType;
  enterprise_flag: boolean;
  hourly_import: number[];
  hourly_export?: number[];
}

export interface CEREngineInput {
  project: CERProject;
  units: UnitHourlyData[];
  members: MemberHourlyData[];
  settings: CERIncentiveSettings;
  allocation: CERAllocationRule;
}

export interface CEREngineOutput {
  hourly_results: CERResultsHourly[];
  member_results: CERResultsMemberYear[];
  counters: CERCounters;
  kpis: CERKPIs;
}

export interface CERKPIs {
  total_production_kwh: number;
  total_consumption_kwh: number;
  total_ec_kwh: number;
  total_eacv_kwh: number;
  total_eaci_kwh: number;
  total_tp_eur: number;
  total_arera_eur: number;
  total_pz_eur: number;
  total_incentives_eur: number;
  self_sufficiency_pct: number;
  self_consumption_pct: number;
  co2_avoided_kg: number;
  payback_years?: number;
  irr_pct?: number;
  npv_eur?: number;
  total_member_benefit_net_eur?: number;
  total_investor_npv_eur?: number;
  weighted_irr_pct?: number;
}

export interface MemberCategory {
  id: string;
  label: string;
  allowedTypes: MemberType[];
  defaultEnterpriseFlag: boolean;
}

export const MEMBER_CATEGORIES: MemberCategory[] = [
  { id: 'domestico', label: 'Domestico (Persona Fisica)', allowedTypes: ['consumer', 'prosumer'], defaultEnterpriseFlag: false },
  { id: 'condominio', label: 'Condominio', allowedTypes: ['consumer', 'prosumer'], defaultEnterpriseFlag: false },
  { id: 'pmi', label: 'PMI (Piccola/Media Impresa)', allowedTypes: ['consumer', 'producer', 'prosumer'], defaultEnterpriseFlag: true },
  { id: 'pa_locale', label: 'PA Locale (ISTAT)', allowedTypes: ['consumer', 'prosumer'], defaultEnterpriseFlag: false },
  { id: 'ets', label: 'ETS (Ente Terzo Settore)', allowedTypes: ['consumer', 'prosumer'], defaultEnterpriseFlag: false },
  { id: 'ente_religioso', label: 'Ente Religioso', allowedTypes: ['consumer', 'prosumer'], defaultEnterpriseFlag: false },
  { id: 'associazione', label: 'Associazione', allowedTypes: ['consumer', 'prosumer'], defaultEnterpriseFlag: false },
  { id: 'ater', label: 'ATER', allowedTypes: ['consumer', 'prosumer'], defaultEnterpriseFlag: false },
  { id: 'ipab', label: 'IPAB', allowedTypes: ['consumer', 'prosumer'], defaultEnterpriseFlag: false },
  { id: 'asp', label: 'ASP', allowedTypes: ['consumer', 'prosumer'], defaultEnterpriseFlag: false },
  { id: 'consorzio_bonifica', label: 'Consorzio di Bonifica', allowedTypes: ['consumer', 'prosumer'], defaultEnterpriseFlag: false },
  { id: 'produttore_terzo', label: 'Produttore Terzo', allowedTypes: ['producer'], defaultEnterpriseFlag: true },
  { id: 'generico', label: 'Generico', allowedTypes: ['consumer', 'producer', 'prosumer'], defaultEnterpriseFlag: false },
];

export const LOAD_PROFILES = [
  { id: 'residenziale', label: 'Residenziale' },
  { id: 'condominio', label: 'Condominio' },
  { id: 'ufficio', label: 'Ufficio' },
  { id: 'scuola', label: 'Scuola' },
  { id: 'commerciale', label: 'Commerciale' },
  { id: 'industriale', label: 'Industriale' },
  { id: 'generico_profilo', label: 'Generico (con profilo)' },
  { id: 'generico_orario', label: 'Generico (con orario attività)' },
  { id: 'custom', label: 'Carica CSV/XLSX' },
];
