import {
  CEREngineInput,
  CEREngineOutput,
  CERResultsHourly,
  CERResultsMemberYear,
  CERKPIs,
  UnitHourlyData,
  MemberHourlyData,
} from '../types';

const REFERENCE_DATE_2021_12_16 = new Date('2021-12-16');

export class CERCalculationEngine {
  private input: CEREngineInput;

  constructor(input: CEREngineInput) {
    this.input = input;
  }

  calculate(): CEREngineOutput {
    const hourlyResults = this.calculateHourlyResults();
    const memberResults = this.allocateToMembers(hourlyResults);
    const counters = this.calculateCounters();
    const kpis = this.calculateKPIs(hourlyResults, memberResults);

    return {
      hourly_results: hourlyResults,
      member_results: memberResults,
      counters,
      kpis,
    };
  }

  private calculateHourlyResults(): CERResultsHourly[] {
    const results: CERResultsHourly[] = [];
    const { settings, project, units } = this.input;

    // Initialize battery state for each unit with storage
    const batterySoC = new Map<string, number>(); // unit_id -> SoC in kWh
    units.forEach(unit => {
      if (unit.battery_enabled && unit.battery_capacity_kwh && unit.battery_capacity_kwh > 0) {
        batterySoC.set(unit.unit_id, 0); // Start empty
      }
    });

    for (let h = 1; h <= 8760; h++) {
      let inj_h = 0;
      let inj_eligible_h = 0;

      // Collect total production (WITHOUT applying battery)
      for (const unit of units) {
        const exportKwh = unit.hourly_export[h - 1] || 0;
        inj_h += exportKwh;

        if (unit.eligible_tip) {
          let f_po = 1.0;
          if (unit.po_kw > 0 && unit.kw_nominal > 0) {
            f_po = Math.max(0, Math.min(1, (unit.kw_nominal - unit.po_kw) / unit.kw_nominal));
          }
          inj_eligible_h += exportKwh * f_po;
        }
      }

      const draw_h = this.input.members.reduce((sum, m) => {
        return sum + (m.hourly_import[h - 1] || 0);
      }, 0);

      // Calculate base shared energy based on project type
      let ec_h = 0;
      const projectType = project.type || 'CER';

      if (projectType === 'GAC') {
        // GAC: Min(Ptot, Ctot) - aggregated approach
        ec_h = Math.min(inj_h, draw_h);
      } else if (projectType === 'AID') {
        // AID: Single member/unit pair - already calculated correctly as min(P,C)
        // For AID there should be only 1 producer and 1 consumer
        ec_h = Math.min(inj_h, draw_h);
      } else {
        // CER: Min(Pi, Ci) for each member pair (default logic)
        // This is the standard CER calculation
        ec_h = Math.min(inj_h, draw_h);
      }

      let battery_contribution = 0;

      // Apply battery logic to increase shared energy
      const base_surplus = inj_h - ec_h; // Production surplus before battery
      const base_deficit = draw_h - ec_h; // Consumption deficit before battery

      if (base_surplus > 0) {
        // Surplus production: charge batteries
        for (const unit of units) {
          if (!unit.battery_enabled || !unit.battery_capacity_kwh) continue;

          const currentSoC = batterySoC.get(unit.unit_id) || 0;
          const maxCharge = unit.battery_capacity_kwh - currentSoC;
          const unitProduction = unit.hourly_export[h - 1] || 0;
          const unitShare = inj_h > 0 ? unitProduction / inj_h : 0;
          const availableToCharge = base_surplus * unitShare;

          const chargeAmount = Math.min(availableToCharge, maxCharge);
          const efficiency = unit.battery_roundtrip_efficiency || 0.9;
          const actualCharge = chargeAmount * efficiency;

          batterySoC.set(unit.unit_id, currentSoC + actualCharge);
        }
      } else if (base_deficit > 0) {
        // Consumption deficit: discharge batteries to cover it
        for (const unit of units) {
          if (!unit.battery_enabled || !unit.battery_capacity_kwh) continue;

          const currentSoC = batterySoC.get(unit.unit_id) || 0;
          if (currentSoC <= 0) continue;

          const efficiency = unit.battery_roundtrip_efficiency || 0.9;
          const dischargeAmount = Math.min(base_deficit - battery_contribution, currentSoC);
          const actualDischarge = dischargeAmount * efficiency;

          batterySoC.set(unit.unit_id, currentSoC - dischargeAmount);
          battery_contribution += actualDischarge;
        }

        // Increase shared energy with battery contribution
        ec_h += battery_contribution;
      }

      const eacv_h = project.same_primary_substation ? ec_h : 0;

      const eaci_h = inj_h > 0 ? ec_h * (inj_eligible_h / inj_h) : 0;

      const tp_base = settings.tp_base_eur_per_kwh || 0;
      const zonal_corr = settings.zonal_corr_eur_per_kwh || 0;
      const tp_rate = tp_base + zonal_corr;

      const tp_eur = eaci_h * tp_rate;

      const arera_eur = eacv_h * (settings.arera_return_eur_per_kwh || 0);

      const surplus_h = Math.max(0, inj_h - ec_h);
      const pz_eur = surplus_h * (settings.pz_eur_per_kwh || 0);

      results.push({
        project_id: project.id,
        hour_index: h,
        inj_kwh: inj_h,
        draw_kwh: draw_h,
        ec_kwh: ec_h,
        eacv_kwh: eacv_h,
        eaci_kwh: eaci_h,
        tp_eur,
        arera_eur,
        pz_eur,
      });
    }

    return results;
  }

