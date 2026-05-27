import { CERFinancialModel } from '../financialModel';
import type { CERFinancialInput } from '../financialTypes';
import type {
  CERProject,
  CERMember,
  CERFinance,
  CERIncentiveSettings,
  CERResultsHourly,
  CERResultsMemberYear,
  CERUnitInvestor,
  UnitHourlyData,
} from '../../types';

function makeProject(): CERProject {
  return {
    id: 'proj-1',
    owner_id: 'owner-1',
    name: 'Smoke CER',
    type: 'CER',
    same_primary_substation: true,
    constituted: true,
    created_at: '',
    updated_at: '',
  };
}

function makeFinance(overrides: Partial<CERFinance> = {}): CERFinance {
  return {
    project_id: 'proj-1',
    capex_eur: 60000,
    grant_capex_eur: 0,
    leasing: {},
    noleggio: {},
    wacc: 5,
    lifetime_years: 25,
    co2_factor_kg_per_kwh: 0.4,
    opex_eur_y1: 900,
    pnrr_grant_eur: 0,
    energy_price_growth_pct: 2,
    opex_inflation_pct: 2,
    pv_degradation_pct: 0.5,
    residual_value_pct: 10,
    inverter_replacement_year: 12,
    inverter_replacement_cost: 8000,
    energy_retail_price_eur_per_kwh: 0.25,
    ...overrides,
  };
}

function makeSettings(): CERIncentiveSettings {
  return {
    project_id: 'proj-1',
    tp_base_eur_per_kwh: 0.11,
    arera_return_eur_per_kwh: 0.01,
    pz_eur_per_kwh: 0.08,
    pnrr_eligible: false,
    pnrr_cap_45: false,
    factor_F_category: {},
  };
}

function makeHourly(annualTip: number, annualArera: number, annualPz: number, annualEc: number): CERResultsHourly[] {
  return [{
    project_id: 'proj-1',
    hour_index: 0,
    inj_kwh: 60000,
    draw_kwh: 0,
    ec_kwh: annualEc,
    eacv_kwh: 0,
    eaci_kwh: 0,
    tp_eur: annualTip,
    arera_eur: annualArera,
    pz_eur: annualPz,
  }];
}

function makeMemberYear(memberId: string, ec: number, tp: number, arera: number, pz: number): CERResultsMemberYear {
  return {
    project_id: 'proj-1',
    member_id: memberId,
    year: 1,
    ec_kwh_alloc: ec,
    tp_eur_alloc: tp,
    arera_eur_alloc: arera,
    pz_eur_alloc: pz,
    tip_reduction_po_eur: 0,
    enterprise_cap_applied: false,
  };
}

function makeMember(id: string, category: string, enterprise = false): CERMember {
  return {
    id,
    project_id: 'proj-1',
    name: `Member ${id}`,
    category,
    type: 'consumer',
    enterprise_flag: enterprise,
    is_external_client: false,
    esco_referente: false,
    esco_uni11352: false,
    created_at: '',
  };
}

function makeUnit(unitId: string, kwp: number, memberId: string, investors?: UnitHourlyData['investors']): UnitHourlyData {
  return {
    unit_id: unitId,
    member_id: memberId,
    tech: 'PV',
    kwp,
    kw_nominal: kwp,
    commissioning_date: '2026-01-01',
    is_post_2021_12_16: true,
    eligible_tip: true,
    po_kw: 0,
    hourly_export: [],
    investors,
  };
}

function header(s: string) {
  console.log('\n=== ' + s + ' ===');
}

function approxEq(a: number, b: number, tol = 0.001): boolean {
  return Math.abs(a - b) <= tol * Math.max(Math.abs(a), Math.abs(b), 1);
}

let failures = 0;
function expect(cond: boolean, msg: string) {
  if (!cond) {
    console.error('  FAIL: ' + msg);
    failures++;
  } else {
    console.log('  ok:   ' + msg);
  }
}

