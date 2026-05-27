import React, { useMemo, useState } from 'react';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { CERFinancialModel } from '../services/financialModel';
import type { CERFinancialInput, CERFinancialOutput } from '../services/financialTypes';
import type {
  CERFinance,
  CERIncentiveSettings,
  CERMember,
  CERProject,
  CERResultsHourly,
  CERResultsMemberYear,
  CERUnit,
  CERUnitInvestor,
} from '../types';

interface Props {
  project: CERProject;
  finance: CERFinance | null;
  settings: CERIncentiveSettings | null;
  hourlyResults: CERResultsHourly[];
  memberResults: CERResultsMemberYear[];
  members: CERMember[];
  units: CERUnit[];
  investors: CERUnitInvestor[];
}

type Tab = 'project' | 'investors' | 'members';

function fmtEur(n: number | null | undefined): string {
  if (n === null || n === undefined || !isFinite(n)) return '—';
  return Math.round(n).toLocaleString('it-IT') + ' €';
}
function fmtPct(n: number | null | undefined): string {
  if (n === null || n === undefined || !isFinite(n)) return '—';
  return n.toFixed(2) + ' %';
}
function fmtYears(n: number | null | undefined): string {
  if (n === null || n === undefined || !isFinite(n)) return '—';
  return n.toFixed(1) + ' anni';
}