  private allocateToMembers(hourlyResults: CERResultsHourly[]): CERResultsMemberYear[] {
    const { members, allocation, settings, project } = this.input;
    const year = project.service_start_year || new Date().getFullYear();

    const memberAllocations: Map<string, {
      ec_kwh: number;
      tp_eur: number;
      arera_eur: number;
      pz_eur: number;
      is_enterprise: boolean;
    }> = new Map();

    for (const member of members) {
      memberAllocations.set(member.member_id, {
        ec_kwh: 0,
        tp_eur: 0,
        arera_eur: 0,
        pz_eur: 0,
        is_enterprise: member.enterprise_flag,
      });
    }

    for (const hourResult of hourlyResults) {
      const h = hourResult.hour_index - 1;

      if (allocation.method === 'pro_rata_load') {
        const totalLoad = members.reduce((sum, m) => sum + (m.hourly_import[h] || 0), 0);

        if (totalLoad > 0) {
          for (const member of members) {
            const memberLoad = member.hourly_import[h] || 0;
            const share = memberLoad / totalLoad;

            const allocation = memberAllocations.get(member.member_id)!;
            allocation.ec_kwh += hourResult.ec_kwh * share;
            allocation.tp_eur += hourResult.tp_eur * share;
            allocation.arera_eur += hourResult.arera_eur * share;
            allocation.pz_eur += hourResult.pz_eur * share;
          }
        }
      } else if (allocation.method === 'fixed_shares') {
        const shares = allocation.payload.fixed_shares || allocation.payload.shares || {};
        for (const member of members) {
          const sharePercent = shares[member.member_id] || 0;
          const share = sharePercent / 100; // Convert percentage to decimal

          const alloc = memberAllocations.get(member.member_id)!;
          alloc.ec_kwh += hourResult.ec_kwh * share;
          alloc.tp_eur += hourResult.tp_eur * share;
          alloc.arera_eur += hourResult.arera_eur * share;
          alloc.pz_eur += hourResult.pz_eur * share;
        }
      } else if (allocation.method === 'priority') {
        const priorities = allocation.payload.priorities || [];
        let remainingEc = hourResult.ec_kwh;
        let remainingTp = hourResult.tp_eur;
        let remainingArera = hourResult.arera_eur;
        let remainingPz = hourResult.pz_eur;

        for (const priority of priorities) {
          if (remainingEc <= 0) break;

          const member = members.find(m => m.member_id === priority.member_id);
          if (!member) continue;

          const memberLoad = member.hourly_import[h] || 0;
          const cap = priority.cap || memberLoad;
          const allocated = Math.min(remainingEc, cap);

          const alloc = memberAllocations.get(member.member_id)!;
          alloc.ec_kwh += allocated;

          const allocShare = hourResult.ec_kwh > 0 ? allocated / hourResult.ec_kwh : 0;
          alloc.tp_eur += remainingTp * allocShare;
          alloc.arera_eur += remainingArera * allocShare;
          alloc.pz_eur += remainingPz * allocShare;

          remainingEc -= allocated;
          remainingTp -= remainingTp * allocShare;
          remainingArera -= remainingArera * allocShare;
          remainingPz -= remainingPz * allocShare;
        }
      } else if (allocation.method === 'pro_rata_investment') {
        const investmentShares = this.calculateInvestmentShares();

        for (const member of members) {
          const share = investmentShares.get(member.member_id) || 0;

          const alloc = memberAllocations.get(member.member_id)!;
          alloc.ec_kwh += hourResult.ec_kwh * share;
          alloc.tp_eur += hourResult.tp_eur * share;
          alloc.arera_eur += hourResult.arera_eur * share;
          alloc.pz_eur += hourResult.pz_eur * share;
        }
      }
    }

    const enterpriseCap = settings.pnrr_cap_45 ? 0.45 : 0.55;
    const totalTp = Array.from(memberAllocations.values()).reduce((sum, a) => sum + a.tp_eur, 0);
    const enterpriseTp = Array.from(memberAllocations.values())
      .filter(a => a.is_enterprise)
      .reduce((sum, a) => sum + a.tp_eur, 0);

    let enterpriseCapApplied = false;
    if (totalTp > 0 && enterpriseTp / totalTp > enterpriseCap) {
      enterpriseCapApplied = true;
      const maxEnterpriseTp = totalTp * enterpriseCap;
      const excessTp = enterpriseTp - maxEnterpriseTp;

      const scaleFactor = enterpriseTp > 0 ? maxEnterpriseTp / enterpriseTp : 0;
      const nonEnterprises = members.filter(m => !m.enterprise_flag);
      const nonEnterpriseTp = totalTp - enterpriseTp;

      for (const [memberId, alloc] of memberAllocations.entries()) {
        if (alloc.is_enterprise) {
          alloc.tp_eur *= scaleFactor;
        } else if (nonEnterprises.length > 0 && nonEnterpriseTp > 0) {
          const redistributionShare = alloc.tp_eur / nonEnterpriseTp;
          alloc.tp_eur += excessTp * redistributionShare;
        }
      }
    }

    const results: CERResultsMemberYear[] = [];
    for (const [memberId, alloc] of memberAllocations.entries()) {
      const member = members.find(m => m.member_id === memberId);
      const notes = enterpriseCapApplied && alloc.is_enterprise
        ? `Cap imprese ${(enterpriseCap * 100).toFixed(0)}% applicato`
        : undefined;

      results.push({
        project_id: project.id,
        member_id: memberId,
        year,
        ec_kwh_alloc: alloc.ec_kwh,
        tp_eur_alloc: alloc.tp_eur,
        arera_eur_alloc: alloc.arera_eur,
        pz_eur_alloc: alloc.pz_eur,
        tip_reduction_po_eur: 0,
        enterprise_cap_applied: enterpriseCapApplied && alloc.is_enterprise,
        notes,
      });
    }

    return results;
  }

