import React, { useMemo } from 'react';
import { CERFinancialModel } from '../services/financialModel';
import type { CERFinancialInput, CERFinancialOutput } from '../services/financialTypes';
import type { CERFinance, CERIncentiveSettings, CERMember, CERProject } from '../types';

interface Props {
  units: any[];
  members: Partial<CERMember>[];
  settings: Partial<CERIncentiveSettings>;
  finance: Partial<CERFinance> & { capex_total?: number; opex_annual?: number; include_pnrr?: boolean; pnrr_contribution?: number };
}

const DEFAULT_YIELD_KWH_PER_KWP = 1200;
const DEFAULT_EC_SHARE = 0.5;

function estimateAnnualEnergyAndIncentives(units: any[], settings: Partial<CERIncentiveSettings>, members: Partial<CERMember>[]) {
  const totalKwp = units.reduce((s, u) => s + (u?.kwp || 0), 0);
  const annualProduction = totalKwp * DEFAULT_YIELD_KWH_PER_KWP;

  const totalConsumption = members.reduce((s, m) => s + (m?.annual_consumption_kwh || 0), 0);
  const ec = totalConsumption > 0
    ? Math.min(annualProduction, totalConsumption) * DEFAULT_EC_SHARE
    : annualProduction * DEFAULT_EC_SHARE;

  const tipRate = settings.tp_base_eur_per_kwh ?? 0.11;
  const areraRate = settings.arera_return_eur_per_kwh ?? 0.01;
  const pzRate = settings.pz_eur_per_kwh ?? 0.08;

  return {
    annualProduction,
    ec,
    tpEur: ec * tipRate,
    areraEur: ec * areraRate,
    pzEur: Math.max(0, annualProduction - ec) * pzRate,
  };
}

function buildPreviewInput(props: Props): CERFinancialInput {
  const { units, members, settings, finance } = props;
  const est = estimateAnnualEnergyAndIncentives(units, settings, members);

  const capex = finance.capex_total ?? finance.capex_eur ?? 0;
  const pnrrGrant = finance.include_pnrr ? (finance.pnrr_contribution ?? 0) : (finance.pnrr_grant_eur ?? 0);
  const opexY1 = finance.opex_annual ?? finance.opex_eur_y1 ?? capex * 0.015;

  const fakeProject: CERProject = {
    id: 'preview',
    owner_id: '',
    name: '',
    type: 'CER',
    same_primary_substation: true,
    constituted: false,
    created_at: '',
    updated_at: '',
  };

  const fakeFinance: CERFinance = {
    project_id: 'preview',
    capex_eur: capex,
    grant_capex_eur: 0,
    leasing: {},
    noleggio: {},
    wacc: finance.wacc ?? 5,
    lifetime_years: finance.lifetime_years ?? 25,
    co2_factor_kg_per_kwh: 0.4,
    opex_eur_y1: opexY1,
    pnrr_grant_eur: pnrrGrant,
    energy_price_growth_pct: finance.energy_price_growth_pct ?? 2,
    opex_inflation_pct: finance.opex_inflation_pct ?? 2,
    pv_degradation_pct: finance.pv_degradation_pct ?? 0.5,
    residual_value_pct: finance.residual_value_pct ?? 10,
    inverter_replacement_year: finance.inverter_replacement_year ?? 12,
    inverter_replacement_cost: finance.inverter_replacement_cost ?? 0,
    pz_revenue_assignment: finance.pz_revenue_assignment ?? 'producer',
    energy_retail_price_eur_per_kwh: finance.energy_retail_price_eur_per_kwh ?? 0.25,
  };

  const fakeSettings: CERIncentiveSettings = {
    project_id: 'preview',
    tp_base_eur_per_kwh: settings.tp_base_eur_per_kwh ?? 0.11,
    arera_return_eur_per_kwh: settings.arera_return_eur_per_kwh ?? 0.01,
    pz_eur_per_kwh: settings.pz_eur_per_kwh ?? 0.08,
    pnrr_eligible: settings.pnrr_eligible ?? false,
    pnrr_cap_45: settings.pnrr_cap_45 ?? false,
    factor_F_category: settings.factor_F_category ?? {},
  };

  return {
    project: fakeProject,
    finance: fakeFinance,
    settings: fakeSettings,
    yearOneHourly: [{
      project_id: 'preview',
      hour_index: 0,
      inj_kwh: est.annualProduction,
      draw_kwh: 0,
      ec_kwh: est.ec,
      eacv_kwh: 0,
      eaci_kwh: 0,
      tp_eur: est.tpEur,
      arera_eur: est.areraEur,
      pz_eur: est.pzEur,
    }],
    memberYearOne: members.map(m => ({
      project_id: 'preview',
      member_id: m.id || m.name || 'unknown',
      year: 1,
      ec_kwh_alloc: est.ec / Math.max(1, members.length),
      tp_eur_alloc: est.tpEur / Math.max(1, members.length),
      arera_eur_alloc: est.areraEur / Math.max(1, members.length),
      pz_eur_alloc: 0,
      tip_reduction_po_eur: 0,
      enterprise_cap_applied: false,
    })),
    units: units.map((u, i) => ({
      unit_id: u.id || `u${i}`,
      member_id: u.member_id || '',
      tech: 'PV' as const,
      kwp: u.kwp || 0,
      kw_nominal: u.kw_nominal || u.kwp || 0,
      commissioning_date: u.commissioning_date || '',
      is_post_2021_12_16: true,
      eligible_tip: true,
      po_kw: 0,
      hourly_export: [],
    })),
    investors: [],
    members: members.map(m => ({
      id: m.id || m.name || 'unknown',
      project_id: 'preview',
      name: m.name || '',
      category: m.category || 'generico',
      type: m.type || 'consumer',
      enterprise_flag: m.enterprise_flag || false,
      is_external_client: false,
      esco_referente: false,
      esco_uni11352: false,
      created_at: '',
    })),
  };
}

