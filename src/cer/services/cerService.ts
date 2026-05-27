import { supabase } from '../../../services/authService';
import {
  CERProject,
  CERMember,
  CERUnit,
  CERUnitInvestor,
  CERMeterProfile,
  CERIncentiveSettings,
  CERAllocationRule,
  CERCounters,
  CERResultsHourly,
  CERResultsMemberYear,
  CERFinance,
} from '../types';

export async function createCERProject(project: Partial<CERProject>): Promise<CERProject> {
  const { data: user } = await supabase.auth.getUser();
  if (!user.user) throw new Error('User not authenticated');

  const { data, error } = await supabase
    .from('cer_project')
    .insert({
      ...project,
      owner_id: user.user.id,
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function getCERProjects(): Promise<CERProject[]> {
  const { data, error } = await supabase
    .from('cer_project')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

export async function getCERProject(id: string): Promise<CERProject> {
  const { data, error } = await supabase
    .from('cer_project')
    .select('*')
    .eq('id', id)
    .single();

  if (error) throw error;
  return data;
}

export async function updateCERProject(id: string, updates: Partial<CERProject>): Promise<CERProject> {
  const { data, error } = await supabase
    .from('cer_project')
    .update(updates)
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function deleteCERProject(id: string): Promise<void> {
  const { error } = await supabase
    .from('cer_project')
    .delete()
    .eq('id', id);

  if (error) throw error;
}

export async function getCERMembers(projectId: string): Promise<CERMember[]> {
  const { data, error } = await supabase
    .from('cer_member')
    .select('*')
    .eq('project_id', projectId)
    .order('created_at');

  if (error) throw error;
  return data || [];
}

export async function createCERMember(member: Partial<CERMember>): Promise<CERMember> {
  const { data, error } = await supabase
    .from('cer_member')
    .insert(member)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function updateCERMember(id: string, updates: Partial<CERMember>): Promise<CERMember> {
  const { data, error } = await supabase
    .from('cer_member')
    .update(updates)
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function deleteCERMember(id: string): Promise<void> {
  const { error } = await supabase
    .from('cer_member')
    .delete()
    .eq('id', id);

  if (error) throw error;
}

export async function getCERUnits(projectId: string): Promise<CERUnit[]> {
  const { data, error } = await supabase
    .from('cer_unit')
    .select('*')
    .eq('project_id', projectId)
    .order('created_at');

  if (error) throw error;
  return data || [];
}

export async function createCERUnit(unit: Partial<CERUnit>): Promise<CERUnit> {
  const { data, error } = await supabase
    .from('cer_unit')
    .insert(unit)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function updateCERUnit(id: string, updates: Partial<CERUnit>): Promise<CERUnit> {
  const { data, error } = await supabase
    .from('cer_unit')
    .update(updates)
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function deleteCERUnit(id: string): Promise<void> {
  const { error } = await supabase
    .from('cer_unit')
    .delete()
    .eq('id', id);

  if (error) throw error;
}

export async function saveMeterProfiles(profiles: Partial<CERMeterProfile>[]): Promise<void> {
  const { error } = await supabase
    .from('cer_meter_profile')
    .upsert(profiles);

  if (error) throw error;
}

export async function getMeterProfiles(
  projectId: string,
  entityType?: 'unit' | 'member',
  entityId?: string
): Promise<CERMeterProfile[]> {
  const allProfiles: CERMeterProfile[] = [];
  const pageSize = 1000;
  let page = 0;
  let hasMore = true;

  while (hasMore) {
    let query = supabase
      .from('cer_meter_profile')
      .select('*', { count: 'exact' })
      .eq('project_id', projectId);

    if (entityType) {
      query = query.eq('entity_type', entityType);
    }

    if (entityId) {
      query = query.eq('entity_id', entityId);
    }

    const start = page * pageSize;
    const end = start + pageSize - 1;

    query = query.order('hour_index').range(start, end);

    const { data, error, count } = await query;

    if (error) throw error;

    if (data && data.length > 0) {
      allProfiles.push(...data);
      page++;
      hasMore = data.length === pageSize && (count ? allProfiles.length < count : true);
    } else {
      hasMore = false;
    }
  }

  console.log(`📥 Caricati ${allProfiles.length} record di profili dal DB`);
  return allProfiles;
}

export async function saveIncentiveSettings(settings: CERIncentiveSettings): Promise<void> {
  const { error } = await supabase
    .from('cer_incentive_settings')
    .upsert(settings);

  if (error) throw error;
}

export async function getIncentiveSettings(projectId: string): Promise<CERIncentiveSettings | null> {
  const { data, error } = await supabase
    .from('cer_incentive_settings')
    .select('*')
    .eq('project_id', projectId)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function saveAllocationRule(rule: Partial<CERAllocationRule>): Promise<CERAllocationRule> {
  const { data, error } = await supabase
    .from('cer_allocation_rule')
    .upsert(rule)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function getAllocationRule(projectId: string): Promise<CERAllocationRule | null> {
  const { data, error } = await supabase
    .from('cer_allocation_rule')
    .select('*')
    .eq('project_id', projectId)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function saveCounters(counters: CERCounters): Promise<void> {
  const { error } = await supabase
    .from('cer_counters')
    .upsert(counters);

  if (error) throw error;
}

export async function getCounters(projectId: string): Promise<CERCounters | null> {
  const { data, error } = await supabase
    .from('cer_counters')
    .select('*')
    .eq('project_id', projectId)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function saveHourlyResults(results: CERResultsHourly[]): Promise<void> {
  const batchSize = 1000;
  for (let i = 0; i < results.length; i += batchSize) {
    const batch = results.slice(i, i + batchSize);
    const { error } = await supabase
      .from('cer_results_hourly')
      .upsert(batch);

    if (error) throw error;
  }
}

export async function getHourlyResults(projectId: string): Promise<CERResultsHourly[]> {
  const allResults: CERResultsHourly[] = [];
  const pageSize = 1000;
  let page = 0;
  let hasMore = true;

  while (hasMore) {
    const start = page * pageSize;
    const end = start + pageSize - 1;

    const { data, error } = await supabase
      .from('cer_results_hourly')
      .select('*', { count: 'exact' })
      .eq('project_id', projectId)
      .order('hour_index')
      .range(start, end);

    if (error) throw error;

    if (data && data.length > 0) {
      allResults.push(...data);
      page++;
      hasMore = data.length === pageSize;
    } else {
      hasMore = false;
    }
  }

  console.log(`📥 Caricati ${allResults.length} record di risultati orari dal DB`);
  return allResults;
}

export async function saveMemberResults(results: CERResultsMemberYear[]): Promise<void> {
  const { error } = await supabase
    .from('cer_results_member_year')
    .upsert(results);

  if (error) throw error;
}

export async function getMemberResults(projectId: string, year?: number): Promise<CERResultsMemberYear[]> {
  let query = supabase
    .from('cer_results_member_year')
    .select('*')
    .eq('project_id', projectId);

  if (year) {
    query = query.eq('year', year);
  }

  const { data, error } = await query;

  if (error) throw error;
  return data || [];
}

export async function saveFinance(finance: CERFinance): Promise<void> {
  const { error } = await supabase
    .from('cer_finance')
    .upsert(finance);

  if (error) throw error;
}

export interface CERFinancialKPIPatch {
  project_id: string;
  kpi_npv_eur: number;
  kpi_irr_pct: number | null;
  kpi_payback_years: number | null;
  kpi_computed_at: string;
}

export async function saveFinancialKPIs(patch: CERFinancialKPIPatch): Promise<void> {
  const { error } = await supabase
    .from('cer_finance')
    .update({
      kpi_npv_eur: patch.kpi_npv_eur,
      kpi_irr_pct: patch.kpi_irr_pct,
      kpi_payback_years: patch.kpi_payback_years,
      kpi_computed_at: patch.kpi_computed_at,
    })
    .eq('project_id', patch.project_id);

  if (error) throw error;
}

export async function getFinance(projectId: string): Promise<CERFinance | null> {
  const { data, error } = await supabase
    .from('cer_finance')
    .select('*')
    .eq('project_id', projectId)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function saveUnitInvestors(unitId: string, investors: Partial<CERUnitInvestor>[]): Promise<void> {
  await supabase
    .from('cer_unit_investors')
    .delete()
    .eq('unit_id', unitId);

  if (investors.length > 0) {
    const investorsToInsert = investors.map(inv => ({
      ...inv,
      unit_id: unitId,
    }));

    const { error } = await supabase
      .from('cer_unit_investors')
      .insert(investorsToInsert);

    if (error) throw error;
  }
}

export async function getUnitInvestors(unitId: string): Promise<CERUnitInvestor[]> {
  const { data, error } = await supabase
    .from('cer_unit_investors')
    .select('*')
    .eq('unit_id', unitId)
    .order('investment_share', { ascending: false });

  if (error) throw error;
  return data || [];
}

export async function getAllUnitsWithInvestors(projectId: string): Promise<any[]> {
  const { data: units, error: unitsError } = await supabase
    .from('cer_unit')
    .select('*')
    .eq('project_id', projectId);

  if (unitsError) throw unitsError;

  const unitsWithInvestors = await Promise.all(
    (units || []).map(async (unit) => {
      const investors = await getUnitInvestors(unit.id);
      return { ...unit, investors };
    })
  );

  return unitsWithInvestors;
}
