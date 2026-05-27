import type {
  CERFinance,
  CERIncentiveSettings,
  CERMember,
  CERProject,
  CERResultsHourly,
  CERResultsMemberYear,
  CERUnitInvestor,
  UnitHourlyData,
} from '../types';

export interface RevenueBreakdown {
  tip: number;
  arera: number;
  pz: number;
  savings: number;
}

export interface CERCashFlow {
  year: number;
  revenueByCategory: RevenueBreakdown;
  revenueTotal: number;
  opex: number;
  replacement: number;
  taxDeduction: number;
  tax: number;
  residual: number;
  net: number;
  cumulative: number;
  discounted: number;
}

export interface CERProjectFinancials {
  capex: number;
  grant: number;
  pnrrGrant: number;
  netInvestment: number;
  lifetimeYears: number;
  wacc: number;
  cashFlows: CERCashFlow[];
  npv: number;
  irr: number | null;
  paybackYears: number | null;
  totalProfit: number;
}

export interface CERInvestorFinancials {
  investorMemberId: string;
  investorName: string;
  unitId: string;
  investmentShare: number;
  capexShare: number;
  grantShare: number;
  netInvestment: number;
  taxDeductionRate: number;
  taxDeductionYears: number;
  taxDeductionTotalEur: number;
  cashFlows: CERCashFlow[];
  npv: number;
  irr: number | null;
  paybackYears: number | null;
}

export interface CERMemberFinancials {
  memberId: string;
  memberName: string;
  category: string;
  taxRegime: string;
  annualBenefitGrossY1Eur: number;
  annualBenefitNetY1Eur: number;
  lifetimeBenefitGrossEur: number;
  lifetimeBenefitNetEur: number;
  lifetimeBenefitNpvEur: number;
}

export type CustomerTaxType = 'persona_fisica' | 'persona_giuridica' | 'impresa_agricola';

export interface CERMemberTaxProfile {
  memberId: string;
  customerType: 'persona_fisica' | 'persona_giuridica';
  taxationClientType: CustomerTaxType;
  irpefBracket: number;
  enterpriseFlag: boolean;
  isAgrivoltaico: boolean;
  isGroundMountedPost2026: boolean;
  isExempt: boolean;
}

export interface CERFinancialInput {
  project: CERProject;
  finance: CERFinance;
  settings: CERIncentiveSettings;
  yearOneHourly: CERResultsHourly[];
  memberYearOne: CERResultsMemberYear[];
  units: UnitHourlyData[];
  investors: CERUnitInvestor[];
  members: CERMember[];
  memberTaxProfiles?: Map<string, CERMemberTaxProfile>;
  retailPriceEurPerKwh?: number;
}

export interface CERFinancialOutput {
  project: CERProjectFinancials;
  investors: CERInvestorFinancials[];
  members: CERMemberFinancials[];
  computedAt: string;
  warnings: string[];
}
