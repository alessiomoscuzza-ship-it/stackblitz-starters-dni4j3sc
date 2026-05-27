import React, { useState } from 'react';
import { supabase } from '../../../services/authService';
import { CERProject, CERMember, CERUnit, CERIncentiveSettings, CERAllocationRule } from '../types';
import '../cer.css';
import { CERWizardStep1 } from '../components/CERWizardStep1';
import { CERWizardStep2 } from '../components/CERWizardStep2';
import { CERWizardStep3 } from '../components/CERWizardStep3';
import { CERWizardStep4 } from '../components/CERWizardStep4';
import { CERWizardStep5 } from '../components/CERWizardStep5';
import { CERWizardStep6 } from '../components/CERWizardStep6';
import { CERWizardStep7 } from '../components/CERWizardStep7';
import {
  createCERProject,
  updateCERProject,
  createCERMember,
  createCERUnit,
  saveUnitInvestors,
  saveMeterProfiles,
  saveIncentiveSettings,
  saveAllocationRule,
  saveFinance,
  saveFinancialKPIs,
  saveHourlyResults,
  saveMemberResults,
  saveCounters,
  getCERProject,
  getCERMembers,
  getCERUnits,
  getMeterProfiles,
  getIncentiveSettings,
  getAllocationRule,
  getFinance,
  getUnitInvestors,
} from '../services/cerService';
import { calculateServiceStartYear, CERCalculationEngine } from '../services/engine';
import { CERFinancialModel } from '../services/financialModel';

interface WizardData {
  project?: Partial<CERProject>;
  members: Partial<CERMember>[];
  units: Partial<CERUnit>[];
  profiles: Map<string, number[]>;
  settings?: Partial<CERIncentiveSettings>;
  allocation?: Partial<CERAllocationRule>;
  finance?: any;
}

interface CERWizardProps {
  onNavigateToDashboard: (projectId: string) => void;
  onNavigateToHome: () => void;
  editProjectId?: string;
}

