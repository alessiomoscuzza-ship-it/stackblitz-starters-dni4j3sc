import React from 'react';
import { CERMember, CERUnit } from '../types';

export function CERWizardStep3({ projectId, members, units, onUpdate, onNext, onBack }: any) {
  return (
    <div className="cer-wizard-step">
      <h2>Impianti (UP)</h2>
      <p>Configurazione impianti di produzione (PV/WIND/HYDRO)</p>
      <div className="form-actions">
        <button onClick={onBack} className="btn-secondary">Indietro</button>
        <button onClick={onNext} className="btn-primary">Avanti</button>
      </div>
    </div>
  );
}

export function CERWizardStep4({ projectId, members, units, profiles, onUpdate, onNext, onBack }: any) {
  return (
    <div className="cer-wizard-step">
      <h2>Profili Orari (8760 ore)</h2>
      <p>Carica o genera profili di consumo e produzione</p>
      <div className="form-actions">
        <button onClick={onBack} className="btn-secondary">Indietro</button>
        <button onClick={onNext} className="btn-primary">Avanti</button>
      </div>
    </div>
  );
}

export function CERWizardStep5({ projectData, settings, onUpdate, onNext, onBack }: any) {
  return (
    <div className="cer-wizard-step">
      <h2>Parametri Incentivi</h2>
      <p>TIP, ARERA, PZ, PNRR</p>
      <div className="form-actions">
        <button onClick={onBack} className="btn-secondary">Indietro</button>
        <button onClick={onNext} className="btn-primary">Avanti</button>
      </div>
    </div>
  );
}

export function CERWizardStep6({ members, allocation, onUpdate, onNext, onBack }: any) {
  return (
    <div className="cer-wizard-step">
      <h2>Regole di Riparto</h2>
      <p>Pro-rata, quote fisse, priorità</p>
      <div className="form-actions">
        <button onClick={onBack} className="btn-secondary">Indietro</button>
        <button onClick={onNext} className="btn-primary">Avanti</button>
      </div>
    </div>
  );
}

export function CERWizardStep7({ finance, onUpdate, onFinish, onBack, isCalculating }: any) {
  return (
    <div className="cer-wizard-step">
      <h2>Finanza & Calcola</h2>
      <p>CAPEX, OPEX, WACC, vita utile</p>
      <div className="form-actions">
        <button onClick={onBack} className="btn-secondary">Indietro</button>
        <button onClick={onFinish} className="btn-primary" disabled={isCalculating}>
          {isCalculating ? 'Calcolo in corso...' : 'Calcola e Crea Progetto'}
        </button>
      </div>
    </div>
  );
}
