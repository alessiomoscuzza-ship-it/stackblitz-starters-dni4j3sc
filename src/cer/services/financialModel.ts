import { calculateIRR } from '../../../services/calculationService';
import { applyTaxRegime, type TaxRegimeInput } from '../../../services/taxationService';
import type {
  CERFinancialInput,
  CERFinancialOutput,
  CERCashFlow,
  CERProjectFinancials,
  CERInvestorFinancials,
  CERMemberFinancials,
  CERMemberTaxProfile,
  RevenueBreakdown,
} from './financialTypes';
import type { CERMember } from '../types';

const TIP_DURATION_YEARS = 20;
const ARERA_DURATION_YEARS = 20;
const DEFAULT_RETAIL_PRICE = 0.25;

const EXEMPT_CATEGORIES = new Set([
  'pa_locale',
  'ets',
  'ater',
  'ipab',
  'asp',
  'consorzio_bonifica',
]);

const ENTERPRISE_PG_CATEGORIES = new Set([
  'pmi',
  'produttore_terzo',
]);

export function deriveMemberTaxProfile(member: CERMember): CERMemberTaxProfile {
  const category = member.category || 'generico';
  const isExempt = EXEMPT_CATEGORIES.has(category);
  const isEnterprise = ENTERPRISE_PG_CATEGORIES.has(category) || member.enterprise_flag;

  return {
    memberId: member.id,
    customerType: isEnterprise ? 'persona_giuridica' : 'persona_fisica',
    taxationClientType: isEnterprise ? 'persona_giuridica' : 'persona_fisica',
    irpefBracket: 35,
    enterpriseFlag: isEnterprise,
    isAgrivoltaico: false,
    isGroundMountedPost2026: false,
    isExempt,
  };
}

interface YearOneTotals {
  productionKwh: number;
  ecKwh: number;
  tpEur: number;
  areraEur: number;
  pzEur: number;
}

function sumYearOneHourly(hourly: CERFinancialInput['yearOneHourly']): YearOneTotals {
  let productionKwh = 0;
  let ecKwh = 0;
  let tpEur = 0;
  let areraEur = 0;
  let pzEur = 0;
  for (const h of hourly) {
    productionKwh += h.inj_kwh || 0;
    ecKwh += h.ec_kwh || 0;
    tpEur += h.tp_eur || 0;
    areraEur += h.arera_eur || 0;
    pzEur += h.pz_eur || 0;
  }
  return { productionKwh, ecKwh, tpEur, areraEur, pzEur };
}

function memberSavingsY1(input: CERFinancialInput, memberId: string): number {
  const retail = input.finance.energy_retail_price_eur_per_kwh
    ?? input.retailPriceEurPerKwh
    ?? DEFAULT_RETAIL_PRICE;
  const row = input.memberYearOne.find(r => r.member_id === memberId);
  return row ? row.ec_kwh_alloc * retail : 0;
}

function totalMemberSavingsY1(input: CERFinancialInput): number {
  const retail = input.finance.energy_retail_price_eur_per_kwh
    ?? input.retailPriceEurPerKwh
    ?? DEFAULT_RETAIL_PRICE;
  return input.memberYearOne.reduce((s, r) => s + r.ec_kwh_alloc * retail, 0);
}

function projectTaxableShare(input: CERFinancialInput): number {
  let totalAlloc = 0;
  let enterpriseAlloc = 0;
  const memberMap = new Map(input.members.map(m => [m.id, m]));
  for (const row of input.memberYearOne) {
    const alloc = (row.tp_eur_alloc || 0) + (row.arera_eur_alloc || 0);
    totalAlloc += alloc;
    const m = memberMap.get(row.member_id);
    if (m && (ENTERPRISE_PG_CATEGORIES.has(m.category) || m.enterprise_flag)) {
      enterpriseAlloc += alloc;
    }
  }
  return totalAlloc > 0 ? enterpriseAlloc / totalAlloc : 0;
}

function projectWeightedTaxRate(input: CERFinancialInput): number {
  const enterpriseShare = projectTaxableShare(input);
  return enterpriseShare * (0.24 + 0.039);
}