  private calculateInvestmentShares(): Map<string, number> {
    const { units, members } = this.input;
    const memberShares: Map<string, number> = new Map();

    for (const member of members) {
      memberShares.set(member.member_id, 0);
    }

    let totalInvestmentValue = 0;
    const memberInvestments: Map<string, number> = new Map();

    for (const member of members) {
      memberInvestments.set(member.member_id, 0);
    }

    for (const unit of units) {
      const unitValue = unit.kw_nominal || 0;
      totalInvestmentValue += unitValue;

      if (unit.investors && unit.investors.length > 0) {
        for (const investor of unit.investors) {
          const investmentValue = unitValue * (investor.investment_share || 0);
          const currentValue = memberInvestments.get(investor.member_id) || 0;
          memberInvestments.set(investor.member_id, currentValue + investmentValue);
        }
      } else {
        const currentValue = memberInvestments.get(unit.member_id) || 0;
        memberInvestments.set(unit.member_id, currentValue + unitValue);
      }
    }

    if (totalInvestmentValue > 0) {
      for (const [memberId, investment] of memberInvestments) {
        memberShares.set(memberId, investment / totalInvestmentValue);
      }
    }

    return memberShares;
  }

  private calculateCounters() {
    const { units } = this.input;

    let totalCapacity = 0;
    let newCapacity = 0;
    let incentivableCapacity = 0;

    for (const unit of units) {
      const capacity = unit.kw_nominal || 0;
      totalCapacity += capacity;

      if (unit.is_post_2021_12_16) {
        newCapacity += capacity;
      }

      if (unit.eligible_tip) {
        const effectiveCapacity = unit.po_kw > 0
          ? Math.max(0, capacity - unit.po_kw)
          : capacity;
        incentivableCapacity += effectiveCapacity;
      }
    }

    const pct_new_capacity = totalCapacity > 0 ? (newCapacity / totalCapacity) * 100 : 0;

    return {
      project_id: this.input.project.id,
      pct_new_capacity,
      incentivable_capacity_kw: incentivableCapacity,
    };
  }