export function CERWizard({ onNavigateToDashboard, onNavigateToHome, editProjectId }: CERWizardProps) {
  const [currentStep, setCurrentStep] = useState(1);
  const [wizardData, setWizardData] = useState<WizardData>({
    members: [],
    units: [],
    profiles: new Map(),
  });
  const [isCalculating, setIsCalculating] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const updateWizardData = (updates: Partial<WizardData>) => {
    setWizardData(prev => ({ ...prev, ...updates }));
  };

  React.useEffect(() => {
    if (editProjectId) {
      loadExistingProject(editProjectId);
    }
  }, [editProjectId]);

  const loadExistingProject = async (projectId: string) => {
    try {
      setIsLoading(true);

      const [project, members, units, profiles, settings, allocation, finance] = await Promise.all([
        getCERProject(projectId),
        getCERMembers(projectId),
        getCERUnits(projectId),
        getMeterProfiles(projectId),
        getIncentiveSettings(projectId),
        getAllocationRule(projectId),
        getFinance(projectId),
      ]);

      const profilesMap = new Map<string, number[]>();

      for (const member of members) {
        const key = `member_${member.id}`;
        const hourlyData = Array(8760).fill(0);
        const memberProfiles = profiles.filter(p => p.entity_type === 'member' && p.entity_id === member.id);
        memberProfiles.forEach(p => {
          if (p.hour_index > 0 && p.hour_index <= 8760) {
            hourlyData[p.hour_index - 1] = p.import_kwh;
          }
        });
        profilesMap.set(key, hourlyData);
      }

      // Load investors for each unit
      const unitsWithInvestors = await Promise.all(
        units.map(async (unit) => {
          const { data: investors } = await supabase
            .from('cer_unit_investors')
            .select('*')
            .eq('unit_id', unit.id)
            .order('investment_share', { ascending: false });
          return { ...unit, investors: investors || [] };
        })
      );

      for (const unit of unitsWithInvestors) {
        const key = `unit_${unit.id}`;
        const hourlyData = Array(8760).fill(0);
        const unitProfiles = profiles.filter(p => p.entity_type === 'unit' && p.entity_id === unit.id);
        unitProfiles.forEach(p => {
          if (p.hour_index > 0 && p.hour_index <= 8760) {
            hourlyData[p.hour_index - 1] = p.export_kwh;
          }
        });
        profilesMap.set(key, hourlyData);
      }

      const settingsConverted = settings ? {
        tp_band: settings.tp_band,
        tip_eur_mwh: settings.tp_base_eur_per_kwh * 1000,
        zonal_corr_eur_mwh: settings.zonal_corr_eur_per_kwh * 1000,
        arera_eur_mwh: settings.arera_return_eur_per_kwh * 1000,
        pz_eur_mwh: settings.pz_eur_per_kwh * 1000,
        pnrr_eligible: settings.pnrr_eligible,
        pnrr_cap_45: settings.pnrr_cap_45,
        factor_F_category: settings.factor_f_category,
      } : undefined;

      setWizardData({
        project,
        members,
        units: unitsWithInvestors,
        profiles: profilesMap,
        settings: settingsConverted,
        allocation: allocation || undefined,
        finance: finance || undefined,
      });
    } catch (error) {
      console.error('Errore nel caricamento progetto:', error);
      alert('Errore nel caricamento del progetto');
    } finally {
      setIsLoading(false);
    }
  };

  const handleNext = () => {
    if (currentStep < 7) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleFinish = async () => {
    try {
      setIsCalculating(true);

      if (!wizardData.project) {
        throw new Error('Dati progetto mancanti');
      }

      const serviceStartYear = calculateServiceStartYear(
        wizardData.project.date_constitution,
        wizardData.project.type || 'CER'
      );

      let project: CERProject;

      if (editProjectId) {
        project = await updateCERProject(editProjectId, {
          ...wizardData.project,
          service_start_year: serviceStartYear,
        });

        await supabase.from('cer_member').delete().eq('project_id', editProjectId);
        await supabase.from('cer_unit').delete().eq('project_id', editProjectId);
        await supabase.from('cer_meter_profile').delete().eq('project_id', editProjectId);
        await supabase.from('cer_results_hourly').delete().eq('project_id', editProjectId);
        await supabase.from('cer_results_member_year').delete().eq('project_id', editProjectId);
        await supabase.from('cer_counters').delete().eq('project_id', editProjectId);
      } else {
        project = await createCERProject({
          ...wizardData.project,
          service_start_year: serviceStartYear,
        });
      }

      const memberIdMap = new Map<string, string>();
      for (const member of wizardData.members) {
        const tempId = member.id;
        const savedMember = await createCERMember({
          ...member,
          project_id: project.id,
        });
        if (tempId) {
          memberIdMap.set(tempId, savedMember.id);
        }
      }

      const unitIdMap = new Map<string, string>();
      for (const unit of wizardData.units) {
        const oldMemberId = unit.member_id;
        const newMemberId = oldMemberId ? memberIdMap.get(oldMemberId) : undefined;

        if (!newMemberId) {
          console.warn('Membro non trovato per unit:', unit);
          continue;
        }

        const { investors, ...unitData } = unit;
        const tempUnitId = unit.id;
        const savedUnit = await createCERUnit({
          ...unitData,
          project_id: project.id,
          member_id: newMemberId,
        });

        if (tempUnitId) {
          unitIdMap.set(tempUnitId, savedUnit.id);
        }

        if (unit.investors && unit.investors.length > 0) {
          const mappedInvestors = unit.investors.map(inv => ({
            ...inv,
            member_id: inv.member_id ? memberIdMap.get(inv.member_id) || inv.member_id : '',
          }));

          await saveUnitInvestors(savedUnit.id, mappedInvestors);
        }
      }

      const meterProfiles: any[] = [];
      for (const [entityKey, profileData] of wizardData.profiles.entries()) {
        const parts = entityKey.split('_');
        const entityType = parts[0];
        const entityId = parts.slice(1).join('_');

        const totalProfile = profileData.reduce((sum: number, v: number) => sum + v, 0);
        console.log(`💾 Salvando profilo ${entityKey}: ${(totalProfile / 1000).toFixed(1)} MWh`);

        let finalEntityId = entityId;
        if (entityType === 'unit') {
          finalEntityId = unitIdMap.get(entityId) || entityId;
        } else if (entityType === 'member') {
          finalEntityId = memberIdMap.get(entityId) || entityId;
        }

        if (!finalEntityId) {
          console.warn(`⚠️ Skipping profile for ${entityKey} - no mapped ID found`);
          continue;
        }

        for (let h = 0; h < 8760; h++) {
          const isImport = entityType === 'member';
          meterProfiles.push({
            project_id: project.id,
            entity_type: entityType,
            entity_id: finalEntityId,
            year: serviceStartYear,
            hour_index: h + 1,
            import_kwh: isImport ? (profileData[h] || 0) : 0,
            export_kwh: isImport ? 0 : (profileData[h] || 0),
          });
        }
      }

      if (meterProfiles.length > 0) {
        console.log(`💾 Salvando ${meterProfiles.length} record di profili nel DB...`);
        await saveMeterProfiles(meterProfiles);
        console.log(`✅ Profili salvati con successo`);
      }

      console.log(`🔄 Ricaricamento profili dal DB per il calcolo...`);
      const reloadedProfiles = await getMeterProfiles(project.id);
      console.log(`✅ Ricaricati ${reloadedProfiles.length} record di profili dal DB`);

      const settingsToSave: any = wizardData.settings ? {
        project_id: project.id,
        tp_band: (wizardData.settings as any).tp_band,
        tp_base_eur_per_kwh: ((wizardData.settings as any).tip_eur_mwh || 0) / 1000,
        zonal_corr_eur_per_kwh: ((wizardData.settings as any).zonal_corr_eur_mwh || 0) / 1000,
        arera_return_eur_per_kwh: ((wizardData.settings as any).arera_eur_mwh || 0) / 1000,
        pz_eur_per_kwh: ((wizardData.settings as any).pz_eur_mwh || 0) / 1000,
        pnrr_eligible: (wizardData.settings as any).pnrr_eligible || false,
        pnrr_cap_45: (wizardData.settings as any).pnrr_cap_45 || false,
        factor_f_category: (wizardData.settings as any).factor_F_category || {},
      } : null;

      if (settingsToSave) {
        await saveIncentiveSettings(settingsToSave);
      }

      if (wizardData.allocation) {
        await saveAllocationRule({ ...wizardData.allocation, project_id: project.id });
      }

      if (wizardData.finance) {
        await saveFinance({ ...wizardData.finance, project_id: project.id });
      }

      const savedMembers = await getCERMembers(project.id);
      const savedUnits = await getCERUnits(project.id);

      const unitsWithProfiles = savedUnits.map(unit => {
        const hourlyExport = Array(8760).fill(0);
        const profile = reloadedProfiles.filter(p => p.entity_type === 'unit' && p.entity_id === unit.id);
        profile.forEach(p => {
          if (p.hour_index > 0 && p.hour_index <= 8760) {
            hourlyExport[p.hour_index - 1] = p.export_kwh;
          }
        });
        const totalExport = hourlyExport.reduce((sum, v) => sum + v, 0);
        console.log(`📊 Unit ${unit.id}: ${(totalExport / 1000).toFixed(1)} MWh produzione${unit.battery_enabled ? ' + batteria' : ''}`);
        return {
          unit_id: unit.id,
          member_id: unit.member_id,
          tech: unit.tech,
          kwp: unit.kwp,
          kw_nominal: unit.kw_nominal,
          po_kw: unit.po_kw || 0,
          commissioning_date: unit.commissioning_date,
          is_post_2021_12_16: unit.is_post_2021_12_16,
          eligible_tip: unit.eligible_tip,
          battery_enabled: unit.battery_enabled || false,
          battery_capacity_kwh: unit.battery_capacity_kwh || 0,
          battery_power_kw: unit.battery_power_kw || 0,
          battery_efficiency: unit.battery_efficiency || 0.9,
          hourly_export: hourlyExport,
        };
      });

      const membersWithProfiles = savedMembers.map(member => {
        const hourlyImport = Array(8760).fill(0);
        const profile = reloadedProfiles.filter(p => p.entity_type === 'member' && p.entity_id === member.id);
        profile.forEach(p => {
          if (p.hour_index > 0 && p.hour_index <= 8760) {
            hourlyImport[p.hour_index - 1] = p.import_kwh;
          }
        });
        const totalImport = hourlyImport.reduce((sum, v) => sum + v, 0);
        console.log(`📊 Member ${member.name}: ${(totalImport / 1000).toFixed(1)} MWh consumo`);
        return {
          member_id: member.id,
          name: member.name,
          category: member.category,
          type: member.type,
          enterprise_flag: member.enterprise_flag,
          hourly_import: hourlyImport,
        };
      });

      console.log('🔋 Units con batteria:', unitsWithProfiles.filter(u => u.battery_enabled).map(u => ({
        id: u.unit_id,
        kwp: u.kwp,
        battery: `${u.battery_capacity_kwh} kWh @ ${u.battery_power_kw} kW`
      })));

      // Ensure allocation rule has proper structure
      const allocationRule = wizardData.allocation || {
        method: 'pro_rata_load',
        payload: {},
      };
      console.log('📋 Allocation Rule:', allocationRule);

      const engine = new CERCalculationEngine({
        project,
        members: membersWithProfiles,
        units: unitsWithProfiles,
        settings: settingsToSave,
        allocation: allocationRule as any,
      });

      console.log('🎯 Engine input:', {
        project_id: project.id,
        members_count: membersWithProfiles.length,
        units_count: unitsWithProfiles.length,
        allocation_method: allocationRule.method,
      });

      const results = engine.calculate();
      console.log('📊 Results summary:', {
        hourly_count: results.hourly_results.length,
        member_results_count: results.member_results.length,
        sample_hourly: results.hourly_results.slice(0, 3),
        sample_member: results.member_results.slice(0, 2),
      });
      console.log('📊 Risultati calcolo CER:', {
        energia_condivisa_MWh: (results.counters.ec_annual_kwh / 1000).toFixed(1),
        produzione_totale_MWh: (results.counters.inj_annual_kwh / 1000).toFixed(1),
        consumo_totale_MWh: (results.counters.draw_annual_kwh / 1000).toFixed(1),
      });

      await saveHourlyResults(results.hourly_results);
      await saveMemberResults(results.member_results);
      await saveCounters(results.counters);

      if (wizardData.finance) {
        try {
          const investorsByUnit = await Promise.all(
            savedUnits.map(u => getUnitInvestors(u.id))
          );
          const allInvestors = investorsByUnit.flat();

          const financialModel = new CERFinancialModel({
            project,
            finance: { ...wizardData.finance, project_id: project.id } as any,
            settings: settingsToSave,
            yearOneHourly: results.hourly_results,
            memberYearOne: results.member_results,
            units: unitsWithProfiles as any,
            investors: allInvestors,
            members: savedMembers,
          });
          const financials = financialModel.compute();
          console.log('💰 Financial KPIs:', {
            NPV: financials.project.npv.toFixed(0),
            IRR: financials.project.irr?.toFixed(2),
            payback: financials.project.paybackYears?.toFixed(1),
            investors: financials.investors.length,
            members: financials.members.length,
          });
          await saveFinancialKPIs({
            project_id: project.id,
            kpi_npv_eur: financials.project.npv,
            kpi_irr_pct: financials.project.irr,
            kpi_payback_years: financials.project.paybackYears,
            kpi_computed_at: financials.computedAt,
          });
        } catch (finErr) {
          console.warn('Financial model run failed (non-blocking):', finErr);
        }
      }

      onNavigateToDashboard(project.id);
    } catch (error) {
      console.error('Errore nella creazione del progetto CER:', error);
      alert('Errore nella creazione del progetto CER: ' + (error as Error).message);
    } finally {
      setIsCalculating(false);
    }
  };

  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return (
          <CERWizardStep1
            data={wizardData.project}
            onUpdate={(data) => updateWizardData({ project: data })}
            onNext={handleNext}
          />
        );
      case 2:
        return (
          <CERWizardStep2
            projectId={wizardData.project?.id}
            projectData={wizardData.project}
            members={wizardData.members}
            onUpdate={(members) => updateWizardData({ members })}
            onNext={handleNext}
            onBack={handleBack}
          />
        );
      case 3:
        return (
          <CERWizardStep3
            projectId={wizardData.project?.id}
            projectData={wizardData.project}
            members={wizardData.members}
            units={wizardData.units}
            onUpdate={(units) => updateWizardData({ units })}
            onNext={handleNext}
            onBack={handleBack}
          />
        );
      case 4:
        return (
          <CERWizardStep4
            projectId={wizardData.project?.id}
            projectData={wizardData.project}
            members={wizardData.members}
            units={wizardData.units}
            profiles={wizardData.profiles}
            onUpdate={(profiles) => updateWizardData({ profiles })}
            onNext={handleNext}
            onBack={handleBack}
          />
        );
      case 5:
        return (
          <CERWizardStep5
            projectData={wizardData.project}
            settings={wizardData.settings}
            onUpdate={(settings) => updateWizardData({ settings })}
            onNext={handleNext}
            onBack={handleBack}
          />
        );
      case 6:
        return (
          <CERWizardStep6
            members={wizardData.members}
            allocation={wizardData.allocation}
            onUpdate={(allocation) => updateWizardData({ allocation })}
            onNext={handleNext}
            onBack={handleBack}
          />
        );
      case 7:
        return (
          <CERWizardStep7
            projectData={wizardData.project}
            units={wizardData.units}
            members={wizardData.members}
            settings={wizardData.settings}
            finance={wizardData.finance}
            onUpdate={(finance) => updateWizardData({ finance })}
            onFinish={handleFinish}
            onBack={handleBack}
            isCalculating={isCalculating}
          />
        );
      default:
        return null;
    }
  };

  if (isLoading) {
    return (
      <div className="loading-container" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh' }}>
        <div className="loading">Caricamento progetto...</div>
      </div>
    );
  }

  return (
    <div className="cer-wizard">
      <div className="cer-wizard-header">
        <div className="wizard-header-top">
          <button onClick={onNavigateToHome} className="btn-back">
            ← Torna alla Dashboard
          </button>
          <h1>{editProjectId ? 'Modifica Progetto CER' : 'Nuovo Progetto CER'}</h1>
        </div>
        <div className="cer-wizard-progress">
          <div className="progress-steps">
            {[1, 2, 3, 4, 5, 6, 7].map((step) => (
              <div
                key={step}
                className={`progress-step ${step === currentStep ? 'active' : ''} ${
                  step < currentStep ? 'completed' : ''
                }`}
              >
                <div className="step-number">{step}</div>
                <div className="step-label">{getStepLabel(step)}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="cer-wizard-content">{renderStep()}</div>
    </div>
  );
}

function getStepLabel(step: number): string {
  const labels = [
    'Dati Generali',
    'Membri',
    'Impianti',
    'Profili Orari',
    'Incentivi',
    'Riparto',
    'Finanza',
  ];
  return labels[step - 1] || '';
}