function computeAnnualTax(
  revenue: RevenueBreakdown,
  opexShare: number,
  profile: CERMemberTaxProfile,
): number {
  if (profile.isExempt) return 0;

  let taxableIncome = revenue.pz;
  if (profile.enterpriseFlag) {
    taxableIncome += revenue.tip + revenue.arera;
  }
  if (taxableIncome <= 0) return 0;

  const utileNetto = Math.max(0, taxableIncome - opexShare);

  const taxInput: TaxRegimeInput = {
    utileNetto,
    ricavi: taxableIncome,
    produzioneAnnuaKWh: 1,
    prezzoVenditaKWh: taxableIncome,
    potenzaNominale: 0,
    taxationClientType: profile.taxationClientType,
    isAgrivoltaico: profile.isAgrivoltaico,
    isGroundMountedPost2026: profile.isGroundMountedPost2026,
    irpefBracket: profile.irpefBracket,
  };

  return applyTaxRegime(taxInput).imposteAnnue;
}

export function buildProjectCashFlow(input: CERFinancialInput): CERCashFlow[] {
  const f = input.finance;
  const L = Math.max(1, f.lifetime_years || 25);
  const wacc = (f.wacc || 0) / 100;
  const degradationPct = (f.pv_degradation_pct ?? 0.5) / 100;
  const growthPct = (f.energy_price_growth_pct ?? 2) / 100;
  const inflPct = (f.opex_inflation_pct ?? 2) / 100;
  const residualPct = (f.residual_value_pct ?? 10) / 100;
  const replYear = f.inverter_replacement_year ?? 12;
  const replCost = f.inverter_replacement_cost ?? 0;

  const y1 = sumYearOneHourly(input.yearOneHourly);
  const savingsY1 = totalMemberSavingsY1(input);
  const opexY1 = f.opex_eur_y1 ?? (f.capex_eur * 0.015);

  const grant = f.grant_capex_eur || 0;
  const pnrrGrant = f.pnrr_grant_eur || 0;
  const netInvestment = (f.capex_eur || 0) - grant - pnrrGrant;

  const weightedTaxRate = projectWeightedTaxRate(input);

  const cashFlows: CERCashFlow[] = [];

  cashFlows.push({
    year: 0,
    revenueByCategory: { tip: 0, arera: 0, pz: 0, savings: 0 },
    revenueTotal: 0,
    opex: 0,
    replacement: 0,
    taxDeduction: 0,
    tax: 0,
    residual: 0,
    net: -netInvestment,
    cumulative: -netInvestment,
    discounted: -netInvestment,
  });

  let cumulative = -netInvestment;

  for (let y = 1; y <= L; y++) {
    const deg = Math.pow(1 - degradationPct, y - 1);
    const growth = Math.pow(1 + growthPct, y - 1);
    const infl = Math.pow(1 + inflPct, y - 1);
    const tipFactor = y <= TIP_DURATION_YEARS ? 1 : 0;
    const areraFactor = y <= ARERA_DURATION_YEARS ? 1 : 0;

    const revenue: RevenueBreakdown = {
      tip: y1.tpEur * deg * tipFactor,
      arera: y1.areraEur * deg * areraFactor,
      pz: y1.pzEur * deg * growth,
      savings: savingsY1 * deg * growth,
    };
    const revenueTotal = revenue.tip + revenue.arera + revenue.pz + revenue.savings;

    const opex = opexY1 * infl;
    const replacement = y === replYear ? replCost : 0;

    const taxableBase = revenue.pz + (revenue.tip + revenue.arera) * projectTaxableShare(input);
    const utileForTax = Math.max(0, taxableBase - opex);
    const tax = utileForTax * weightedTaxRate;

    const residual = y === L ? (f.capex_eur || 0) * residualPct : 0;

    const net = revenueTotal - opex - replacement - tax + residual;
    cumulative += net;
    const discounted = net / Math.pow(1 + wacc, y);

    cashFlows.push({
      year: y,
      revenueByCategory: revenue,
      revenueTotal,
      opex,
      replacement,
      taxDeduction: 0,
      tax,
      residual,
      net,
      cumulative,
      discounted,
    });
  }

  return cashFlows;
}

export function discountedKPIs(
  cashFlows: CERCashFlow[],
  wacc: number,
): { npv: number; irr: number | null; paybackYears: number | null } {
  const npv = cashFlows.reduce((acc, cf) => acc + cf.net / Math.pow(1 + wacc, cf.year), 0);
  const irr = calculateIRR(cashFlows.map(cf => cf.net));

  let paybackYears: number | null = null;
  for (let i = 1; i < cashFlows.length; i++) {
    const prev = cashFlows[i - 1].cumulative;
    const curr = cashFlows[i].cumulative;
    if (prev < 0 && curr >= 0) {
      const frac = curr === prev ? 0 : -prev / (curr - prev);
      paybackYears = cashFlows[i - 1].year + frac;
      break;
    }
  }

  return { npv, irr, paybackYears };
}