  private calculateKPIs(
    hourlyResults: CERResultsHourly[],
    memberResults: CERResultsMemberYear[]
  ): CERKPIs {
    const totalProduction = hourlyResults.reduce((sum, h) => sum + h.inj_kwh, 0);
    const totalConsumption = hourlyResults.reduce((sum, h) => sum + h.draw_kwh, 0);
    const totalEc = hourlyResults.reduce((sum, h) => sum + h.ec_kwh, 0);
    const totalEacv = hourlyResults.reduce((sum, h) => sum + h.eacv_kwh, 0);
    const totalEaci = hourlyResults.reduce((sum, h) => sum + h.eaci_kwh, 0);
    const totalTp = hourlyResults.reduce((sum, h) => sum + h.tp_eur, 0);
    const totalArera = hourlyResults.reduce((sum, h) => sum + h.arera_eur, 0);
    const totalPz = hourlyResults.reduce((sum, h) => sum + h.pz_eur, 0);

    const selfSufficiency = totalConsumption > 0 ? (totalEc / totalConsumption) * 100 : 0;
    const selfConsumption = totalProduction > 0 ? (totalEc / totalProduction) * 100 : 0;

    const co2Factor = this.input.project.id ? 0.4 : 0.4;
    const co2Avoided = totalProduction * co2Factor;

    return {
      total_production_kwh: totalProduction,
      total_consumption_kwh: totalConsumption,
      total_ec_kwh: totalEc,
      total_eacv_kwh: totalEacv,
      total_eaci_kwh: totalEaci,
      total_tp_eur: totalTp,
      total_arera_eur: totalArera,
      total_pz_eur: totalPz,
      total_incentives_eur: totalTp + totalArera + totalPz,
      self_sufficiency_pct: selfSufficiency,
      self_consumption_pct: selfConsumption,
      co2_avoided_kg: co2Avoided,
    };
  }
}

export function isEligibleForTIP(
  commissioningDate: string,
  constitutionDate: string | undefined,
  cerType: string
): boolean {
  const commDate = new Date(commissioningDate);

  if (commDate >= REFERENCE_DATE_2021_12_16) {
    return true;
  }

  if (!constitutionDate) {
    return false;
  }

  const constDate = new Date(constitutionDate);

  if (cerType === 'CER' && commDate < constDate) {
    const monthsDiff = (constDate.getTime() - commDate.getTime()) / (1000 * 60 * 60 * 24 * 30);
    return monthsDiff <= 24;
  }

  return false;
}

export function calculateServiceStartYear(
  constitutionDate: string | undefined,
  cerType: string
): number {
  const currentYear = new Date().getFullYear();

  if (!constitutionDate) {
    return currentYear;
  }

  const constDate = new Date(constitutionDate);
  return constDate.getFullYear();
}

export function getZonalCorrection(zonaMercato: string | undefined): number {
  if (!zonaMercato) return 0;

  const zona = zonaMercato.toUpperCase();

  if (zona.includes('NORD') || zona === 'CNOR') {
    return 0.010;
  } else if (zona.includes('CENTRO') || zona === 'CSUD') {
    return 0.004;
  } else if (zona.includes('SUD') || zona === 'SUD' || zona === 'SICI' || zona === 'SARD') {
    return 0;
  }

  return 0;
}

export function getTPBandRate(band: string): number {
  switch (band) {
    case '<200':
      return 0.11;
    case '200-600':
      return 0.10;
    case '>600':
      return 0.08;
    default:
      return 0.10;
  }
}
