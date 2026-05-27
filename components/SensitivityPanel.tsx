import React, { useMemo, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine, ResponsiveContainer, Cell } from 'recharts';
import { runOAT, type ScenarioRunner, type SensitivityParam, type TornadoResult } from '../services/sensitivityAnalysis';

interface Props {
  title?: string;
  description?: string;
  params: SensitivityParam[];
  runner: ScenarioRunner;
}

function fmtEur(n: number): string {
  if (!isFinite(n)) return '—';
  const abs = Math.abs(n);
  const sign = n < 0 ? '-' : '';
  if (abs >= 1_000_000) return `${sign}${(abs / 1_000_000).toFixed(2)}M €`;
  if (abs >= 1_000) return `${sign}${(abs / 1_000).toFixed(1)}k €`;
  return `${sign}${Math.round(abs)} €`;
}

function fmtVal(v: number, unit?: string): string {
  return `${v.toFixed(2)}${unit ? ' ' + unit : ''}`;
}

export function SensitivityPanel({
  title = 'Analisi di Sensitività',
  description,
  params,
  runner,
}: Props) {
  const [enabledKeys, setEnabledKeys] = useState<Set<string>>(new Set(params.map(p => p.key)));

  const result: TornadoResult | null = useMemo(() => {
    const active = params.filter(p => enabledKeys.has(p.key));
    if (active.length === 0) return null;
    try {
      return runOAT(runner, active);
    } catch (err) {
      console.warn('Sensitivity analysis error:', err);
      return null;
    }
  }, [params, enabledKeys, runner]);

  if (!result) {
    return (
      <div className="sensitivity-panel" style={{ marginTop: '2rem' }}>
        <h2>{title}</h2>
        <p style={{ color: '#888', fontStyle: 'italic' }}>
          Seleziona almeno un parametro per eseguire l'analisi.
        </p>
      </div>
    );
  }

  const chartData = result.entries.map(e => ({
    label: e.paramLabel,
    low: e.npvDeviationLow,
    high: e.npvDeviationHigh,
    paramKey: e.paramKey,
  }));

  return (
    <div className="sensitivity-panel" style={{ marginTop: '2rem' }}>
      <h2>📈 {title}</h2>
      {description && <p style={{ color: '#666', fontSize: '0.9rem' }}>{description}</p>}

      <div style={{ display: 'flex', alignItems: 'baseline', gap: '2rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
        <div>
          <span style={{ color: '#666', fontSize: '0.85rem' }}>NPV base: </span>
          <strong style={{ color: result.base.npv >= 0 ? '#0a8043' : '#d12d2d' }}>{fmtEur(result.base.npv)}</strong>
        </div>
        <div>
          <span style={{ color: '#666', fontSize: '0.85rem' }}>IRR base: </span>
          <strong>{result.base.irr !== null ? result.base.irr.toFixed(2) + ' %' : '—'}</strong>
        </div>
        <div>
          <span style={{ color: '#666', fontSize: '0.85rem' }}>Payback base: </span>
          <strong>{result.base.paybackYears !== null ? result.base.paybackYears.toFixed(1) + ' anni' : '—'}</strong>
        </div>
      </div>

      <details style={{ marginBottom: '1rem' }}>
        <summary style={{ cursor: 'pointer', color: '#1668c1' }}>Parametri analizzati ({enabledKeys.size} / {params.length})</summary>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.5rem', marginTop: '0.5rem' }}>
          {params.map(p => (
            <label key={p.key} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem' }}>
              <input
                type="checkbox"
                checked={enabledKeys.has(p.key)}
                onChange={() => {
                  const next = new Set(enabledKeys);
                  if (next.has(p.key)) next.delete(p.key); else next.add(p.key);
                  setEnabledKeys(next);
                }}
              />
              <span>{p.label}: {fmtVal(p.min, p.unit)} → {fmtVal(p.max, p.unit)}</span>
            </label>
          ))}
        </div>
      </details>

      <h3 style={{ fontSize: '1rem', marginTop: '1rem' }}>Tornado NPV — deviazione vs base</h3>
      <ResponsiveContainer width="100%" height={Math.max(200, result.entries.length * 50)}>
        <BarChart data={chartData} layout="vertical" margin={{ left: 80, right: 40 }}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis type="number" tickFormatter={(v: any) => fmtEur(v)} />
          <YAxis type="category" dataKey="label" width={150} />
          <Tooltip formatter={(v: any) => fmtEur(v)} />
          <ReferenceLine x={0} stroke="#333" />
          <Bar dataKey="low" name="Valore basso">
            {chartData.map((_, i) => <Cell key={`l${i}`} fill="#ef4444" />)}
          </Bar>
          <Bar dataKey="high" name="Valore alto">
            {chartData.map((_, i) => <Cell key={`h${i}`} fill="#22c55e" />)}
          </Bar>
        </BarChart>
      </ResponsiveContainer>

      <details style={{ marginTop: '1rem' }}>
        <summary style={{ cursor: 'pointer', color: '#1668c1' }}>Dettaglio numerico</summary>
        <table style={{ width: '100%', fontSize: '0.85rem', borderCollapse: 'collapse', marginTop: '0.5rem' }}>
          <thead>
            <tr style={{ background: '#f5f5f5' }}>
              <th style={{ padding: '0.5rem', textAlign: 'left' }}>Parametro</th>
              <th style={{ padding: '0.5rem', textAlign: 'right' }}>Min</th>
              <th style={{ padding: '0.5rem', textAlign: 'right' }}>Base</th>
              <th style={{ padding: '0.5rem', textAlign: 'right' }}>Max</th>
              <th style={{ padding: '0.5rem', textAlign: 'right' }}>NPV @ min</th>
              <th style={{ padding: '0.5rem', textAlign: 'right' }}>NPV @ max</th>
              <th style={{ padding: '0.5rem', textAlign: 'right' }}>Range</th>
            </tr>
          </thead>
          <tbody>
            {result.entries.map(e => (
              <tr key={e.paramKey} style={{ borderTop: '1px solid #eee' }}>
                <td style={{ padding: '0.5rem' }}>{e.paramLabel}</td>
                <td style={{ padding: '0.5rem', textAlign: 'right' }}>{fmtVal(e.lowValue, e.unit)}</td>
                <td style={{ padding: '0.5rem', textAlign: 'right', color: '#666' }}>{fmtVal(e.baseValue, e.unit)}</td>
                <td style={{ padding: '0.5rem', textAlign: 'right' }}>{fmtVal(e.highValue, e.unit)}</td>
                <td style={{ padding: '0.5rem', textAlign: 'right' }}>{fmtEur(e.lowKpis.npv)}</td>
                <td style={{ padding: '0.5rem', textAlign: 'right' }}>{fmtEur(e.highKpis.npv)}</td>
                <td style={{ padding: '0.5rem', textAlign: 'right', fontWeight: 600 }}>{fmtEur(e.npvRange)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
