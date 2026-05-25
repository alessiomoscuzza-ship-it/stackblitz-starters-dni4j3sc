import React, { useState } from 'react';
import { CERMember, CERUnit, LOAD_PROFILES } from '../types';
import { getLoadProfilePreset } from '../services/loadProfilePresets';
import { generatePVProductionProfile } from '../services/productionAdapter';

interface Props {
  projectId?: string;
  projectData?: any;
  members: Partial<CERMember>[];
  units: Partial<CERUnit>[];
  profiles: Map<string, number[]>;
  onUpdate: (profiles: Map<string, number[]>) => void;
  onNext: () => void;
  onBack: () => void;
}

export function CERWizardStep4({ projectData, members, units, profiles, onUpdate, onNext, onBack }: Props) {
  const [configuringEntity, setConfiguringEntity] = useState<{ type: 'member' | 'unit'; id: string } | null>(null);
  const [selectedPreset, setSelectedPreset] = useState<string>('residenziale');
  const [annualConsumption, setAnnualConsumption] = useState<number>(3500);
  const [customParams, setCustomParams] = useState({
    startHour: 8,
    endHour: 18,
    workingDaysOnly: false,
  });

  const [pvConfig, setPvConfig] = useState({
    latitude: projectData?.latitude || 41.9,
    longitude: projectData?.longitude || 12.5,
    tilt: 30,
    azimuth: 0,
    shadingLosses: 5,
    systemLosses: 14,
  });

  const handleGenerateConsumptionProfile = () => {
    if (!configuringEntity) return;

    const profile = getLoadProfilePreset(selectedPreset, annualConsumption, customParams);
    const totalConsumption = profile.reduce((sum, v) => sum + v, 0);
    console.log(`✓ Profilo carico generato: ${selectedPreset} → ${(totalConsumption / 1000).toFixed(1)} MWh/anno`);

    const newProfiles = new Map(profiles);
    newProfiles.set(`member_${configuringEntity.id}`, profile);
    onUpdate(newProfiles);
    setConfiguringEntity(null);
  };

  const handleGenerateProductionProfile = async () => {
    if (!configuringEntity) return;

    const unit = units.find(u => u.id === configuringEntity.id);
    if (!unit || !unit.kwp) return;

    const config = {
      kwp: unit.kwp,
      latitude: unit.latitude || projectData?.latitude || pvConfig.latitude,
      longitude: unit.longitude || projectData?.longitude || pvConfig.longitude,
      tilt: unit.tilt !== undefined ? unit.tilt : pvConfig.tilt,
      azimuth: unit.azimuth !== undefined ? unit.azimuth : pvConfig.azimuth,
      shadingLosses: unit.shading_losses !== undefined ? unit.shading_losses : pvConfig.shadingLosses,
      systemLosses: unit.system_losses !== undefined ? unit.system_losses : pvConfig.systemLosses,
    };

    console.log('🔧 Configurazione PV:', config);

    const profile = await generatePVProductionProfile(config);

    const totalProduction = profile.reduce((sum, v) => sum + v, 0);
    const specificProduction = totalProduction / unit.kwp;
    console.log(`✓ Profilo FV generato: ${unit.kwp} kWp → ${(totalProduction / 1000).toFixed(1)} MWh/anno (${specificProduction.toFixed(0)} kWh/kWp)`);

    if (unit.battery_enabled && unit.battery_capacity_kwh && unit.battery_capacity_kwh > 0) {
      console.log(`🔋 Batteria configurata: ${unit.battery_capacity_kwh} kWh, efficienza ${unit.battery_roundtrip_efficiency || 0.9}`);
      console.log(`🔋 La batteria aumenterà l'energia condivisa nei calcoli CER (Step 7)`);
    }

    console.log(`⚠️ IMPORTANTE: Completa il wizard fino alla fine (Step 7) per salvare i nuovi profili!`);

    const newProfiles = new Map(profiles);
    newProfiles.set(`unit_${configuringEntity.id}`, profile);
    onUpdate(newProfiles);
    setConfiguringEntity(null);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || !configuringEntity) return;

    const file = e.target.files[0];
    const text = await file.text();
    const lines = text.split('\n').filter(l => l.trim());

    const values: number[] = [];
    for (const line of lines) {
      const value = parseFloat(line.trim());
      if (!isNaN(value)) {
        values.push(value);
      }
    }

    if (values.length !== 8760) {
      alert(`Il file deve contenere esattamente 8760 valori orari. Trovati: ${values.length}`);
      return;
    }

    const newProfiles = new Map(profiles);
    const key = configuringEntity.type === 'member'
      ? `member_${configuringEntity.id}`
      : `unit_${configuringEntity.id}`;
    newProfiles.set(key, values);
    onUpdate(newProfiles);
    setConfiguringEntity(null);
  };

  const consumerMembers = members.filter(m => m.type === 'consumer' || m.type === 'prosumer');
  const hasAllProfiles = () => {
    for (const member of consumerMembers) {
      if (!profiles.has(`member_${member.id}`)) return false;
    }
    for (const unit of units) {
      if (!profiles.has(`unit_${unit.id}`)) return false;
    }
    return true;
  };

  return (
    <div className="cer-wizard-step">
      <h2>Profili Orari (8760 ore)</h2>
      <p className="help-text">
        Configura i profili di consumo per i membri consumer/prosumer e i profili di produzione per gli impianti FV.
      </p>

      {hasAllProfiles() && (
        <div style={{
          background: '#fef3c7',
          border: '1px solid #f59e0b',
          borderRadius: '8px',
          padding: '12px',
          marginBottom: '16px',
          fontSize: '14px'
        }}>
          <strong>⚠️ Attenzione:</strong> I profili sono pronti. Clicca "Avanti" e completa il wizard fino alla fine per salvare e calcolare i risultati.
        </div>
      )}

      <div className="profiles-config">
        <div className="profiles-section">
          <h3>Profili di Consumo</h3>
          {consumerMembers.map((member) => {
            const hasProfile = profiles.has(`member_${member.id}`);
            return (
              <div key={member.id} className="profile-item">
                <div className="profile-info">
                  <strong>{member.name}</strong>
                  <span className="member-type-badge">{member.type}</span>
                  {hasProfile && <span className="badge success">✓ Configurato</span>}
                </div>
                <button
                  onClick={() => setConfiguringEntity({ type: 'member', id: member.id! })}
                  className="btn-secondary"
                >
                  {hasProfile ? 'Modifica' : 'Configura'}
                </button>
              </div>
            );
          })}
        </div>

        <div className="profiles-section">
          <h3>Profili di Produzione FV</h3>
          {units.map((unit) => {
            const member = members.find(m => m.id === unit.member_id);
            const hasProfile = profiles.has(`unit_${unit.id}`);
            return (
              <div key={unit.id} className="profile-item">
                <div className="profile-info">
                  <strong>{member?.name} - {unit.kwp} kWp</strong>
                  {hasProfile && <span className="badge success">✓ Configurato</span>}
                </div>
                <button
                  onClick={() => setConfiguringEntity({ type: 'unit', id: unit.id! })}
                  className="btn-secondary"
                >
                  {hasProfile ? 'Modifica' : 'Configura'}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {configuringEntity && (
        <div className="profile-editor-modal">
          <div className="profile-editor">
            <h3>
              {configuringEntity.type === 'member'
                ? 'Configura Profilo di Consumo'
                : 'Configura Profilo di Produzione FV'}
            </h3>

            {configuringEntity.type === 'member' ? (
              <>
                <div className="form-group">
                  <label>Preset Profilo</label>
                  <select
                    value={selectedPreset}
                    onChange={(e) => setSelectedPreset(e.target.value)}
                  >
                    {LOAD_PROFILES.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label>Consumo Annuo (kWh)</label>
                  <input
                    type="number"
                    value={annualConsumption}
                    onChange={(e) => setAnnualConsumption(parseInt(e.target.value) || 0)}
                  />
                </div>

                {/* Sottoprofili Residenziale */}
                {selectedPreset === 'residenziale' && (
                  <div style={{ padding: '12px', backgroundColor: '#f8f9fa', borderRadius: '8px', marginTop: '12px' }}>
                    <h5 style={{ marginBottom: '12px' }}>Caratteristiche Residenziale</h5>
                    <div className="form-group">
                      <label>Sottotipo</label>
                      <select
                        value={customParams.residentialSubtype || 'serale'}
                        onChange={(e) => setCustomParams({ ...customParams, residentialSubtype: e.target.value })}
                      >
                        <option value="serale">Serale (picco sera)</option>
                        <option value="diurno">Diurno (picco giorno)</option>
                        <option value="distribuito">Distribuito (costante)</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label>
                        <input
                          type="checkbox"
                          checked={customParams.hasHeatPump || false}
                          onChange={(e) => setCustomParams({ ...customParams, hasHeatPump: e.target.checked })}
                        />
                        {' '}Pompa di calore (+30% consumo invernale)
                      </label>
                    </div>
                    <div className="form-group">
                      <label>
                        <input
                          type="checkbox"
                          checked={customParams.hasWaterHeater || false}
                          onChange={(e) => setCustomParams({ ...customParams, hasWaterHeater: e.target.checked })}
                        />
                        {' '}Boiler elettrico (+15% consumo)
                      </label>
                    </div>
                    <div className="form-group">
                      <label>Ricarica veicolo elettrico</label>
                      <select
                        value={customParams.evCharging || 'none'}
                        onChange={(e) => setCustomParams({ ...customParams, evCharging: e.target.value })}
                      >
                        <option value="none">Nessuna</option>
                        <option value="night">Notturna (+25% consumo notte)</option>
                        <option value="day">Diurna (+25% consumo giorno)</option>
                      </select>
                    </div>
                  </div>
                )}

                {/* Sottoprofili Commerciale */}
                {selectedPreset === 'commerciale' && (
                  <div style={{ padding: '12px', backgroundColor: '#f8f9fa', borderRadius: '8px', marginTop: '12px' }}>
                    <h5 style={{ marginBottom: '12px' }}>Caratteristiche Commerciale</h5>
                    <div className="form-group">
                      <label>Orario di apertura</label>
                      <select
                        value={customParams.shopSubtype || 'continuato'}
                        onChange={(e) => setCustomParams({ ...customParams, shopSubtype: e.target.value })}
                      >
                        <option value="continuato">Continuato 9-19</option>
                        <option value="spezzato">Spezzato (pausa pranzo)</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label>
                        <input
                          type="checkbox"
                          checked={customParams.shopSaturdayOpen || false}
                          onChange={(e) => setCustomParams({ ...customParams, shopSaturdayOpen: e.target.checked })}
                        />
                        {' '}Aperto sabato
                      </label>
                    </div>
                    <div className="form-group">
                      <label>
                        <input
                          type="checkbox"
                          checked={customParams.shopSundayOpen || false}
                          onChange={(e) => setCustomParams({ ...customParams, shopSundayOpen: e.target.checked })}
                        />
                        {' '}Aperto domenica
                      </label>
                    </div>
                  </div>
                )}

                {/* Sottoprofili Industriale */}
                {selectedPreset === 'industriale' && (
                  <div style={{ padding: '12px', backgroundColor: '#f8f9fa', borderRadius: '8px', marginTop: '12px' }}>
                    <h5 style={{ marginBottom: '12px' }}>Caratteristiche Industriale</h5>
                    <div className="form-group">
                      <label>Numero di turni</label>
                      <select
                        value={customParams.industryShifts || 1}
                        onChange={(e) => setCustomParams({ ...customParams, industryShifts: parseInt(e.target.value) })}
                      >
                        <option value={1}>1 turno (8h diurno)</option>
                        <option value={2}>2 turni (16h)</option>
                        <option value={3}>3 turni (24h continuo)</option>
                      </select>
                    </div>
                  </div>
                )}

                {selectedPreset === 'generico_orario' && (
                  <>
                    <div className="form-row">
                      <div className="form-group">
                        <label>Ora Inizio</label>
                        <input
                          type="number"
                          min="0"
                          max="23"
                          value={customParams.startHour}
                          onChange={(e) => setCustomParams({
                            ...customParams,
                            startHour: parseInt(e.target.value) || 0
                          })}
                        />
                      </div>
                      <div className="form-group">
                        <label>Ora Fine</label>
                        <input
                          type="number"
                          min="0"
                          max="23"
                          value={customParams.endHour}
                          onChange={(e) => setCustomParams({
                            ...customParams,
                            endHour: parseInt(e.target.value) || 0
                          })}
                        />
                      </div>
                    </div>
                    <div className="form-group">
                      <label>
                        <input
                          type="checkbox"
                          checked={customParams.workingDaysOnly}
                          onChange={(e) => setCustomParams({
                            ...customParams,
                            workingDaysOnly: e.target.checked
                          })}
                        />
                        {' '}Solo giorni lavorativi
                      </label>
                    </div>
                  </>
                )}

                <div className="form-group">
                  <label>Oppure carica CSV 8760 ore</label>
                  <input
                    type="file"
                    accept=".csv,.txt"
                    onChange={handleFileUpload}
                  />
                </div>

                <div className="form-actions-inline">
                  <button onClick={() => setConfiguringEntity(null)} className="btn-secondary">
                    Annulla
                  </button>
                  <button onClick={handleGenerateConsumptionProfile} className="btn-primary">
                    Genera Profilo
                  </button>
                </div>
              </>
            ) : (
              <>
                <p className="help-text" style={{ marginBottom: '16px' }}>
                  Il profilo verrà generato usando i parametri tecnici inseriti nello Step 3
                  (latitudine, longitudine, inclinazione, azimuth, perdite).
                </p>

                <div className="form-group">
                  <label>Oppure carica CSV 8760 ore</label>
                  <input
                    type="file"
                    accept=".csv,.txt"
                    onChange={handleFileUpload}
                  />
                </div>

                <div className="form-actions-inline">
                  <button onClick={() => setConfiguringEntity(null)} className="btn-secondary">
                    Annulla
                  </button>
                  <button onClick={handleGenerateProductionProfile} className="btn-primary">
                    Genera Profilo da Modello
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      <div className="form-actions">
        <button onClick={onBack} className="btn-secondary">
          Indietro
        </button>
        <button
          onClick={onNext}
          className="btn-primary"
          disabled={!hasAllProfiles()}
        >
          Avanti
        </button>
      </div>
    </div>
  );
}