export function calculateProjectFinancials(input: CERFinancialInput): CERProjectFinancials {
  const f = input.finance;
  const wacc = (f.wacc || 0) / 100;
  const cashFlows = buildProjectCashFlow(input);
  const kpis = discountedKPIs(cashFlows, wacc);

  return {
    capex: f.capex_eur || 0,
    grant: f.grant_capex_eur || 0,
    pnrrGrant: f.pnrr_grant_eur || 0,
    netInvestment: (f.capex_eur || 0) - (f.grant_capex_eur || 0) - (f.pnrr_grant_eur || 0),
    lifetimeYears: f.lifetime_years || 25,
    wacc: f.wacc || 0,
    cashFlows,
    npv: kpis.npv,
    irr: kpis.irr,
    paybackYears: kpis.paybackYears,
    totalProfit: cashFlows.reduce((s, cf) => s + cf.net, 0),
  };
}

export function calculateInvestorFinancials(
  input: CERFinancialInput,
  projectCashFlow: CERCashFlow[],
): CERInvestorFinancials[] {
  const f = input.finance;
  const wacc = (f.wacc || 0) / 100;
  const totalKw = input.units.reduce((s, u) => s + (u.kw_nominal || u.kwp || 0), 0);
  const memberMap = new Map(input.members.map(m => [m.id, m]));

  return input.investors.map(inv => {
    const unit = input.units.find(u => u.unit_id === inv.unit_id);
    const unitKw = (unit?.kw_nominal || unit?.kwp || 0);
    const unitWeight = totalKw > 0 ? unitKw / totalKw : 0;
    const share = inv.investment_share;
    const totalShare = unitWeight * share;

    const capexShare = (f.capex_eur || 0) * totalShare;
    const grantShare = ((f.grant_capex_eur || 0) + (f.pnrr_grant_eur || 0)) * totalShare;
    const netInvestment = capexShare - grantShare;

    const taxDeductionRate = inv.tax_deduction_rate || 0;
    const taxDeductionYears = inv.tax_deduction_years || 10;
    const annualDeduction = taxDeductionRate > 0 && taxDeductionYears > 0
      ? (capexShare * taxDeductionRate / 100) / taxDeductionYears
      : 0;

    const member = memberMap.get(inv.member_id);
    const profile = member ? deriveMemberTaxProfile(member) : null;

    const cashFlows: CERCashFlow[] = projectCashFlow.map(pcf => {
      if (pcf.year === 0) {
        return {
          ...pcf,
          net: -netInvestment,
          cumulative: -netInvestment,
          discounted: -netInvestment,
          taxDeduction: 0,
        };
      }

      const revenue: RevenueBreakdown = {
        tip: pcf.revenueByCategory.tip * totalShare,
        arera: pcf.revenueByCategory.arera * totalShare,
        pz: pcf.revenueByCategory.pz * totalShare,
        savings: 0,
      };
      const revenueTotal = revenue.tip + revenue.arera + revenue.pz;
      const opex = pcf.opex * totalShare;
      const replacement = pcf.replacement * totalShare;
      const residual = pcf.residual * totalShare;
      const deduction = pcf.year <= taxDeductionYears ? annualDeduction : 0;

      const tax = profile
        ? computeAnnualTax(revenue, opex, profile)
        : revenue.pz * 0.28;

      const net = revenueTotal - opex - replacement - tax + residual + deduction;
      return {
        year: pcf.year,
        revenueByCategory: revenue,
        revenueTotal,
        opex,
        replacement,
        taxDeduction: deduction,
        tax,
        residual,
        net,
        cumulative: 0,
        discounted: 0,
      };
    });

    let cum = 0;
    for (const cf of cashFlows) {
      cum += cf.net;
      cf.cumulative = cum;
      cf.discounted = cf.net / Math.pow(1 + wacc, cf.year);
    }

    const kpis = discountedKPIs(cashFlows, wacc);

    return {
      investorMemberId: inv.member_id,
      investorName: member?.name || inv.member_id,
      unitId: inv.unit_id,
      investmentShare: share,
      capexShare,
      grantShare,
      netInvestment,
      taxDeductionRate,
      taxDeductionYears,
      taxDeductionTotalEur: annualDeduction * taxDeductionYears,
      cashFlows,
      npv: kpis.npv,
      irr: kpis.irr,
      paybackYears: kpis.paybackYears,
    };
  });
}