export function CERFinancialKPICards({
  project,
  finance,
  settings,
  hourlyResults,
  memberResults,
  members,
  units,
  investors,
}: Props) {
  const [tab, setTab] = useState<Tab>('project');

  const output: CERFinancialOutput | null = useMemo(() => {
    if (!finance || !settings || hourlyResults.length === 0 || memberResults.length === 0) {
      return null;
    }
    const input: CERFinancialInput = {
      project,
      finance,
      settings,
      yearOneHourly: hourlyResults,
      memberYearOne: memberResults,
      units: units.map(u => ({
        unit_id: u.id,
        member_id: u.member_id,
        tech: u.tech,
        kwp: u.kwp || 0,
        kw_nominal: u.kw_nominal || u.kwp || 0,
        commissioning_date: u.commissioning_date || '',
        is_post_2021_12_16: u.is_post_2021_12_16 || false,
        eligible_tip: u.eligible_tip || false,
        po_kw: u.po_kw || 0,
        hourly_export: [],
      })),
      investors,
      members,
    };
    try {
      return new CERFinancialModel(input).compute();
    } catch (err) {
      console.warn('Dashboard financial model error:', err);
      return null;
    }
  }, [project, finance, settings, hourlyResults, memberResults, members, units, investors]);

  if (!output) {
    return (
      <div className="financial-kpi-section">
        <h2>Indicatori Finanziari</h2>
        <p style={{ color: '#888', fontStyle: 'italic' }}>
          Configura i parametri finanziari (Step 7 del wizard) per visualizzare le KPI.
        </p>
      </div>
    );
  }

  const { project: p, investors: invs, members: mems } = output;

  const cumulativeData = p.cashFlows.map(cf => ({
    year: cf.year,
    cumulative: cf.cumulative,
    net: cf.net,
  }));

  const revenueComposition = p.cashFlows.slice(1, Math.min(11, p.cashFlows.length)).map(cf => ({
    year: cf.year,
    TIP: cf.revenueByCategory.tip,
    ARERA: cf.revenueByCategory.arera,
    PZ: cf.revenueByCategory.pz,
    Risparmio: cf.revenueByCategory.savings,
  }));

  return (
    <div className="financial-kpi-section" style={{ marginTop: '2rem' }}>
      <h2>💰 Indicatori Finanziari</h2>

      <div className="kpi-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem' }}>
        <div className="kpi-card" style={{ borderLeft: `4px solid ${p.npv >= 0 ? '#22c55e' : '#ef4444'}` }}>
          <h3>VAN (NPV)</h3>
          <div className="kpi-value" style={{ color: p.npv >= 0 ? '#0a8043' : '#d12d2d' }}>{fmtEur(p.npv)}</div>
        </div>
        <div className="kpi-card" style={{ borderLeft: '4px solid #3b82f6' }}>
          <h3>TIR (IRR)</h3>
          <div className="kpi-value">{fmtPct(p.irr)}</div>
        </div>
        <div className="kpi-card" style={{ borderLeft: '4px solid #3b82f6' }}>
          <h3>Payback</h3>
          <div className="kpi-value">{fmtYears(p.paybackYears)}</div>
        </div>
        <div className="kpi-card" style={{ borderLeft: '4px solid #f59e0b' }}>
          <h3>Beneficio Membri (vita)</h3>
          <div className="kpi-value">{fmtEur(mems.reduce((s, m) => s + m.lifetimeBenefitNetEur, 0))}</div>
        </div>
        <div className="kpi-card" style={{ borderLeft: '4px solid #8b5cf6' }}>
          <h3>NPV Investitori (somma)</h3>
          <div className="kpi-value">{fmtEur(invs.reduce((s, i) => s + i.npv, 0))}</div>
        </div>
        <div className="kpi-card">
          <h3>Investimento Netto</h3>
          <div className="kpi-value">{fmtEur(p.netInvestment)}</div>
        </div>
      </div>

      {output.warnings.length > 0 && (
        <div style={{ marginTop: '1rem', padding: '0.75rem', background: '#fff8e6', border: '1px solid #f0c674', borderRadius: 6 }}>
          {output.warnings.map((w, i) => <div key={i} style={{ fontSize: '0.85rem' }}>⚠️ {w}</div>)}
        </div>
      )}

      <div style={{ marginTop: '1.5rem', borderBottom: '1px solid #e5e7eb', display: 'flex', gap: '0.5rem' }}>
        {(['project', 'investors', 'members'] as Tab[]).map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            style={{
              padding: '0.5rem 1rem',
              background: 'transparent',
              border: 'none',
              borderBottom: tab === t ? '3px solid #3b82f6' : '3px solid transparent',
              color: tab === t ? '#3b82f6' : '#666',
              fontWeight: tab === t ? 600 : 400,
              cursor: 'pointer',
            }}
          >
            {t === 'project' ? 'Progetto' : t === 'investors' ? `Investitori (${invs.length})` : `Membri (${mems.length})`}
          </button>
        ))}
      </div>

      {tab === 'project' && (
        <div style={{ marginTop: '1rem' }}>
          <h3>Flusso di cassa cumulativo</h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={cumulativeData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="year" label={{ value: 'Anno', position: 'insideBottom', offset: -5 }} />
              <YAxis label={{ value: '€', angle: -90, position: 'insideLeft' }} />
              <Tooltip formatter={(v: any) => fmtEur(v)} />
              <Line type="monotone" dataKey="cumulative" stroke="#3b82f6" strokeWidth={2} dot={false} name="Cumulato" />
            </LineChart>
          </ResponsiveContainer>

          <h3 style={{ marginTop: '2rem' }}>Composizione ricavi (primi 10 anni)</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={revenueComposition}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="year" />
              <YAxis label={{ value: '€', angle: -90, position: 'insideLeft' }} />
              <Tooltip formatter={(v: any) => fmtEur(v)} />
              <Legend />
              <Bar dataKey="TIP" stackId="rev" fill="#22c55e" />
              <Bar dataKey="ARERA" stackId="rev" fill="#3b82f6" />
              <Bar dataKey="PZ" stackId="rev" fill="#f59e0b" />
              <Bar dataKey="Risparmio" stackId="rev" fill="#8b5cf6" />
            </BarChart>
          </ResponsiveContainer>

          <h3 style={{ marginTop: '2rem' }}>Tabella cash flow ({p.lifetimeYears} anni)</h3>
          <div style={{ maxHeight: 400, overflowY: 'auto', border: '1px solid #e5e7eb', borderRadius: 4 }}>
            <table style={{ width: '100%', fontSize: '0.85rem', borderCollapse: 'collapse' }}>
              <thead style={{ position: 'sticky', top: 0, background: '#f5f5f5' }}>
                <tr>
                  <th style={{ padding: '0.5rem', textAlign: 'left' }}>Anno</th>
                  <th style={{ padding: '0.5rem', textAlign: 'right' }}>Ricavi</th>
                  <th style={{ padding: '0.5rem', textAlign: 'right' }}>OPEX</th>
                  <th style={{ padding: '0.5rem', textAlign: 'right' }}>Sostituzione</th>
                  <th style={{ padding: '0.5rem', textAlign: 'right' }}>Tasse</th>
                  <th style={{ padding: '0.5rem', textAlign: 'right' }}>Residuo</th>
                  <th style={{ padding: '0.5rem', textAlign: 'right' }}>Netto</th>
                  <th style={{ padding: '0.5rem', textAlign: 'right' }}>Cumulato</th>
                </tr>
              </thead>
              <tbody>
                {p.cashFlows.map(cf => (
                  <tr key={cf.year} style={{ borderTop: '1px solid #eee' }}>
                    <td style={{ padding: '0.5rem' }}>{cf.year}</td>
                    <td style={{ padding: '0.5rem', textAlign: 'right' }}>{fmtEur(cf.revenueTotal)}</td>
                    <td style={{ padding: '0.5rem', textAlign: 'right' }}>{fmtEur(-cf.opex)}</td>
                    <td style={{ padding: '0.5rem', textAlign: 'right' }}>{cf.replacement > 0 ? fmtEur(-cf.replacement) : '—'}</td>
                    <td style={{ padding: '0.5rem', textAlign: 'right' }}>{fmtEur(-cf.tax)}</td>
                    <td style={{ padding: '0.5rem', textAlign: 'right' }}>{cf.residual > 0 ? fmtEur(cf.residual) : '—'}</td>
                    <td style={{ padding: '0.5rem', textAlign: 'right', fontWeight: 600, color: cf.net >= 0 ? '#0a8043' : '#d12d2d' }}>{fmtEur(cf.net)}</td>
                    <td style={{ padding: '0.5rem', textAlign: 'right', color: cf.cumulative >= 0 ? '#0a8043' : '#d12d2d' }}>{fmtEur(cf.cumulative)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'investors' && (
        <div style={{ marginTop: '1rem' }}>
          {invs.length === 0 ? (
            <p style={{ color: '#888', fontStyle: 'italic' }}>Nessun investitore configurato. Definisci la struttura investitori nello Step 3 del wizard.</p>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
              <thead>
                <tr style={{ background: '#f5f5f5' }}>
                  <th style={{ padding: '0.5rem', textAlign: 'left' }}>Investitore</th>
                  <th style={{ padding: '0.5rem', textAlign: 'right' }}>Quota</th>
                  <th style={{ padding: '0.5rem', textAlign: 'right' }}>CAPEX</th>
                  <th style={{ padding: '0.5rem', textAlign: 'right' }}>Inv. netto</th>
                  <th style={{ padding: '0.5rem', textAlign: 'right' }}>Detrazione</th>
                  <th style={{ padding: '0.5rem', textAlign: 'right' }}>NPV</th>
                  <th style={{ padding: '0.5rem', textAlign: 'right' }}>IRR</th>
                  <th style={{ padding: '0.5rem', textAlign: 'right' }}>Payback</th>
                </tr>
              </thead>
              <tbody>
                {invs.map((inv, i) => (
                  <tr key={i} style={{ borderTop: '1px solid #eee' }}>
                    <td style={{ padding: '0.5rem' }}>{inv.investorName}</td>
                    <td style={{ padding: '0.5rem', textAlign: 'right' }}>{(inv.investmentShare * 100).toFixed(1)}%</td>
                    <td style={{ padding: '0.5rem', textAlign: 'right' }}>{fmtEur(inv.capexShare)}</td>
                    <td style={{ padding: '0.5rem', textAlign: 'right' }}>{fmtEur(inv.netInvestment)}</td>
                    <td style={{ padding: '0.5rem', textAlign: 'right' }}>{fmtEur(inv.taxDeductionTotalEur)}</td>
                    <td style={{ padding: '0.5rem', textAlign: 'right', color: inv.npv >= 0 ? '#0a8043' : '#d12d2d', fontWeight: 600 }}>{fmtEur(inv.npv)}</td>
                    <td style={{ padding: '0.5rem', textAlign: 'right' }}>{fmtPct(inv.irr)}</td>
                    <td style={{ padding: '0.5rem', textAlign: 'right' }}>{fmtYears(inv.paybackYears)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {tab === 'members' && (
        <div style={{ marginTop: '1rem' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
            <thead>
              <tr style={{ background: '#f5f5f5' }}>
                <th style={{ padding: '0.5rem', textAlign: 'left' }}>Membro</th>
                <th style={{ padding: '0.5rem', textAlign: 'left' }}>Categoria</th>
                <th style={{ padding: '0.5rem', textAlign: 'right' }}>Y1 lordo</th>
                <th style={{ padding: '0.5rem', textAlign: 'right' }}>Tasse Y1</th>
                <th style={{ padding: '0.5rem', textAlign: 'right' }}>Y1 netto</th>
                <th style={{ padding: '0.5rem', textAlign: 'right' }}>Vita netto</th>
                <th style={{ padding: '0.5rem', textAlign: 'right' }}>NPV vita</th>
                <th style={{ padding: '0.5rem', textAlign: 'left' }}>Regime</th>
              </tr>
            </thead>
            <tbody>
              {mems.map(m => (
                <tr key={m.memberId} style={{ borderTop: '1px solid #eee' }}>
                  <td style={{ padding: '0.5rem' }}>{m.memberName}</td>
                  <td style={{ padding: '0.5rem', color: '#666' }}>{m.category}</td>
                  <td style={{ padding: '0.5rem', textAlign: 'right' }}>{fmtEur(m.annualBenefitGrossY1Eur)}</td>
                  <td style={{ padding: '0.5rem', textAlign: 'right', color: '#888' }}>{fmtEur(m.annualBenefitGrossY1Eur - m.annualBenefitNetY1Eur)}</td>
                  <td style={{ padding: '0.5rem', textAlign: 'right', fontWeight: 600 }}>{fmtEur(m.annualBenefitNetY1Eur)}</td>
                  <td style={{ padding: '0.5rem', textAlign: 'right', fontWeight: 600, color: '#0a8043' }}>{fmtEur(m.lifetimeBenefitNetEur)}</td>
                  <td style={{ padding: '0.5rem', textAlign: 'right' }}>{fmtEur(m.lifetimeBenefitNpvEur)}</td>
                  <td style={{ padding: '0.5rem', color: '#666' }}>{m.taxRegime}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
