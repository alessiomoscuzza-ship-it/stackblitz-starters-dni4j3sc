import React, { useState } from 'react';
import { CERProject, CERType } from '../types';

interface Props {
  data?: Partial<CERProject>;
  onUpdate: (data: Partial<CERProject>) => void;
  onNext: () => void;
}

export function CERWizardStep1({ data, onUpdate, onNext }: Props) {
  const [formData, setFormData] = useState<Partial<CERProject>>(data || {
    type: 'CER',
    same_primary_substation: true,
    constituted: false,
  });

  const handleChange = (field: keyof CERProject, value: any) => {
    const updated = { ...formData, [field]: value };
    setFormData(updated);
    onUpdate(updated);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.type) {
      alert('Compila tutti i campi obbligatori');
      return;
    }
    onNext();
  };

  return (
    <form onSubmit={handleSubmit} className="cer-wizard-step">
      <h2>Dati Generali del Progetto CER</h2>

      <div className="form-group">
        <label htmlFor="name">Nome Progetto *</label>
        <input
          id="name"
          type="text"
          value={formData.name || ''}
          onChange={(e) => handleChange('name', e.target.value)}
          required
        />
      </div>

      <div className="form-group">
        <label htmlFor="type">Tipo Configurazione *</label>
        <select
          id="type"
          value={formData.type || 'CER'}
          onChange={(e) => handleChange('type', e.target.value as CERType)}
          required
        >
          <option value="CER">CER - Comunità Energetica Rinnovabile</option>
          <option value="GAC">GAC - Gruppo di Autoconsumatori</option>
          <option value="AID">AID - Autoconsumo Individuale a Distanza</option>
        </select>
        <small className="help-text">
          {formData.type === 'CER' && 'Comunità aperta, diversi POD sotto stessa cabina primaria'}
          {formData.type === 'GAC' && 'Gruppo chiuso nello stesso edificio/condominio'}
          {formData.type === 'AID' && 'Singolo produttore-consumatore con POD separati'}
        </small>
      </div>

      {formData.type && (
        <div style={{
          padding: '16px',
          marginTop: '16px',
          borderRadius: '8px',
          backgroundColor: formData.type === 'CER' ? '#f0fdf4' : formData.type === 'GAC' ? '#eff6ff' : '#fef3c7',
          border: `2px solid ${formData.type === 'CER' ? '#22c55e' : formData.type === 'GAC' ? '#3b82f6' : '#f59e0b'}`,
        }}>
          <h4 style={{ marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            {formData.type === 'CER' && '🌍 Caratteristiche CER'}
            {formData.type === 'GAC' && '🏢 Caratteristiche GAC'}
            {formData.type === 'AID' && '⚡ Caratteristiche AID'}
          </h4>

          {formData.type === 'CER' && (
            <ul style={{ marginLeft: '20px', lineHeight: '1.8' }}>
              <li><strong>Membri:</strong> Possono essere persone fisiche, PMI, enti territoriali, ecc.</li>
              <li><strong>Ubicazione:</strong> Impianti sotto la stessa cabina primaria AT/MT</li>
              <li><strong>Calcolo EC:</strong> Min(Produzione_totale, Consumo_totale) orario</li>
              <li><strong>Incentivi:</strong> TIP (se impianto post 16/12/2021) + ARERA + PZ</li>
              <li><strong>Riparto:</strong> Flessibile (pro-rata consumi, quote fisse, priorità, investimento)</li>
            </ul>
          )}

          {formData.type === 'GAC' && (
            <ul style={{ marginLeft: '20px', lineHeight: '1.8' }}>
              <li><strong>Membri:</strong> Utenze nello stesso edificio/condominio</li>
              <li><strong>Ubicazione:</strong> Stesso edificio, sotto stessa cabina secondaria MT/BT</li>
              <li><strong>Calcolo EC:</strong> Min(Produzione_totale, Consumo_totale) orario aggregato</li>
              <li><strong>Incentivi:</strong> TIP (se impianto post 16/12/2021) + ARERA + PZ</li>
              <li><strong>Riparto:</strong> Tipicamente flat (millesimi) o pro-quota consumi</li>
              <li><strong>Vincolo:</strong> Impianto tipicamente condominiale (es. tetto condominiale)</li>
            </ul>
          )}

          {formData.type === 'AID' && (
            <ul style={{ marginLeft: '20px', lineHeight: '1.8' }}>
              <li><strong>Soggetto:</strong> Unico titolare (persona fisica o giuridica)</li>
              <li><strong>POD:</strong> POD produzione (es. garage) e POD consumo (es. abitazione) separati</li>
              <li><strong>Ubicazione:</strong> POD sotto la stessa cabina primaria AT/MT</li>
              <li><strong>Calcolo EC:</strong> Min(Produzione, Consumo) orario del singolo soggetto</li>
              <li><strong>Incentivi:</strong> TIP (se impianto post 16/12/2021) + ARERA + PZ</li>
              <li><strong>Riparto:</strong> Non necessario (unico beneficiario)</li>
            </ul>
          )}
        </div>
      )}

      <div className="form-group">
        <label>
          <input
            type="checkbox"
            checked={formData.constituted || false}
            onChange={(e) => handleChange('constituted', e.target.checked)}
          />
          {' '}CER già costituita
        </label>
      </div>

      {formData.constituted && (
        <div className="form-group">
          <label htmlFor="date_constitution">Data Costituzione</label>
          <input
            id="date_constitution"
            type="date"
            value={formData.date_constitution || ''}
            onChange={(e) => handleChange('date_constitution', e.target.value)}
          />
          <small className="help-text">
            Impianti entrati in esercizio entro 24 mesi prima della costituzione possono essere eleggibili
          </small>
        </div>
      )}

      <div className="form-group">
        <label htmlFor="province">Provincia</label>
        <input
          id="province"
          type="text"
          value={formData.province || ''}
          onChange={(e) => handleChange('province', e.target.value)}
          placeholder="es. Roma"
        />
      </div>

      <div className="form-group">
        <label htmlFor="comune">Comune</label>
        <input
          id="comune"
          type="text"
          value={formData.comune || ''}
          onChange={(e) => handleChange('comune', e.target.value)}
          placeholder="es. Roma"
        />
        <small className="help-text">
          Comune con popolazione &lt;50.000 abitanti è eleggibile per contributi PNRR
        </small>
      </div>

      <div className="form-group">
        <label htmlFor="zona_mercato">Zona di Mercato</label>
        <select
          id="zona_mercato"
          value={formData.zona_mercato || ''}
          onChange={(e) => handleChange('zona_mercato', e.target.value)}
        >
          <option value="">Seleziona zona</option>
          <option value="NORD">NORD - Nord Italia</option>
          <option value="CNOR">CNOR - Centro-Nord</option>
          <option value="CSUD">CSUD - Centro-Sud</option>
          <option value="SUD">SUD - Sud Italia</option>
          <option value="SICI">SICI - Sicilia</option>
          <option value="SARD">SARD - Sardegna</option>
        </select>
        <small className="help-text">
          Determina la maggiorazione zonale TIP: Nord +1 c€/kWh, Centro +0.4 c€/kWh, Sud 0 c€/kWh
        </small>
      </div>

      <div className="form-group">
        <label>
          <input
            type="checkbox"
            checked={formData.same_primary_substation !== false}
            onChange={(e) => handleChange('same_primary_substation', e.target.checked)}
          />
          {' '}Tutti i POD sotto la stessa Cabina Primaria
        </label>
        <small className="help-text">
          Obbligatorio per CER. Se non verificato, EACV (contributo ARERA) sarà 0
        </small>
      </div>

      <div className="form-actions">
        <button type="submit" className="btn-primary">
          Avanti
        </button>
      </div>
    </form>
  );
}
