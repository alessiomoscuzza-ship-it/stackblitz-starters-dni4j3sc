import React, { useState, useEffect } from 'react';
import { CERIncentiveSettings } from '../types';

interface Props {
  projectData?: any;
  settings?: Partial<CERIncentiveSettings>;
  onUpdate: (settings: Partial<CERIncentiveSettings>) => void;
  onNext: () => void;
  onBack: () => void;
}

export function CERWizardStep5({ projectData, settings, onUpdate, onNext, onBack }: Props) {
  const [localSettings, setLocalSettings] = useState<Partial<CERIncentiveSettings>>({
    tip_eur_mwh: 100,
    arera_eur_mwh: 8,
    pz_eur_mwh: 0,
    pnrr_eur_mwh: 0,
    pnrr_applicable: false,
    use_actual_pz_prices: false,
    pz_prices_file: null,
    ...settings,
  });

  useEffect(() => {
    if (projectData?.type === 'CER') {
      setLocalSettings(prev => ({
        ...prev,
        tip_eur_mwh: 100,
        arera_eur_mwh: 8,
      }));
    } else if (projectData?.type === 'CAR') {
      setLocalSettings(prev => ({
        ...prev,
        tip_eur_mwh: 100,
        arera_eur_mwh: 0,
      }));
    }
  }, [projectData?.type]);

  const handleChange = (field: keyof CERIncentiveSettings, value: any) => {
    const updated = { ...localSettings, [field]: value };
    setLocalSettings(updated);
    onUpdate(updated);
  };

  const handleNext = () => {
    if (!localSettings.tip_eur_mwh || localSettings.tip_eur_mwh <= 0) {
      alert('Inserisci il valore TIP');
      return;
    }
    onNext();
  };

  return (
    <div className="cer-wizard-step">
      <h2>Parametri Incentivi</h2>
      <p className="help-text">
        Configura i valori degli incentivi per l'energia condivisa.
        TIP e ARERA sono i principali ricavi della CER.
      </p>

      <div className="incentives-config">
        <div className="incentive-section">
          <h3>Tariffa Incentivante Produzione (TIP)</h3>
          <p className="help-text-small">
            Corrispettivo riconosciuto dal GSE per ogni MWh di energia condivisa.
            Valore tipico: 100-110 €/MWh per 20 anni.
          </p>
          <div className="form-group">
            <label>TIP (€/MWh) *</label>
            <input
              type="number"
              step="0.01"
              value={localSettings.tip_eur_mwh || ''}
              onChange={(e) => handleChange('tip_eur_mwh', parseFloat(e.target.value) || 0)}
            />
            <small className="help-text">
              {projectData?.type === 'CER' ? 'CER: ~100-110 €/MWh' : 'CAR: ~100 €/MWh'}
            </small>
          </div>
        </div>

        <div className="incentive-section">
          <h3>Corrispettivo ARERA</h3>
          <p className="help-text-small">
            Restituzione oneri di rete per l'energia autoconsumata virtualmente.
            Solo per CER, non per CAR.
          </p>
          <div className="form-group">
            <label>ARERA (€/MWh)</label>
            <input
              type="number"
              step="0.01"
              value={localSettings.arera_eur_mwh || ''}
              onChange={(e) => handleChange('arera_eur_mwh', parseFloat(e.target.value) || 0)}
              disabled={projectData?.type === 'CAR'}
            />
            <small className="help-text">
              {projectData?.type === 'CER' ? 'CER: ~8 €/MWh' : 'CAR: Non applicabile'}
            </small>
          </div>
        </div>

        <div className="incentive-section">
          <h3>Prezzo Zonale (PZ)</h3>
          <p className="help-text-small">
            Valorizzazione economica dell'energia immessa in rete al prezzo zonale orario.
            Gestito tramite RID o valorizzato separatamente.
          </p>

          <div className="form-group">
            <label>
              <input
                type="checkbox"
                checked={localSettings.use_actual_pz_prices || false}
                onChange={(e) => handleChange('use_actual_pz_prices', e.target.checked)}
              />
              {' '}Usa prezzi zonali orari reali
            </label>
            <small className="help-text">
              Carica file CSV con 8760 valori €/MWh per zona {projectData?.zona_mercato || 'NORD'}
            </small>
          </div>

          {!localSettings.use_actual_pz_prices ? (
            <div className="form-group">
              <label>PZ Medio (€/MWh)</label>
              <input
                type="number"
                step="0.01"
                value={localSettings.pz_eur_mwh || ''}
                onChange={(e) => handleChange('pz_eur_mwh', parseFloat(e.target.value) || 0)}
              />
              <small className="help-text">
                Valore medio forfettario (es. 80-120 €/MWh)
              </small>
            </div>
          ) : (
            <div className="form-group">
              <label>Carica file PZ orari (CSV)</label>
              <input
                type="file"
                accept=".csv,.txt"
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    handleChange('pz_prices_file', e.target.files[0].name);
                  }
                }}
              />
              <small className="help-text">
                8760 valori orari in €/MWh
              </small>
            </div>
          )}
        </div>

        <div className="incentive-section">
          <h3>PNRR (Opzionale)</h3>
          <p className="help-text-small">
            Contributo a fondo perduto per CER in comuni sotto 5.000 abitanti.
            Massimo 40% del CAPEX, con limite specifico per potenza.
          </p>

          <div className="form-group">
            <label>
              <input
                type="checkbox"
                checked={localSettings.pnrr_applicable || false}
                onChange={(e) => handleChange('pnrr_applicable', e.target.checked)}
              />
              {' '}CER beneficia di contributo PNRR
            </label>
          </div>

          {localSettings.pnrr_applicable && (
            <div className="form-group">
              <label>Contributo PNRR (€/kWp o forfettario)</label>
              <input
                type="number"
                step="0.01"
                value={localSettings.pnrr_eur_mwh || ''}
                onChange={(e) => handleChange('pnrr_eur_mwh', parseFloat(e.target.value) || 0)}
              />
              <small className="help-text">
                Inserisci contributo totale o per kWp installato
              </small>
            </div>
          )}
        </div>

        <div className="incentive-section summary">
          <h3>Riepilogo Incentivi</h3>
          <div className="summary-grid">
            <div className="summary-item">
              <span>TIP:</span>
              <strong>{localSettings.tip_eur_mwh || 0} €/MWh</strong>
            </div>
            <div className="summary-item">
              <span>ARERA:</span>
              <strong>{localSettings.arera_eur_mwh || 0} €/MWh</strong>
            </div>
            <div className="summary-item">
              <span>PZ:</span>
              <strong>
                {localSettings.use_actual_pz_prices
                  ? 'Valori orari'
                  : `${localSettings.pz_eur_mwh || 0} €/MWh`}
              </strong>
            </div>
            <div className="summary-item">
              <span>PNRR:</span>
              <strong>
                {localSettings.pnrr_applicable ? 'Sì' : 'No'}
              </strong>
            </div>
          </div>
          <div className="total-incentive">
            <span>Totale incentivi ricorrenti:</span>
            <strong>
              {((localSettings.tip_eur_mwh || 0) + (localSettings.arera_eur_mwh || 0))} €/MWh
            </strong>
          </div>
        </div>
      </div>

      <div className="form-actions">
        <button onClick={onBack} className="btn-secondary">
          Indietro
        </button>
        <button onClick={handleNext} className="btn-primary">
          Avanti
        </button>
      </div>
    </div>
  );
}