function fmtEur(n: number | null | undefined): string {
  if (n === null || n === undefined || !isFinite(n)) return '—';
  return Math.round(n).toLocaleString('it-IT') + ' €';
}

function fmtPct(n: number | null | undefined): string {
  if (n === null || n === undefined || !isFinite(n)) return '—';
  return n.toFixed(1) + ' %';
}

function fmtYears(n: number | null | undefined): string {
  if (n === null || n === undefined || !isFinite(n)) return '—';
  return n.toFixed(1) + ' anni';
}

export function CERFinancialPreview(props: Props) {
  const output: CERFinancialOutput | null = useMemo(() => {
    try {
      if (!props.units || props.units.length === 0) return null;
      if (!props.finance.capex_total && !props.finance.capex_eur) return null;
      const input = buildPreviewInput(props);
      return new CERFinancialModel(input).compute();
    } catch (err) {
      console.warn('Preview financial model error:', err);
      return null;
    }
  }, [props.units, props.members, props.settings, props.finance]);

  if (!output) {
    return (
      <div className="financial-preview empty">
        <p style={{ color: '#888', fontStyle: 'italic', textAlign: 'center', padding: '1rem' }}>
          Inserisci CAPEX e parametri per vedere l'anteprima finanziaria.
        </p>
      </div>
    );
  }

  const { project } = output;
  const sample = output.members.slice(0, 5);

  return (
    <div className="financial-preview">
      <h4>📊 Anteprima Finanziaria (stima)</h4>
      <p style={{ fontSize: '0.85rem', color: '#666', marginTop: '-0.5rem' }}>
        Stima preliminare basata su rendimento medio 1200 kWh/kWp e ripartizione EC al 50%.
        I valori definitivi vengono calcolati al termine del wizard dopo la simulazione oraria.
      </p>

      <div className="kpi-cards" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem', marginTop: '1rem' }}>
        <div className="kpi-card" style={{ padding: '0.75rem', background: '#f5f9ff', borderRadius: 8 }}>
          <div style={{ fontSize: '0.75rem', color: '#666', textTransform: 'uppercase' }}>VAN (NPV)</div>
          <div style={{ fontSize: '1.4rem', fontWeight: 700, color: project.npv >= 0 ? '#0a8043' : '#d12d2d' }}>
            {fmtEur(project.npv)}
          </div>
        </div>
        <div className="kpi-card" style={{ padding: '0.75rem', background: '#f5f9ff', borderRadius: 8 }}>
          <div style={{ fontSize: '0.75rem', color: '#666', textTransform: 'uppercase' }}>TIR (IRR)</div>
          <div style={{ fontSize: '1.4rem', fontWeight: 700, color: '#1668c1' }}>
            {fmtPct(project.irr)}
          </div>
        </div>
        <div className="kpi-card" style={{ padding: '0.75rem', background: '#f5f9ff', borderRadius: 8 }}>
          <div style={{ fontSize: '0.75rem', color: '#666', textTransform: 'uppercase' }}>Payback</div>
          <div style={{ fontSize: '1.4rem', fontWeight: 700, color: '#1668c1' }}>
            {fmtYears(project.paybackYears)}
          </div>
        </div>
      </div>

      <div style={{ marginTop: '1rem', fontSize: '0.85rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span>Investimento netto:</span>
          <strong>{fmtEur(project.netInvestment)}</strong>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span>Profitto totale (non attualizzato):</span>
          <strong>{fmtEur(project.totalProfit)}</strong>
        </div>
      </div>

      {sample.length > 0 && (
        <details style={{ marginTop: '1rem' }}>
          <summary style={{ cursor: 'pointer', fontSize: '0.9rem', color: '#1668c1' }}>
            Beneficio per membro (stima)
          </summary>
          <table style={{ width: '100%', fontSize: '0.85rem', marginTop: '0.5rem', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: '#fafafa' }}>
                <th style={{ textAlign: 'left', padding: '0.4rem' }}>Membro</th>
                <th style={{ textAlign: 'right', padding: '0.4rem' }}>Y1 lordo</th>
                <th style={{ textAlign: 'right', padding: '0.4rem' }}>Y1 netto</th>
                <th style={{ textAlign: 'right', padding: '0.4rem' }}>Vita netto</th>
                <th style={{ textAlign: 'left', padding: '0.4rem' }}>Regime</th>
              </tr>
            </thead>
            <tbody>
              {sample.map(m => (
                <tr key={m.memberId}>
                  <td style={{ padding: '0.4rem' }}>{m.memberName}</td>
                  <td style={{ padding: '0.4rem', textAlign: 'right' }}>{fmtEur(m.annualBenefitGrossY1Eur)}</td>
                  <td style={{ padding: '0.4rem', textAlign: 'right' }}>{fmtEur(m.annualBenefitNetY1Eur)}</td>
                  <td style={{ padding: '0.4rem', textAlign: 'right' }}>{fmtEur(m.lifetimeBenefitNetEur)}</td>
                  <td style={{ padding: '0.4rem', color: '#666' }}>{m.taxRegime}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      )}

      {output.warnings.length > 0 && (
        <div style={{ marginTop: '0.75rem', padding: '0.5rem', background: '#fff8e6', border: '1px solid #f0c674', borderRadius: 4, fontSize: '0.8rem' }}>
          {output.warnings.map((w, i) => <div key={i}>⚠️ {w}</div>)}
        </div>
      )}
    </div>
  );
}