export function calculateMemberFinancials(input: CERFinancialInput): CERMemberFinancials[] {
  const f = input.finance;
  const L = Math.max(1, f.lifetime_years || 25);
  const wacc = (f.wacc || 0) / 100;
  const degradationPct = (f.pv_degradation_pct ?? 0.5) / 100;
  const growthPct = (f.energy_price_growth_pct ?? 2) / 100;
  const pzAssignment = f.pz_revenue_assignment ?? 'producer';

  return input.members.map(m => {
    const profile = deriveMemberTaxProfile(m);
    const yearRow = input.memberYearOne.find(r => r.member_id === m.id);

    const tipY1 = yearRow?.tp_eur_alloc || 0;
    const areraY1 = yearRow?.arera_eur_alloc || 0;
    const pzAlloc = pzAssignment === 'members' ? (yearRow?.pz_eur_alloc || 0) : 0;
    const savingsY1 = memberSavingsY1(input, m.id);

    let lifetimeGross = 0;
    let lifetimeNet = 0;
    let lifetimeNpv = 0;

    let grossY1 = 0;
    let netY1 = 0;

    for (let y = 1; y <= L; y++) {
      const deg = Math.pow(1 - degradationPct, y - 1);
      const growth = Math.pow(1 + growthPct, y - 1);
      const tipFactor = y <= TIP_DURATION_YEARS ? 1 : 0;
      const areraFactor = y <= ARERA_DURATION_YEARS ? 1 : 0;

      const revenue: RevenueBreakdown = {
        tip: tipY1 * deg * tipFactor,
        arera: areraY1 * deg * areraFactor,
        pz: pzAlloc * deg * growth,
        savings: savingsY1 * deg * growth,
      };
      const gross = revenue.tip + revenue.arera + revenue.pz + revenue.savings;
      const tax = computeAnnualTax(revenue, 0, profile);
      const net = gross - tax;

      lifetimeGross += gross;
      lifetimeNet += net;
      lifetimeNpv += net / Math.pow(1 + wacc, y);

      if (y === 1) {
        grossY1 = gross;
        netY1 = net;
      }
    }

    const regime = profile.isExempt
      ? 'Esente'
      : profile.enterpriseFlag
      ? 'IRES + IRAP'
      : `IRPEF ${profile.irpefBracket}%`;

    return {
      memberId: m.id,
      memberName: m.name,
      category: m.category,
      taxRegime: regime,
      annualBenefitGrossY1Eur: grossY1,
      annualBenefitNetY1Eur: netY1,
      lifetimeBenefitGrossEur: lifetimeGross,
      lifetimeBenefitNetEur: lifetimeNet,
      lifetimeBenefitNpvEur: lifetimeNpv,
    };
  });
}

function validateInput(input: CERFinancialInput): string[] {
  const warnings: string[] = [];

  if ((input.finance.capex_eur || 0) <= 0) {
    warnings.push('CAPEX is zero or negative: IRR/payback will not be meaningful.');
  }

  const sharesByUnit = new Map<string, number>();
  for (const inv of input.investors) {
    sharesByUnit.set(inv.unit_id, (sharesByUnit.get(inv.unit_id) || 0) + inv.investment_share);
  }
  for (const [unitId, total] of sharesByUnit) {
    if (Math.abs(total - 1) > 0.001) {
      warnings.push(`Unit ${unitId} investor shares sum to ${total.toFixed(3)} (expected 1.0). Cash flows will be normalised.`);
    }
  }

  if (Object.keys(input.finance.leasing || {}).length > 0) {
    warnings.push('Leasing config detected but ignored in v1.');
  }
  if (Object.keys(input.finance.noleggio || {}).length > 0) {
    warnings.push('Noleggio config detected but ignored in v1.');
  }

  return warnings;
}

export class CERFinancialModel {
  constructor(private input: CERFinancialInput) {}

  compute(): CERFinancialOutput {
    const warnings = validateInput(this.input);
    const project = calculateProjectFinancials(this.input);
    const investors = calculateInvestorFinancials(this.input, project.cashFlows);
    const members = calculateMemberFinancials(this.input);

    return {
      project,
      investors,
      members,
      computedAt: new Date().toISOString(),
      warnings,
    };
  }
}

export function buildFinancialInput(args: CERFinancialInput): CERFinancialInput {
  return args;
}