function testHappyPath() {
  header('Happy path: 50 kWp, 5 members, no investors');
  const input: CERFinancialInput = {
    project: makeProject(),
    finance: makeFinance({ capex_eur: 60000, opex_eur_y1: 900 }),
    settings: makeSettings(),
    yearOneHourly: makeHourly(5500, 500, 4800, 25000),
    memberYearOne: [
      makeMemberYear('m1', 5000, 1100, 100, 0),
      makeMemberYear('m2', 5000, 1100, 100, 0),
      makeMemberYear('m3', 5000, 1100, 100, 0),
      makeMemberYear('m4', 5000, 1100, 100, 0),
      makeMemberYear('m5', 5000, 1100, 100, 0),
    ],
    units: [makeUnit('u1', 50, 'm1')],
    investors: [],
    members: [
      makeMember('m1', 'domestico'),
      makeMember('m2', 'domestico'),
      makeMember('m3', 'domestico'),
      makeMember('m4', 'pmi', true),
      makeMember('m5', 'pa_locale'),
    ],
  };

  const out = new CERFinancialModel(input).compute();
  console.log(`  netInvestment=${out.project.netInvestment.toFixed(0)}€  NPV=${out.project.npv.toFixed(0)}€  IRR=${out.project.irr?.toFixed(1)}%  payback=${out.project.paybackYears?.toFixed(1)}yr`);
  console.log(`  total profit (undiscounted): ${out.project.totalProfit.toFixed(0)}€`);

  expect(out.project.cashFlows.length === 26, 'cashFlows have 26 entries (year 0..25)');
  expect(out.project.cashFlows[0].net === -60000, 'year 0 net = -60000');
  expect(out.project.npv > 0, 'NPV positive');
  expect(out.project.irr !== null && out.project.irr > 5, 'IRR > WACC');
  expect(out.project.paybackYears !== null && out.project.paybackYears < 25, 'payback within lifetime');

  const exemptMember = out.members.find(m => m.memberId === 'm5')!;
  expect(approxEq(exemptMember.lifetimeBenefitGrossEur, exemptMember.lifetimeBenefitNetEur), 'PA member: net = gross (exempt)');

  const enterpriseMember = out.members.find(m => m.memberId === 'm4')!;
  expect(enterpriseMember.lifetimeBenefitNetEur < enterpriseMember.lifetimeBenefitGrossEur, 'PMI member: net < gross (taxed)');
}

function testZeroCapex() {
  header('Zero CAPEX');
  const input: CERFinancialInput = {
    project: makeProject(),
    finance: makeFinance({ capex_eur: 0, opex_eur_y1: 0 }),
    settings: makeSettings(),
    yearOneHourly: makeHourly(5500, 500, 0, 25000),
    memberYearOne: [makeMemberYear('m1', 25000, 5500, 500, 0)],
    units: [makeUnit('u1', 50, 'm1')],
    investors: [],
    members: [makeMember('m1', 'domestico')],
  };
  const out = new CERFinancialModel(input).compute();
  console.log(`  warnings: ${out.warnings.length}, netInv=${out.project.netInvestment}, IRR=${out.project.irr}`);
  expect(out.warnings.some(w => w.includes('CAPEX is zero')), 'warning emitted for zero CAPEX');
  expect(out.project.netInvestment === 0, 'netInvestment = 0');
}

function testPnrrMaxed() {
  header('PNRR grant 40% CAPEX');
  const baseInput: CERFinancialInput = {
    project: makeProject(),
    finance: makeFinance({ capex_eur: 60000, pnrr_grant_eur: 0 }),
    settings: makeSettings(),
    yearOneHourly: makeHourly(5500, 500, 4800, 25000),
    memberYearOne: [makeMemberYear('m1', 25000, 5500, 500, 0)],
    units: [makeUnit('u1', 50, 'm1')],
    investors: [],
    members: [makeMember('m1', 'domestico')],
  };
  const baseOut = new CERFinancialModel(baseInput).compute();

  const grantInput: CERFinancialInput = {
    ...baseInput,
    finance: makeFinance({ capex_eur: 60000, pnrr_grant_eur: 24000 }),
  };
  const grantOut = new CERFinancialModel(grantInput).compute();

  console.log(`  base IRR=${baseOut.project.irr?.toFixed(1)}%, with PNRR IRR=${grantOut.project.irr?.toFixed(1)}%`);
  expect(grantOut.project.netInvestment === 36000, 'netInvestment = 60000 - 24000 = 36000');
  expect((grantOut.project.irr || 0) > (baseOut.project.irr || 0), 'IRR with PNRR > base IRR');
}

