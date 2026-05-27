import React, { useState, useEffect } from 'react';
import { CERFinancialPreview } from './CERFinancialPreview';
import type { CERMember, CERIncentiveSettings } from '../types';

interface FinanceData {
  capex_total: number;
  capex_per_kwp?: number;
  opex_annual: number;
  opex_percentage: number;
  wacc: number;
  lifetime_years: number;
  include_pnrr: boolean;
  pnrr_contribution?: number;
}

interface Props {
  projectData?: any;
  units?: any[];
  members?: Partial<CERMember>[];
  settings?: Partial<CERIncentiveSettings>;
  finance?: Partial<FinanceData>;
  onUpdate: (finance: Partial<FinanceData>) => void;
  onFinish: () => void;
  onBack: () => void;
  isCalculating: boolean;
}

export function CERWizardStep7({
  projectData,
  units = [],
  members = [],
  settings = {},
  finance,
  onUpdate,
  onFinish,
  onBack,
  isCalculating
}: Props) {
  const [localFinance, setLocalFinance] = useState<Partial<FinanceData>>({
    capex_total: 0,
    capex_per_kwp: 1200,
    opex_annual: 0,
    opex_percentage: 1.5,
    wacc: 5,
    lifetime_years: 25,
    include_pnrr: false,
    ...finance,
  });

  const [usePerKwp, setUsePerKwp] = useState(true);

  const totalKwp = Array.isArray(units)
    ? units.reduce((sum, unit) => sum + (unit?.kwp || 0), 0)
    : 0;

  useEffect(() => {
    if (usePerKwp && localFinance.capex_per_kwp && !isNaN(localFinance.capex_per_kwp) && !isNaN(totalKwp)) {
      const capex = localFinance.capex_per_kwp * totalKwp;
      setLocalFinance(prev => ({ ...prev, capex_total: capex }));
    }
  }, [usePerKwp, localFinance.capex_per_kwp, totalKwp]);

  useEffect(() => {
    if (localFinance.opex_percentage && localFinance.capex_total &&
        !isNaN(localFinance.opex_percentage) && !isNaN(localFinance.capex_total)) {
      const opex = (localFinance.capex_total * localFinance.opex_percentage) / 100;
      setLocalFinance(prev => ({ ...prev, opex_annual: opex }));
    }
  }, [localFinance.opex_percentage, localFinance.capex_total]);

  const handleChange = (field: keyof FinanceData, value: any) => {
    const updated = { ...localFinance, [field]: value };
    setLocalFinance(updated);
    onUpdate(updated);
  };

  const handleFinish = () => {
    if (!localFinance.capex_total || localFinance.capex_total <= 0) {
      alert('Inserisci il CAPEX totale');
      return;
    }
    if (!localFinance.lifetime_years || localFinance.lifetime_years <= 0) {
      alert('Inserisci la durata del progetto');
      return;
    }
    onUpdate(localFinance);
    onFinish();
  };

  return (
    <div className="cer-wizard-step">
      <h2>Finanza & Calcola</h2>
      <p className="help-text">
        Configura i parametri finanziari per il calcolo economico del progetto CER.
        Il sistema calcolerà VAN, TIR, PBT e flussi di cassa per 25 anni.
      </p>

      <div className="finance-config">
        <div className="finance-section">
          <h3>Investimento Iniziale (CAPEX)</h3>
          <p className="help-text-small">
            Costo totale degli impianti fotovoltaici e infrastruttura CER.
          </p>

          <div className="form-group">
            <label>
              <input
                type="radio"
                checked={usePerKwp}
                onChange={() => setUsePerKwp(true)}
              />
              {' '}Calcola per kWp installato
            </label>
            <label>
              <input
                type="radio"
                checked={!usePerKwp}
                onChange={() => setUsePerKwp(false)}
              />
              {' '}Inserisci CAPEX totale
            </label>
          </div>

          {usePerKwp ? (
            <>
              <div className="form-group">
                <label>CAPEX per kWp (€/kWp)</label>
                <input
                  type="number"
                  step="1"
                  value={localFinance.capex_per_kwp || ''}
                  onChange={(e) => handleChange('capex_per_kwp', parseFloat(e.target.value) || 0)}
                />
                <small className="help-text">
                  Tipico: 900-1.500 €/kWp (varia con dimensione e qualità)
                </small>
              </div>
              <div className="calculated-value">
                <span>Potenza totale:</span>
                <strong>{totalKwp.toFixed(2)} kWp</strong>
              </div>
              <div className="calculated-value">
                <span>CAPEX calcolato:</span>
                <strong>{(localFinance.capex_total || 0).toLocaleString('it-IT')} €</strong>
              </div>
            </>
          ) : (
            <div className="form-group">
              <label>CAPEX Totale (€)</label>
              <input
                type="number"
                step="1"
                value={localFinance.capex_total || ''}
                onChange={(e) => handleChange('capex_total', parseFloat(e.target.value) || 0)}
              />
            </div>
          )}
        </div>

        <div className="finance-section">
          <h3>Costi Operativi (OPEX)</h3>
          <p className="help-text-small">
            Manutenzione, assicurazione, gestione amministrativa CER.
          </p>

          <div className="form-group">
            <label>OPEX Annuale (% del CAPEX)</label>
            <input
              type="number"
              step="0.1"
              value={localFinance.opex_percentage || ''}
              onChange={(e) => handleChange('opex_percentage', parseFloat(e.target.value) || 0)}
            />
            <small className="help-text">
              Tipico: 1-2% del CAPEX (include O&M, assicurazioni, gestione)
            </small>
          </div>

          <div className="calculated-value">
            <span>OPEX Annuale calcolato:</span>
            <strong>{(localFinance.opex_annual || 0).toLocaleString('it-IT')} €/anno</strong>
          </div>
        </div>

        <div className="finance-section">
          <h3>Parametri Finanziari</h3>

          <div className="form-row">
            <div className="form-group">
              <label>WACC - Costo del Capitale (%)</label>
              <input
                type="number"
                step="0.1"
                value={localFinance.wacc || ''}
                onChange={(e) => handleChange('wacc', parseFloat(e.target.value) || 0)}
              />
              <small className="help-text">
                Tasso di sconto per VAN (tipico 3-7%)
              </small>
            </div>

            <div className="form-group">
              <label>Durata Progetto (anni)</label>
              <input
                type="number"
                value={localFinance.lifetime_years || ''}
                onChange={(e) => handleChange('lifetime_years', parseInt(e.target.value) || 0)}
              />
              <small className="help-text">
                Tipico: 20-25 anni (durata incentivi TIP: 20 anni)
              </small>
            </div>
          </div>
        </div>

        {projectData?.pnrr_applicable && (
          <div className="finance-section pnrr-section">
            <h3>Contributo PNRR</h3>
            <p className="help-text-small">
              Contributo a fondo perduto per CER in comuni sotto 5.000 abitanti.
            </p>

            <div className="form-group">
              <label>
                <input
                  type="checkbox"
                  checked={localFinance.include_pnrr || false}
                  onChange={(e) => handleChange('include_pnrr', e.target.checked)}
                />
                {' '}Applica contributo PNRR
              </label>
            </div>

            {localFinance.include_pnrr && (
              <div className="form-group">
                <label>Contributo PNRR (€)</label>
                <input
                  type="number"
                  step="1"
                  value={localFinance.pnrr_contribution || ''}
                  onChange={(e) => handleChange('pnrr_contribution', parseFloat(e.target.value) || 0)}
                />
                <small className="help-text">
                  Max 40% del CAPEX eleggibile
                </small>
              </div>
            )}
          </div>
        )}

        <div className="finance-summary">
          <h3>Riepilogo Finanziario</h3>
          <div className="summary-grid">
            <div className="summary-item">
              <span>CAPEX Totale:</span>
              <strong>{(localFinance.capex_total || 0).toLocaleString('it-IT')} €</strong>
            </div>
            <div className="summary-item">
              <span>OPEX Annuale:</span>
              <strong>{(localFinance.opex_annual || 0).toLocaleString('it-IT')} €/anno</strong>
            </div>
            <div className="summary-item">
              <span>WACC:</span>
              <strong>{localFinance.wacc || 0}%</strong>
            </div>
            <div className="summary-item">
              <span>Durata:</span>
              <strong>{localFinance.lifetime_years || 0} anni</strong>
            </div>
            {localFinance.include_pnrr && localFinance.pnrr_contribution && (
              <div className="summary-item highlight">
                <span>Contributo PNRR:</span>
                <strong>{(localFinance.pnrr_contribution || 0).toLocaleString('it-IT')} €</strong>
              </div>
            )}
          </div>

          {localFinance.include_pnrr && localFinance.pnrr_contribution && (
            <div className="net-investment">
              <span>Investimento Netto:</span>
              <strong className="highlight">
                {((localFinance.capex_total || 0) - (localFinance.pnrr_contribution || 0)).toLocaleString('it-IT')} €
              </strong>
            </div>
          )}
        </div>

        <div className="calculation-info">
          <h4>Il calcolo includerà:</h4>
          <ul>
            <li>✓ Simulazione oraria 8760 ore/anno</li>
            <li>✓ Calcolo energia condivisa (EC)</li>
            <li>✓ Ricavi da TIP, ARERA, PZ</li>
            <li>✓ Riparto benefici tra membri</li>
            <li>✓ Flussi di cassa 25 anni</li>
            <li>✓ VAN, TIR, Payback Time</li>
            <li>✓ Dashboard risultati e grafici</li>
          </ul>
        </div>

        <CERFinancialPreview
          units={units}
          members={members}
          settings={settings}
          finance={localFinance}
        />
      </div>

      <div className="form-actions">
        <button onClick={onBack} className="btn-secondary">
          Indietro
        </button>
        <button
          onClick={handleFinish}
          className="btn-primary"
          disabled={isCalculating}
        >
          {isCalculating ? 'Calcolo in corso...' : '🚀 Calcola e Crea Progetto'}
        </button>
      </div>
    </div>
  );
}
