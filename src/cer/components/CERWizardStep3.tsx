import React, { useState } from 'react';
import { CERMember, CERUnit, CERUnitInvestor } from '../types';
import { isEligibleForTIP } from '../services/engine';

interface UnitWithInvestors extends Partial<CERUnit> {
  investors?: Partial<CERUnitInvestor>[];
}

interface Props {
  projectId?: string;
  projectData?: any;
  members: Partial<CERMember>[];
  units: UnitWithInvestors[];
  onUpdate: (units: UnitWithInvestors[]) => void;
  onNext: () => void;
  onBack: () => void;
}

export function CERWizardStep3({ projectData, members, units, onUpdate, onNext, onBack }: Props) {
  const producerMembers = members.filter(m => m.type === 'producer' || m.type === 'prosumer');

  const [editingUnit, setEditingUnit] = useState<UnitWithInvestors | null>(null);
  const [tempUnit, setTempUnit] = useState<UnitWithInvestors>({
    tech: 'PV',
    sections: 1,
    kwp: 0,
    kw_nominal: 0,
    po_kw: 0,
    rid_ceduto_referente: false,
    tilt: 30,
    azimuth: 0,
    system_losses: 14,
    shading_losses: 0,
    investors: [],
  });

  const [showInvestorsModal, setShowInvestorsModal] = useState(false);
  const [tempInvestors, setTempInvestors] = useState<Partial<CERUnitInvestor>[]>([]);

  const getMemberUnits = (memberId: string) => {
    return units.filter(u => u.member_id === memberId);
  };

  const handleAddUnit = (memberId: string) => {
    const member = members.find(m => m.id === memberId);
    setTempUnit({
      tech: 'PV',
      sections: 1,
      kwp: 0,
      kw_nominal: 0,
      po_kw: 0,
      rid_ceduto_referente: false,
      member_id: memberId,
      investors: [{ member_id: memberId, investment_share: 1.0 }],
    });
    setEditingUnit(null);
  };

  const handleEditUnit = (unit: UnitWithInvestors) => {
    setTempUnit({ ...unit, member_id: unit.member_id });
    setEditingUnit(unit);
  };

  const handleConfigureInvestors = () => {
    setTempInvestors(tempUnit.investors || []);
    setShowInvestorsModal(true);
  };

  const handleAddInvestor = () => {
    const remaining = 1 - tempInvestors.reduce((sum, inv) => sum + (inv.investment_share || 0), 0);
    if (remaining > 0) {
      setTempInvestors([
        ...tempInvestors,
        { member_id: '', investment_share: Math.max(0, remaining) }
      ]);
    }
  };

  const handleUpdateInvestor = (index: number, field: keyof CERUnitInvestor, value: any) => {
    const updated = [...tempInvestors];
    updated[index] = { ...updated[index], [field]: value };
    setTempInvestors(updated);
  };

  const handleRemoveInvestor = (index: number) => {
    setTempInvestors(tempInvestors.filter((_, i) => i !== index));
  };

  const handleSaveInvestors = () => {
    const totalShare = tempInvestors.reduce((sum, inv) => sum + (inv.investment_share || 0), 0);

    if (Math.abs(totalShare - 1.0) > 0.001) {
      alert(`Le quote di investimento devono sommare al 100%. Attuale: ${(totalShare * 100).toFixed(1)}%`);
      return;
    }

    if (tempInvestors.some(inv => !inv.member_id)) {
      alert('Seleziona tutti i membri investitori');
      return;
    }

    setTempUnit({ ...tempUnit, investors: tempInvestors });
    setShowInvestorsModal(false);
  };

  const handleSaveUnit = () => {
    if (!tempUnit.kwp || tempUnit.kwp <= 0) {
      alert('Inserisci la potenza dell\'impianto');
      return;
    }

    if (!tempUnit.investors || tempUnit.investors.length === 0) {
      alert('Configura gli investitori dell\'impianto');
      return;
    }

    const totalShare = tempUnit.investors.reduce((sum, inv) => sum + (inv.investment_share || 0), 0);
    if (Math.abs(totalShare - 1.0) > 0.001) {
      alert('Le quote di investimento devono sommare al 100%');
      return;
    }

    const commDate = tempUnit.commissioning_date ? new Date(tempUnit.commissioning_date) : new Date();
    const isPost = commDate >= new Date('2021-12-16');

    const eligible = isEligibleForTIP(
      tempUnit.commissioning_date || new Date().toISOString().split('T')[0],
      projectData?.date_constitution,
      projectData?.type || 'CER'
    );

    const newUnit: UnitWithInvestors = {
      ...tempUnit,
      id: editingUnit?.id || crypto.randomUUID(),
      kw_nominal: tempUnit.kwp || 0,
      is_post_2021_12_16: isPost,
      eligible_tip: eligible,
    };

    let updatedUnits: UnitWithInvestors[];
    if (editingUnit) {
      updatedUnits = units.map(u => u.id === editingUnit.id ? newUnit : u);
    } else {
      updatedUnits = [...units, newUnit];
    }

    onUpdate(updatedUnits);
    setTempUnit({
      tech: 'PV',
      sections: 1,
      kwp: 0,
      kw_nominal: 0,
      po_kw: 0,
      rid_ceduto_referente: false,
      tilt: 30,
      azimuth: 0,
      system_losses: 14,
      shading_losses: 0,
      investors: [],
    });
    setEditingUnit(null);
  };

  const handleCancelEdit = () => {
    setTempUnit({
      tech: 'PV',
      sections: 1,
      kwp: 0,
      kw_nominal: 0,
      po_kw: 0,
      rid_ceduto_referente: false,
      tilt: 30,
      azimuth: 0,
      system_losses: 14,
      shading_losses: 0,
      investors: [],
    });
    setEditingUnit(null);
  };

  const handleRemoveUnit = (unitId: string) => {
    onUpdate(units.filter(u => u.id !== unitId));
  };

  const canProceed = () => {
    return producerMembers.every(member => getMemberUnits(member.id!).length > 0);
  };

  const getMemberName = (memberId: string) => {
    return members.find(m => m.id === memberId)?.name || 'Sconosciuto';
  };

  return (
    <div className="cer-wizard-step">
      <h2>Configurazione Impianti FV</h2>
      <p className="help-text">
        Per ogni membro produttore o prosumer, configura gli impianti fotovoltaici.
        Puoi specificare investitori multipli per impianti co-finanziati.
      </p>

      <div className="members-units-config">
        {producerMembers.map((member) => {
          const memberUnits = getMemberUnits(member.id!);
          const isAddingForThisMember = tempUnit.member_id === member.id && !editingUnit;
          const isEditingForThisMember = editingUnit?.member_id === member.id;
          const showFormForThisMember = isAddingForThisMember || isEditingForThisMember;

          return (
            <div key={member.id} className="member-unit-section">
              <div className="member-header">
                <h3>{member.name}</h3>
                <span className="member-type-badge">{member.type}</span>
              </div>

              {memberUnits.length > 0 && (
                <div className="units-list">
                  {memberUnits.map((unit) => (
                    <div key={unit.id} className="unit-card">
                      <div className="unit-info">
                        <div className="unit-main">
                          <strong>{unit.tech} - {unit.kwp} kWp</strong>
                          {unit.eligible_tip && <span className="badge success">TIP Eleggibile</span>}
                          {unit.po_kw && unit.po_kw > 0 && (
                            <span className="badge warning">Po: {unit.po_kw} kW</span>
                          )}
                        </div>
                        {unit.commissioning_date && (
                          <div className="unit-date">
                            Data ES: {new Date(unit.commissioning_date).toLocaleDateString('it-IT')}
                          </div>
                        )}
                        {unit.investors && unit.investors.length > 1 && (
                          <div className="unit-investors">
                            <small>Co-finanziato da {unit.investors.length} membri</small>
                          </div>
                        )}
                      </div>
                      <div className="unit-actions">
                        <button
                          onClick={() => handleEditUnit(unit)}
                          className="btn-secondary-small"
                        >
                          Modifica
                        </button>
                        <button
                          onClick={() => handleRemoveUnit(unit.id!)}
                          className="btn-danger-small"
                        >
                          Rimuovi
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {!showFormForThisMember && (
                <button
                  onClick={() => handleAddUnit(member.id!)}
                  className="btn-secondary"
                >
                  + Aggiungi Impianto FV
                </button>
              )}

              {showFormForThisMember && (
                <div className="unit-form">
                  <h4>{editingUnit ? 'Modifica Impianto FV' : 'Nuovo Impianto FV'}</h4>

                  <div className="form-row">
                    <div className="form-group">
                      <label>Potenza Nominale (kWp) *</label>
                      <input
                        type="number"
                        step="0.01"
                        value={tempUnit.kwp || ''}
                        onChange={(e) => setTempUnit({ ...tempUnit, kwp: parseFloat(e.target.value) || 0 })}
                      />
                    </div>

                    <div className="form-group">
                      <label>Potenza d'Obbligo Po (kW)</label>
                      <input
                        type="number"
                        step="0.01"
                        value={tempUnit.po_kw || ''}
                        onChange={(e) => setTempUnit({ ...tempUnit, po_kw: parseFloat(e.target.value) || 0 })}
                      />
                      <small className="help-text">
                        Riduce l'energia incentivabile TIP: (P - Po)/P
                      </small>
                    </div>
                  </div>

                  <div className="form-group">
                    <label>Data Entrata in Esercizio</label>
                    <input
                      type="date"
                      value={tempUnit.commissioning_date || ''}
                      onChange={(e) => setTempUnit({ ...tempUnit, commissioning_date: e.target.value })}
                    />
                    <small className="help-text">
                      Impianti dopo il 16/12/2021 sono sempre eleggibili TIP
                    </small>
                  </div>

                  <div className="form-group">
                    <label>Numero Sezioni (per PV)</label>
                    <select
                      value={tempUnit.sections || 1}
                      onChange={(e) => setTempUnit({ ...tempUnit, sections: parseInt(e.target.value) })}
                    >
                      <option value="1">1 Sezione</option>
                      <option value="2">2 Sezioni</option>
                    </select>
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label>Inclinazione Pannelli (°)</label>
                      <input
                        type="number"
                        step="1"
                        min="0"
                        max="90"
                        value={tempUnit.tilt || 30}
                        onChange={(e) => setTempUnit({ ...tempUnit, tilt: parseFloat(e.target.value) || 30 })}
                      />
                      <small className="help-text">Default: 30° (tetto piano / ottimale)</small>
                    </div>

                    <div className="form-group">
                      <label>Orientamento (Azimuth °)</label>
                      <input
                        type="number"
                        step="1"
                        min="0"
                        max="360"
                        value={tempUnit.azimuth !== undefined ? tempUnit.azimuth : 0}
                        onChange={(e) => setTempUnit({ ...tempUnit, azimuth: parseFloat(e.target.value) || 0 })}
                      />
                      <small className="help-text">0=Sud, 90=Ovest, 180=Nord, -90/270=Est</small>
                    </div>
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label>Perdite di Sistema (%)</label>
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        max="50"
                        value={tempUnit.system_losses || 14}
                        onChange={(e) => setTempUnit({ ...tempUnit, system_losses: parseFloat(e.target.value) || 14 })}
                      />
                      <small className="help-text">Default: 14% (inverter, cavi, sporcizia)</small>
                    </div>

                    <div className="form-group">
                      <label>Perdite Ombreggiamento (%)</label>
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        max="50"
                        value={tempUnit.shading_losses || 0}
                        onChange={(e) => setTempUnit({ ...tempUnit, shading_losses: parseFloat(e.target.value) || 0 })}
                      />
                      <small className="help-text">Stimare in base ad ombre vicine</small>
                    </div>
                  </div>

                  <div className="form-group">
                    <label>Codice Provincia (es. RM, MI)</label>
                    <input
                      type="text"
                      maxLength={2}
                      value={tempUnit.province || ''}
                      onChange={(e) => setTempUnit({ ...tempUnit, province: e.target.value.toUpperCase() })}
                      placeholder="RM"
                    />
                    <small className="help-text">Per profilo solare specifico della zona</small>
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label>Latitudine</label>
                      <input
                        type="number"
                        step="0.0001"
                        value={tempUnit.latitude || ''}
                        onChange={(e) => setTempUnit({ ...tempUnit, latitude: parseFloat(e.target.value) || undefined })}
                        placeholder="41.9028"
                      />
                      <small className="help-text">Coordinate per calcolo PVGIS</small>
                    </div>

                    <div className="form-group">
                      <label>Longitudine</label>
                      <input
                        type="number"
                        step="0.0001"
                        value={tempUnit.longitude || ''}
                        onChange={(e) => setTempUnit({ ...tempUnit, longitude: parseFloat(e.target.value) || undefined })}
                        placeholder="12.4964"
                      />
                      <small className="help-text">Coordinate per calcolo PVGIS</small>
                    </div>
                  </div>

                  <div className="form-group">
                    <label>
                      <input
                        type="checkbox"
                        checked={tempUnit.rid_ceduto_referente || false}
                        onChange={(e) => setTempUnit({ ...tempUnit, rid_ceduto_referente: e.target.checked })}
                      />
                      {' '}RID ceduto al referente
                    </label>
                    <small className="help-text">
                      Il referente gestisce il Ritiro Dedicato per questo impianto
                    </small>
                  </div>

                  <div className="battery-section" style={{ marginTop: '24px', padding: '16px', backgroundColor: '#f8f9fa', borderRadius: '8px' }}>
                    <h5 style={{ marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span>🔋</span> Sistema di Accumulo (opzionale)
                    </h5>

                    <div className="form-group">
                      <label>
                        <input
                          type="checkbox"
                          checked={tempUnit.battery_enabled || false}
                          onChange={(e) => setTempUnit({ ...tempUnit, battery_enabled: e.target.checked })}
                        />
                        {' '}Abilita Sistema di Accumulo
                      </label>
                    </div>

                    {tempUnit.battery_enabled && (
                      <div className="form-row">
                        <div className="form-group">
                          <label>Capacità Batteria (kWh) *</label>
                          <input
                            type="number"
                            step="0.1"
                            min="0"
                            value={tempUnit.battery_capacity_kwh || ''}
                            onChange={(e) => setTempUnit({ ...tempUnit, battery_capacity_kwh: parseFloat(e.target.value) || 0 })}
                            placeholder="10"
                          />
                          <small className="help-text">Capacità utile della batteria</small>
                        </div>

                        <div className="form-group">
                          <label>Efficienza Roundtrip</label>
                          <input
                            type="number"
                            step="0.01"
                            min="0.5"
                            max="1"
                            value={tempUnit.battery_roundtrip_efficiency || 0.9}
                            onChange={(e) => setTempUnit({ ...tempUnit, battery_roundtrip_efficiency: parseFloat(e.target.value) || 0.9 })}
                          />
                          <small className="help-text">Efficienza carica-scarica (tipico 0.85-0.95)</small>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="capital-grant-section" style={{ marginTop: '24px', padding: '16px', backgroundColor: '#f0f9ff', borderRadius: '8px' }}>
                    <h5 style={{ marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span>💰</span> Fondo Perduto / Contributo a Capitale (opzionale)
                    </h5>

                    <div className="form-row">
                      <div className="form-group">
                        <label>Importo Fondo Perduto (€)</label>
                        <input
                          type="number"
                          step="100"
                          min="0"
                          value={tempUnit.capital_grant_amount || ''}
                          onChange={(e) => setTempUnit({ ...tempUnit, capital_grant_amount: parseFloat(e.target.value) || 0 })}
                          placeholder="0"
                        />
                        <small className="help-text">Contributo a fondo perduto ricevuto (es. PNRR, fondi regionali)</small>
                      </div>

                      <div className="form-group">
                        <label>Percentuale sul Costo (%)</label>
                        <input
                          type="number"
                          step="0.1"
                          min="0"
                          max="100"
                          value={tempUnit.capital_grant_percentage ? (tempUnit.capital_grant_percentage * 100) : ''}
                          onChange={(e) => setTempUnit({ ...tempUnit, capital_grant_percentage: parseFloat(e.target.value) / 100 || 0 })}
                          placeholder="0"
                        />
                        <small className="help-text">Percentuale del costo impianto coperta dal fondo perduto</small>
                      </div>
                    </div>
                  </div>

                  <div className="investors-section">
                    <div className="investors-header">
                      <h5>Investitori dell'Impianto</h5>
                      <button
                        onClick={handleConfigureInvestors}
                        className="btn-secondary-small"
                      >
                        Configura Investitori
                      </button>
                    </div>
                    {tempUnit.investors && tempUnit.investors.length > 0 && (
                      <div className="investors-summary">
                        {tempUnit.investors.map((inv, idx) => (
                          <div key={idx} className="investor-item">
                            <span>{getMemberName(inv.member_id!)}</span>
                            <strong>{((inv.investment_share || 0) * 100).toFixed(1)}%</strong>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="form-actions-inline">
                    <button onClick={handleCancelEdit} className="btn-secondary">
                      Annulla
                    </button>
                    <button onClick={handleSaveUnit} className="btn-primary">
                      {editingUnit ? 'Salva Modifiche' : 'Salva Impianto'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {showInvestorsModal && (
        <div className="profile-editor-modal">
          <div className="profile-editor">
            <h3>Configura Investitori</h3>
            <p className="help-text-small">
              Specifica quali membri hanno finanziato l'impianto e in che percentuale.
              Le quote devono sommare esattamente al 100%.
            </p>

            <div className="investors-config">
              {tempInvestors.map((investor, idx) => (
                <div key={idx} className="investor-row" style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr auto', gap: '12px', alignItems: 'end' }}>
                  <div className="form-group">
                    <label>Membro</label>
                    <select
                      value={investor.member_id || ''}
                      onChange={(e) => handleUpdateInvestor(idx, 'member_id', e.target.value)}
                    >
                      <option value="">Seleziona membro</option>
                      {members.map(m => (
                        <option key={m.id} value={m.id}>{m.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Quota %</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      max="100"
                      value={(investor.investment_share || 0) * 100}
                      onChange={(e) => handleUpdateInvestor(idx, 'investment_share', parseFloat(e.target.value) / 100 || 0)}
                    />
                  </div>
                  <div className="form-group">
                    <label>Detrazione %</label>
                    <input
                      type="number"
                      step="1"
                      min="0"
                      max="100"
                      value={(investor.tax_deduction_rate !== undefined ? investor.tax_deduction_rate : 0.5) * 100}
                      onChange={(e) => handleUpdateInvestor(idx, 'tax_deduction_rate', parseFloat(e.target.value) / 100 || 0)}
                      title="Percentuale di investimento detraibile (es. 50% per detrazione fiscale)"
                    />
                  </div>
                  <div className="form-group">
                    <label>Anni</label>
                    <input
                      type="number"
                      min="1"
                      max="25"
                      value={investor.tax_deduction_years || 10}
                      onChange={(e) => handleUpdateInvestor(idx, 'tax_deduction_years', parseInt(e.target.value) || 10)}
                      title="Numero di anni di detrazione fiscale"
                    />
                  </div>
                  <button
                    onClick={() => handleRemoveInvestor(idx)}
                    className="btn-danger-small"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>

            <div className="total-investment-share">
              <span>Totale:</span>
              <strong className={
                Math.abs(tempInvestors.reduce((s, i) => s + (i.investment_share || 0), 0) - 1.0) < 0.001
                  ? 'valid'
                  : 'invalid'
              }>
                {(tempInvestors.reduce((s, i) => s + (i.investment_share || 0), 0) * 100).toFixed(1)}%
              </strong>
            </div>

            <button onClick={handleAddInvestor} className="btn-secondary" style={{ marginTop: '12px' }}>
              + Aggiungi Investitore
            </button>

            <div className="form-actions-inline" style={{ marginTop: '20px' }}>
              <button onClick={() => setShowInvestorsModal(false)} className="btn-secondary">
                Annulla
              </button>
              <button onClick={handleSaveInvestors} className="btn-primary">
                Salva Investitori
              </button>
            </div>
          </div>
        </div>
      )}

      {producerMembers.length === 0 && (
        <div className="empty-state">
          <p>Nessun membro produttore o prosumer configurato.</p>
          <p>Torna allo step precedente per aggiungere membri.</p>
        </div>
      )}

      <div className="form-actions">
        <button onClick={onBack} className="btn-secondary">
          Indietro
        </button>
        <button
          onClick={onNext}
          className="btn-primary"
          disabled={!canProceed()}
        >
          Avanti
        </button>
      </div>
    </div>
  );
}