function testInvestors() {
  header('Multiple investors PMI + PF');
  const input: CERFinancialInput = {
    project: makeProject(),
    finance: makeFinance({ capex_eur: 60000 }),
    settings: makeSettings(),
    yearOneHourly: makeHourly(5500, 500, 4800, 25000),
    memberYearOne: [makeMemberYear('m1', 25000, 5500, 500, 0)],
    units: [makeUnit('u1', 50, 'm1')],
    investors: [
      {
        id: 'inv1',
        unit_id: 'u1',
        member_id: 'inv-pmi',
        investment_share: 0.5,
        tax_deduction_rate: 0,
        tax_deduction_years: 0,
        created_at: '', updated_at: '',
      },
      {
        id: 'inv2',
        unit_id: 'u1',
        member_id: 'inv-pf',
        investment_share: 0.5,
        tax_deduction_rate: 50,
        tax_deduction_years: 10,
        created_at: '', updated_at: '',
      },
    ],
    members: [
      makeMember('m1', 'domestico'),
      { ...makeMember('inv-pmi', 'pmi', true) },
      { ...makeMember('inv-pf', 'domestico') },
    ],
  };

  const out = new CERFinancialModel(input).compute();
  console.log(`  investors: ${out.investors.length}, sum NPV=${out.investors.reduce((s,i) => s + i.npv, 0).toFixed(0)}€`);
  for (const inv of out.investors) {
    console.log(`    ${inv.investorName}: capex=${inv.capexShare.toFixed(0)} NPV=${inv.npv.toFixed(0)} IRR=${inv.irr?.toFixed(1)}% detr=${inv.taxDeductionTotalEur.toFixed(0)}€`);
  }
  expect(out.investors.length === 2, 'two investors');
  expect(out.investors[0].capexShare === 30000, 'PMI capex 50% = 30000');
  expect(out.investors[1].capexShare === 30000, 'PF capex 50% = 30000');
  expect(out.investors[1].taxDeductionTotalEur === 15000, 'PF detraz total = 30000 × 50% = 15000');
  expect(out.investors[0].taxDeductionTotalEur === 0, 'PMI no detraz');
}

function testMismatchedShares() {
  header('Mismatched investment shares (sum != 1)');
  const input: CERFinancialInput = {
    project: makeProject(),
    finance: makeFinance({ capex_eur: 60000 }),
    settings: makeSettings(),
    yearOneHourly: makeHourly(5500, 500, 4800, 25000),
    memberYearOne: [makeMemberYear('m1', 25000, 5500, 500, 0)],
    units: [makeUnit('u1', 50, 'm1')],
    investors: [
      { id: 'inv1', unit_id: 'u1', member_id: 'inv-a', investment_share: 0.5, created_at: '', updated_at: '' },
      { id: 'inv2', unit_id: 'u1', member_id: 'inv-b', investment_share: 0.4, created_at: '', updated_at: '' },
    ],
    members: [makeMember('m1', 'domestico'), makeMember('inv-a', 'domestico'), makeMember('inv-b', 'domestico')],
  };
  const out = new CERFinancialModel(input).compute();
  expect(out.warnings.some(w => w.includes('investor shares sum')), 'warning emitted for share mismatch');
}

function testInverterReplacement() {
  header('Inverter replacement year 12');
  const input: CERFinancialInput = {
    project: makeProject(),
    finance: makeFinance({ capex_eur: 60000, inverter_replacement_year: 12, inverter_replacement_cost: 8000 }),
    settings: makeSettings(),
    yearOneHourly: makeHourly(5500, 500, 4800, 25000),
    memberYearOne: [makeMemberYear('m1', 25000, 5500, 500, 0)],
    units: [makeUnit('u1', 50, 'm1')],
    investors: [],
    members: [makeMember('m1', 'domestico')],
  };
  const out = new CERFinancialModel(input).compute();
  const y12 = out.project.cashFlows.find(cf => cf.year === 12)!;
  const y11 = out.project.cashFlows.find(cf => cf.year === 11)!;
  console.log(`  y11 net=${y11.net.toFixed(0)}€  y12 net=${y12.net.toFixed(0)}€  y12 replacement=${y12.replacement}€`);
  expect(y12.replacement === 8000, 'replacement = 8000 at year 12');
  expect(y12.net < y11.net - 5000, 'year 12 net dips significantly vs year 11');
}

function testIncentiveSum() {
  header('Year 1 cashflow ≈ year 1 incentives');
  const tip = 5500, arera = 500, pz = 4800, ec = 25000, retail = 0.25;
  const input: CERFinancialInput = {
    project: makeProject(),
    finance: makeFinance({ capex_eur: 60000, opex_eur_y1: 0, energy_retail_price_eur_per_kwh: retail }),
    settings: makeSettings(),
    yearOneHourly: makeHourly(tip, arera, pz, ec),
    memberYearOne: [makeMemberYear('m1', ec, tip, arera, pz)],
    units: [makeUnit('u1', 50, 'm1')],
    investors: [],
    members: [makeMember('m1', 'pa_locale')],
  };
  const out = new CERFinancialModel(input).compute();
  const y1 = out.project.cashFlows.find(cf => cf.year === 1)!;
  const expectedRevenue = tip + arera + pz + ec * retail;
  console.log(`  y1.revenueTotal=${y1.revenueTotal.toFixed(2)} expected=${expectedRevenue.toFixed(2)}`);
  expect(approxEq(y1.revenueTotal, expectedRevenue, 0.001), 'y1 revenue total matches sum of incentives + savings');
}

testHappyPath();
testZeroCapex();
testPnrrMaxed();
testInvestors();
testMismatchedShares();
testInverterReplacement();
testIncentiveSum();

console.log('\n=== Summary ===');
console.log(failures === 0 ? 'ALL TESTS PASSED' : `${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
