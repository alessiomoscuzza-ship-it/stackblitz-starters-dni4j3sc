import React, { useEffect, useMemo, useState } from 'react';
import '../cer.css';
import {
  getCERProject,
  getCERMembers,
  getCERUnits,
  getHourlyResults,
  getMemberResults,
  getCounters,
  getFinance,
  getIncentiveSettings,
  getUnitInvestors,
} from '../services/cerService';
import {
  CERProject,
  CERMember,
  CERUnit,
  CERResultsHourly,
  CERResultsMemberYear,
  CERCounters,
  CERKPIs,
  CERFinance,
  CERIncentiveSettings,
  CERUnitInvestor,
} from '../types';
import { LineChart, Line, AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { CERFinancialKPICards } from '../components/CERFinancialKPICards';
import { CERSensitivityPanel } from '../components/CERSensitivityPanel';
import type { CERFinancialInput } from '../services/financialTypes';

interface CERDashboardProps {
  projectId: string;
  onNavigateToHome: () => void;
  onNavigateToEdit?: (projectId: string) => void;
}

export function CERDashboard({ projectId, onNavigateToHome, onNavigateToEdit }: CERDashboardProps) {
  const [project, setProject] = useState<CERProject | null>(null);
  const [members, setMembers] = useState<CERMember[]>([]);
  const [units, setUnits] = useState<CERUnit[]>([]);
  const [hourlyResults, setHourlyResults] = useState<CERResultsHourly[]>([]);
  const [memberResults, setMemberResults] = useState<CERResultsMemberYear[]>([]);
  const [counters, setCounters] = useState<CERCounters | null>(null);
  const [kpis, setKPIs] = useState<CERKPIs | null>(null);
  const [finance, setFinance] = useState<CERFinance | null>(null);
  const [settings, setSettings] = useState<CERIncentiveSettings | null>(null);
  const [investors, setInvestors] = useState<CERUnitInvestor[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (projectId) {
      loadProjectData(projectId);
    }
  }, [projectId]);

  const loadProjectData = async (projectId: string) => {
    try {
      setLoading(true);
      const [proj, mems, unt, hourly, memRes, cnt, fin, set] = await Promise.all([
        getCERProject(projectId),
        getCERMembers(projectId),
        getCERUnits(projectId),
        getHourlyResults(projectId),
        getMemberResults(projectId),
        getCounters(projectId),
        getFinance(projectId).catch(() => null),
        getIncentiveSettings(projectId).catch(() => null),
      ]);

      setProject(proj);
      setMembers(mems);
      setUnits(unt);
      setHourlyResults(hourly);
      setMemberResults(memRes);
      setCounters(cnt);
      setFinance(fin);
      setSettings(set);

      try {
        const allInvestors = (await Promise.all(unt.map(u => getUnitInvestors(u.id)))).flat();
        setInvestors(allInvestors);
      } catch {
        setInvestors([]);
      }

      if (hourly.length > 0 && memRes.length > 0) {
        calculateKPIs(hourly, memRes);
      }
    } catch (error) {
      console.error('Errore nel caricamento dati CER:', error);
    } finally {
      setLoading(false);
    }
  };

  const calculateKPIs = (hourly: CERResultsHourly[], memberRes: CERResultsMemberYear[]) => {
    const totalProduction = hourly.reduce((sum, h) => sum + h.inj_kwh, 0);
    const totalConsumption = hourly.reduce((sum, h) => sum + h.draw_kwh, 0);
    const totalEc = hourly.reduce((sum, h) => sum + h.ec_kwh, 0);
    const totalEacv = hourly.reduce((sum, h) => sum + h.eacv_kwh, 0);
    const totalEaci = hourly.reduce((sum, h) => sum + h.eaci_kwh, 0);
    const totalTp = hourly.reduce((sum, h) => sum + h.tp_eur, 0);
    const totalArera = hourly.reduce((sum, h) => sum + h.arera_eur, 0);
    const totalPz = hourly.reduce((sum, h) => sum + h.pz_eur, 0);

    setKPIs({
      total_production_kwh: totalProduction,
      total_consumption_kwh: totalConsumption,
      total_ec_kwh: totalEc,
      total_eacv_kwh: totalEacv,
      total_eaci_kwh: totalEaci,
      total_tp_eur: totalTp,
      total_arera_eur: totalArera,
      total_pz_eur: totalPz,
      total_incentives_eur: totalTp + totalArera + totalPz,
      self_sufficiency_pct: totalConsumption > 0 ? (totalEc / totalConsumption) * 100 : 0,
      self_consumption_pct: totalProduction > 0 ? (totalEc / totalProduction) * 100 : 0,
      co2_avoided_kg: totalProduction * 0.4,
    });
  };

  const getMonthlyData = () => {
    const monthlyData: any[] = [];
    const hoursPerMonth = [744, 672, 744, 720, 744, 720, 744, 744, 720, 744, 720, 744];

    let currentHour = 0;
    for (let month = 0; month < 12; month++) {
      const hoursInMonth = hoursPerMonth[month];
      const monthHours = hourlyResults.slice(currentHour, currentHour + hoursInMonth);
      currentHour += hoursInMonth;

      monthlyData.push({
        month: new Date(2024, month).toLocaleDateString('it-IT', { month: 'short' }),
        produzione: monthHours.reduce((sum, h) => sum + h.inj_kwh, 0) / 1000,
        consumo: monthHours.reduce((sum, h) => sum + h.draw_kwh, 0) / 1000,
        ec: monthHours.reduce((sum, h) => sum + h.ec_kwh, 0) / 1000,
        tp: monthHours.reduce((sum, h) => sum + h.tp_eur, 0),
        arera: monthHours.reduce((sum, h) => sum + h.arera_eur, 0),
        pz: monthHours.reduce((sum, h) => sum + h.pz_eur, 0),
      });
    }
    return monthlyData;
  };

  if (loading) {
    return <div className="loading">Caricamento dati CER...</div>;
  }

  if (!project) {
    return <div>Progetto non trovato</div>;
  }

  const monthlyData = hourlyResults.length > 0 ? getMonthlyData() : [];
  const hasResults = hourlyResults.length > 0 && memberResults.length > 0;

  return (
    <div className="cer-dashboard">
      <div className="dashboard-header-top">
        <button onClick={onNavigateToHome} className="btn-back">
          ← Torna ai Progetti CER
        </button>
      </div>
      <div className="dashboard-header">
        <div className="dashboard-header-left">
          <h1>{project.name}</h1>
          <div className="project-badges">
            <span className="badge">{project.type}</span>
            {project.constituted && <span className="badge success">Costituita</span>}
          </div>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button
            onClick={() => {
              alert('Funzionalità di esportazione PDF in arrivo!\n\nSarà possibile generare un report completo con:\n- KPI principali\n- Grafici mensili\n- Riparto incentivi per membro\n- Dati economici\n- Configurazione impianti e batterie');
            }}
            className="btn-secondary"
          >
            📄 Esporta Report PDF
          </button>
          {onNavigateToEdit && (
            <button
              onClick={() => onNavigateToEdit(projectId)}
              className="btn-primary"
            >
              ✏️ Modifica Progetto
            </button>
          )}
        </div>
      </div>

      {!hasResults && (
        <div className="empty-state">
          <h2>Progetto CER Creato</h2>
          <p>Il progetto è stato creato con successo. I calcoli verranno eseguiti a breve.</p>
          <div className="project-info">
            <h3>Informazioni Progetto</h3>
            <div className="info-grid">
              <div className="info-item">
                <span>Tipo:</span>
                <strong>{project.type}</strong>
              </div>
              <div className="info-item">
                <span>Provincia:</span>
                <strong>{project.province || 'N/A'}</strong>
              </div>
              <div className="info-item">
                <span>Comune:</span>
                <strong>{project.comune || 'N/A'}</strong>
              </div>
              <div className="info-item">
                <span>Stessa Cabina Primaria:</span>
                <strong>{project.same_primary_substation ? 'Sì' : 'No'}</strong>
              </div>
            </div>
            <div className="members-units-summary">
              <h4>Membri: {members.length}</h4>
              <ul>
                {members.map(m => (
                  <li key={m.id}>{m.name} - {m.type}</li>
                ))}
              </ul>
              <h4>Impianti: {units.length}</h4>
              <ul>
                {units.map(u => (
                  <li key={u.id}>{u.tech} - {u.kwp} kWp</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {kpis && hasResults && (
        <div className="kpi-grid">
          <div className="kpi-card">
            <h3>Produzione Totale</h3>
            <div className="kpi-value">{(kpis.total_production_kwh / 1000).toFixed(1)} MWh</div>
          </div>
          <div className="kpi-card">
            <h3>Consumo Totale</h3>
            <div className="kpi-value">{(kpis.total_consumption_kwh / 1000).toFixed(1)} MWh</div>
          </div>
          <div className="kpi-card">
            <h3>Energia Condivisa (EC)</h3>
            <div className="kpi-value">{(kpis.total_ec_kwh / 1000).toFixed(1)} MWh</div>
          </div>
          <div className="kpi-card">
            <h3>Autosufficienza</h3>
            <div className="kpi-value">{kpis.self_sufficiency_pct.toFixed(1)}%</div>
          </div>
          <div className="kpi-card">
            <h3>Autoconsumo</h3>
            <div className="kpi-value">{kpis.self_consumption_pct.toFixed(1)}%</div>
          </div>
          <div className="kpi-card">
            <h3>Incentivi Totali</h3>
            <div className="kpi-value">{kpis.total_incentives_eur.toFixed(2)} €</div>
          </div>
          <div className="kpi-card">
            <h3>TIP (TP)</h3>
            <div className="kpi-value">{kpis.total_tp_eur.toFixed(2)} €</div>
          </div>
          <div className="kpi-card">
            <h3>ARERA</h3>
            <div className="kpi-value">{kpis.total_arera_eur.toFixed(2)} €</div>
          </div>
          <div className="kpi-card">
            <h3>PZ (Valorizzazione)</h3>
            <div className="kpi-value">{kpis.total_pz_eur.toFixed(2)} €</div>
          </div>
          <div className="kpi-card">
            <h3>CO₂ Evitata</h3>
            <div className="kpi-value">{(kpis.co2_avoided_kg / 1000).toFixed(1)} t</div>
          </div>
        </div>
      )}

      {project && (
        <CERFinancialKPICards
          project={project}
          finance={finance}
          settings={settings}
          hourlyResults={hourlyResults}
          memberResults={memberResults}
          members={members}
          units={units}
          investors={investors}
        />
      )}

      {project && finance && settings && hourlyResults.length > 0 && memberResults.length > 0 && (
        <CERSensitivityPanel
          baseInput={{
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
          }}
        />
      )}

      {counters && (
        <div className="counters-section">
          <h2>Contatori Capacità</h2>
          <div className="counters-grid">
            <div className="counter-card">
              <h3>% Nuova Capacità (≥16/12/2021)</h3>
              <div className="counter-value">{counters.pct_new_capacity?.toFixed(1)}%</div>
            </div>
            <div className="counter-card">
              <h3>Potenza Incentivabile</h3>
              <div className="counter-value">{counters.incentivable_capacity_kw?.toFixed(1)} kW</div>
            </div>
          </div>
        </div>
      )}

      {monthlyData.length > 0 && (
        <>
          <div className="chart-section">
            <h2>Produzione vs Consumo (Mensile)</h2>
            <ResponsiveContainer width="100%" height={350}>
              <AreaChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis label={{ value: 'MWh', angle: -90, position: 'insideLeft' }} />
                <Tooltip />
                <Legend />
                <Area type="monotone" dataKey="produzione" stackId="1" stroke="#22c55e" fill="#22c55e" fillOpacity={0.6} name="Produzione" />
                <Area type="monotone" dataKey="ec" stackId="2" stroke="#f59e0b" fill="#f59e0b" fillOpacity={0.7} name="Energia Condivisa" />
                <Area type="monotone" dataKey="consumo" stackId="3" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.6} name="Consumo" />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="chart-section">
            <h2>Incentivi Mensili</h2>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis label={{ value: '€', angle: -90, position: 'insideLeft' }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="tp" fill="#22c55e" name="TIP (TP)" />
                <Bar dataKey="arera" fill="#3b82f6" name="ARERA" />
                <Bar dataKey="pz" fill="#f59e0b" name="PZ" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </>
      )}

      {memberResults.length > 0 && (
        <div className="members-results-section">
          <h2>Riparto Incentivi per Membro</h2>
          <table className="results-table">
            <thead>
              <tr>
                <th>Membro</th>
                <th>EC (kWh)</th>
                <th>TIP (€)</th>
                <th>ARERA (€)</th>
                <th>PZ (€)</th>
                <th>Totale (€)</th>
                <th>Note</th>
              </tr>
            </thead>
            <tbody>
              {memberResults.map((result) => {
                const member = members.find((m) => m.id === result.member_id);
                const total = result.tp_eur_alloc + result.arera_eur_alloc + result.pz_eur_alloc;
                const memberUnit = units.find(u => u.member_id === result.member_id);

                return (
                  <tr key={result.member_id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        {member?.name || 'N/A'}
                        {member?.type === 'producer' && (
                          <span style={{ padding: '2px 8px', borderRadius: '12px', fontSize: '11px', fontWeight: 'bold', backgroundColor: '#22c55e', color: 'white' }}>
                            ⚡ Produttore
                          </span>
                        )}
                        {member?.type === 'prosumer' && (
                          <span style={{ padding: '2px 8px', borderRadius: '12px', fontSize: '11px', fontWeight: 'bold', backgroundColor: '#f59e0b', color: 'white' }}>
                            ⚡ Prosumer
                          </span>
                        )}
                        {member?.type === 'consumer' && (
                          <span style={{ padding: '2px 8px', borderRadius: '12px', fontSize: '11px', fontWeight: 'bold', backgroundColor: '#3b82f6', color: 'white' }}>
                            👤 Consumer
                          </span>
                        )}
                        {memberUnit && (
                          <span style={{ padding: '2px 8px', borderRadius: '12px', fontSize: '11px', backgroundColor: '#e5e7eb', color: '#374151' }}>
                            {memberUnit.kwp} kWp
                          </span>
                        )}
                      </div>
                    </td>
                    <td>{result.ec_kwh_alloc.toFixed(0)}</td>
                    <td>{result.tp_eur_alloc.toFixed(2)}</td>
                    <td>{result.arera_eur_alloc.toFixed(2)}</td>
                    <td>{result.pz_eur_alloc.toFixed(2)}</td>
                    <td><strong>{total.toFixed(2)}</strong></td>
                    <td>{result.notes || ''}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <div className="members-units-section">
        <div className="section">
          <h2>Membri ({members.length})</h2>
          <ul>
            {members.map((member) => (
              <li key={member.id}>
                {member.name} - {member.type} ({member.category})
                {member.enterprise_flag && <span className="badge">Impresa</span>}
              </li>
            ))}
          </ul>
        </div>

        <div className="section">
          <h2>Impianti ({units.length})</h2>
          <ul>
            {units.map((unit) => (
              <li key={unit.id}>
                {unit.tech} - {unit.kwp} kWp
                {unit.eligible_tip && <span className="badge success">TIP Eleggibile</span>}
                {unit.po_kw > 0 && <span className="badge warning">Po: {unit.po_kw} kW</span>}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
