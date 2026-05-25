import React, { useState } from 'react';
import type { SectionAData, ModuleData, InverterData, BatteryData } from '../types';

interface Props {
  data: SectionAData;
  onChange: (data: SectionAData) => void;
}

export function SectionA_Components({ data, onChange }: Props) {
  const [activeTab, setActiveTab] = useState<'modules' | 'inverters' | 'batteries'>('modules');

  const updateModules = (updates: Partial<ModuleData>) => {
    onChange({
      ...data,
      modules: { ...data.modules, ...updates },
    });
  };

  const addInverter = () => {
    const newInverter: InverterData = {
      id: `inv_${Date.now()}`,
      make: '',
      model: '',
      n_mppt: 2,
      inputs_per_mppt: 2,
      Vmp_min_V: 150,
      Vmp_max_V: 800,
      Vdc_max_V: 1000,
      Iin_max_A_per_mppt: 15,
      Pac_nom_W: 5000,
      hybrid: false,
    };
    onChange({
      ...data,
      inverters: [...data.inverters, newInverter],
    });
  };

  const updateInverter = (index: number, updates: Partial<InverterData>) => {
    const newInverters = [...data.inverters];
    newInverters[index] = { ...newInverters[index], ...updates };
    onChange({
      ...data,
      inverters: newInverters,
    });
  };

  const removeInverter = (index: number) => {
    onChange({
      ...data,
      inverters: data.inverters.filter((_, i) => i !== index),
    });
  };

  const addBattery = () => {
    const newBattery: BatteryData = {
      present: true,
      coupling: 'DC-HV',
      capacity_kWh: 10,
      V_nom_V: 400,
      V_min_V: 320,
      V_max_V: 480,
      I_charge_max_A: 25,
      I_discharge_max_A: 25,
      DOD_percent: 90,
      efficiency_roundtrip_percent: 95,
    };
    onChange({
      ...data,
      batteries: [...data.batteries, newBattery],
    });
  };

  const updateBattery = (index: number, updates: Partial<BatteryData>) => {
    const newBatteries = [...data.batteries];
    newBatteries[index] = { ...newBatteries[index], ...updates };
    onChange({
      ...data,
      batteries: newBatteries,
    });
  };

  const removeBattery = (index: number) => {
    onChange({
      ...data,
      batteries: data.batteries.filter((_, i) => i !== index),
    });
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">
          A – Componenti Impianto
        </h2>

        <div className="flex space-x-2 mb-6 border-b border-gray-200">
          <button
            onClick={() => setActiveTab('modules')}
            className={`px-4 py-2 font-medium transition-colors ${
              activeTab === 'modules'
                ? 'text-blue-600 border-b-2 border-blue-600'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Pannelli
          </button>
          <button
            onClick={() => setActiveTab('inverters')}
            className={`px-4 py-2 font-medium transition-colors ${
              activeTab === 'inverters'
                ? 'text-blue-600 border-b-2 border-blue-600'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Inverter ({data.inverters.length})
          </button>
          <button
            onClick={() => setActiveTab('batteries')}
            className={`px-4 py-2 font-medium transition-colors ${
              activeTab === 'batteries'
                ? 'text-blue-600 border-b-2 border-blue-600'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Batterie ({data.batteries.filter((b) => b.present).length})
          </button>
        </div>

        {activeTab === 'modules' && (
          <div className="space-y-4">
            <h3 className="font-medium text-gray-900">Modulo Fotovoltaico</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Produttore
                </label>
                <input
                  type="text"
                  value={data.modules.make}
                  onChange={(e) => updateModules({ make: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="es. JA Solar"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Modello
                </label>
                <input
                  type="text"
                  value={data.modules.model}
                  onChange={(e) => updateModules({ model: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="es. JAM72S20-450/MR"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Quantità Totale
                </label>
                <input
                  type="number"
                  value={data.modules.quantity}
                  onChange={(e) => updateModules({ quantity: parseInt(e.target.value) || 0 })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  min="1"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Pmpp (W)
                </label>
                <input
                  type="number"
                  value={data.modules.Pmpp_W}
                  onChange={(e) => updateModules({ Pmpp_W: parseFloat(e.target.value) || 0 })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  step="0.1"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Vmpp (V)
                </label>
                <input
                  type="number"
                  value={data.modules.Vmpp_V}
                  onChange={(e) => updateModules({ Vmpp_V: parseFloat(e.target.value) || 0 })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  step="0.1"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Impp (A)
                </label>
                <input
                  type="number"
                  value={data.modules.Impp_A}
                  onChange={(e) => updateModules({ Impp_A: parseFloat(e.target.value) || 0 })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  step="0.01"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Voc (V)
                </label>
                <input
                  type="number"
                  value={data.modules.Voc_V}
                  onChange={(e) => updateModules({ Voc_V: parseFloat(e.target.value) || 0 })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  step="0.1"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Isc (A)
                </label>
                <input
                  type="number"
                  value={data.modules.Isc_A}
                  onChange={(e) => updateModules({ Isc_A: parseFloat(e.target.value) || 0 })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  step="0.01"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  γ Vmp (%/°C)
                </label>
                <input
                  type="number"
                  value={data.modules.gamma_Vmp_perC}
                  onChange={(e) => updateModules({ gamma_Vmp_perC: parseFloat(e.target.value) || 0 })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  step="0.001"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  γ Voc (%/°C)
                </label>
                <input
                  type="number"
                  value={data.modules.gamma_Voc_perC}
                  onChange={(e) => updateModules({ gamma_Voc_perC: parseFloat(e.target.value) || 0 })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  step="0.001"
                />
              </div>
            </div>

            <div className="mt-4 p-4 bg-blue-50 rounded-lg">
              <p className="text-sm text-blue-900">
                <strong>Potenza totale campo FV:</strong>{' '}
                {((data.modules.quantity * data.modules.Pmpp_W) / 1000).toFixed(2)} kWp
              </p>
            </div>
          </div>
        )}

        {activeTab === 'inverters' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h3 className="font-medium text-gray-900">Inverter</h3>
              <button
                onClick={addInverter}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors text-sm font-medium"
              >
                + Aggiungi Inverter
              </button>
            </div>

            {data.inverters.length === 0 && (
              <div className="text-center py-8 text-gray-500">
                Nessun inverter configurato. Clicca "+ Aggiungi Inverter" per iniziare.
              </div>
            )}

            {data.inverters.map((inverter, idx) => (
              <div key={inverter.id} className="border border-gray-200 rounded-lg p-4 space-y-4">
                <div className="flex justify-between items-start">
                  <h4 className="font-medium text-gray-900">Inverter #{idx + 1}</h4>
                  <button
                    onClick={() => removeInverter(idx)}
                    className="text-red-600 hover:text-red-800 text-sm font-medium"
                  >
                    Rimuovi
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Produttore
                    </label>
                    <input
                      type="text"
                      value={inverter.make}
                      onChange={(e) => updateInverter(idx, { make: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Modello
                    </label>
                    <input
                      type="text"
                      value={inverter.model}
                      onChange={(e) => updateInverter(idx, { model: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Pac nominale (W)
                    </label>
                    <input
                      type="number"
                      value={inverter.Pac_nom_W}
                      onChange={(e) =>
                        updateInverter(idx, { Pac_nom_W: parseFloat(e.target.value) || 0 })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-md"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      N° MPPT
                    </label>
                    <input
                      type="number"
                      value={inverter.n_mppt}
                      onChange={(e) =>
                        updateInverter(idx, { n_mppt: parseInt(e.target.value) || 1 })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-md"
                      min="1"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Ingressi per MPPT
                    </label>
                    <input
                      type="number"
                      value={inverter.inputs_per_mppt}
                      onChange={(e) =>
                        updateInverter(idx, { inputs_per_mppt: parseInt(e.target.value) || 1 })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-md"
                      min="1"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Vmp min (V)
                    </label>
                    <input
                      type="number"
                      value={inverter.Vmp_min_V}
                      onChange={(e) =>
                        updateInverter(idx, { Vmp_min_V: parseFloat(e.target.value) || 0 })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-md"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Vmp max (V)
                    </label>
                    <input
                      type="number"
                      value={inverter.Vmp_max_V}
                      onChange={(e) =>
                        updateInverter(idx, { Vmp_max_V: parseFloat(e.target.value) || 0 })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-md"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Vdc max (V)
                    </label>
                    <input
                      type="number"
                      value={inverter.Vdc_max_V}
                      onChange={(e) =>
                        updateInverter(idx, { Vdc_max_V: parseFloat(e.target.value) || 0 })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-md"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Iin max per MPPT (A)
                    </label>
                    <input
                      type="number"
                      value={inverter.Iin_max_A_per_mppt}
                      onChange={(e) =>
                        updateInverter(idx, {
                          Iin_max_A_per_mppt: parseFloat(e.target.value) || 0,
                        })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-md"
                    />
                  </div>

                  <div className="flex items-center pt-7">
                    <input
                      type="checkbox"
                      id={`hybrid-${idx}`}
                      checked={inverter.hybrid}
                      onChange={(e) => updateInverter(idx, { hybrid: e.target.checked })}
                      className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                    />
                    <label htmlFor={`hybrid-${idx}`} className="ml-2 text-sm text-gray-700">
                      Inverter Hybrid
                    </label>
                  </div>

                  {inverter.hybrid && (
                    <>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Vbatt min (V)
                        </label>
                        <input
                          type="number"
                          value={inverter.Vbatt_min_V || 0}
                          onChange={(e) =>
                            updateInverter(idx, { Vbatt_min_V: parseFloat(e.target.value) || 0 })
                          }
                          className="w-full px-3 py-2 border border-gray-300 rounded-md"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Vbatt max (V)
                        </label>
                        <input
                          type="number"
                          value={inverter.Vbatt_max_V || 0}
                          onChange={(e) =>
                            updateInverter(idx, { Vbatt_max_V: parseFloat(e.target.value) || 0 })
                          }
                          className="w-full px-3 py-2 border border-gray-300 rounded-md"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Ibatt max (A)
                        </label>
                        <input
                          type="number"
                          value={inverter.Ibatt_max_A || 0}
                          onChange={(e) =>
                            updateInverter(idx, { Ibatt_max_A: parseFloat(e.target.value) || 0 })
                          }
                          className="w-full px-3 py-2 border border-gray-300 rounded-md"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Pbatt max (W)
                        </label>
                        <input
                          type="number"
                          value={inverter.Pbatt_max_W || 0}
                          onChange={(e) =>
                            updateInverter(idx, { Pbatt_max_W: parseFloat(e.target.value) || 0 })
                          }
                          className="w-full px-3 py-2 border border-gray-300 rounded-md"
                        />
                      </div>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'batteries' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h3 className="font-medium text-gray-900">Batterie</h3>
              <button
                onClick={addBattery}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors text-sm font-medium"
              >
                + Aggiungi Batteria
              </button>
            </div>

            {data.batteries.length === 0 && (
              <div className="text-center py-8 text-gray-500">
                Nessuna batteria configurata. Clicca "+ Aggiungi Batteria" per iniziare.
              </div>
            )}

            {data.batteries.map((battery, idx) => (
              <div key={idx} className="border border-gray-200 rounded-lg p-4 space-y-4">
                <div className="flex justify-between items-start">
                  <h4 className="font-medium text-gray-900">Batteria #{idx + 1}</h4>
                  <button
                    onClick={() => removeBattery(idx)}
                    className="text-red-600 hover:text-red-800 text-sm font-medium"
                  >
                    Rimuovi
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Produttore
                    </label>
                    <input
                      type="text"
                      value={battery.make || ''}
                      onChange={(e) => updateBattery(idx, { make: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Modello
                    </label>
                    <input
                      type="text"
                      value={battery.model || ''}
                      onChange={(e) => updateBattery(idx, { model: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Tipo Accoppiamento
                    </label>
                    <select
                      value={battery.coupling}
                      onChange={(e) =>
                        updateBattery(idx, { coupling: e.target.value as any })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-md"
                    >
                      <option value="DC-HV">DC-coupled HV (Alta Tensione 300-600V)</option>
                      <option value="DC-LV">DC-coupled LV (Bassa Tensione 48V)</option>
                      <option value="AC-coupled">AC-coupled (Inverter dedicato)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Capacità (kWh)
                    </label>
                    <input
                      type="number"
                      value={battery.capacity_kWh}
                      onChange={(e) =>
                        updateBattery(idx, { capacity_kWh: parseFloat(e.target.value) || 0 })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-md"
                      step="0.1"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      V nominale (V)
                    </label>
                    <input
                      type="number"
                      value={battery.V_nom_V}
                      onChange={(e) =>
                        updateBattery(idx, { V_nom_V: parseFloat(e.target.value) || 0 })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-md"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      V min (V)
                    </label>
                    <input
                      type="number"
                      value={battery.V_min_V}
                      onChange={(e) =>
                        updateBattery(idx, { V_min_V: parseFloat(e.target.value) || 0 })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-md"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      V max (V)
                    </label>
                    <input
                      type="number"
                      value={battery.V_max_V}
                      onChange={(e) =>
                        updateBattery(idx, { V_max_V: parseFloat(e.target.value) || 0 })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-md"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      I carica max (A)
                    </label>
                    <input
                      type="number"
                      value={battery.I_charge_max_A}
                      onChange={(e) =>
                        updateBattery(idx, { I_charge_max_A: parseFloat(e.target.value) || 0 })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-md"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      I scarica max (A)
                    </label>
                    <input
                      type="number"
                      value={battery.I_discharge_max_A}
                      onChange={(e) =>
                        updateBattery(idx, { I_discharge_max_A: parseFloat(e.target.value) || 0 })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-md"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      DOD (%)
                    </label>
                    <input
                      type="number"
                      value={battery.DOD_percent}
                      onChange={(e) =>
                        updateBattery(idx, { DOD_percent: parseFloat(e.target.value) || 0 })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-md"
                      min="0"
                      max="100"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Efficienza R/T (%)
                    </label>
                    <input
                      type="number"
                      value={battery.efficiency_roundtrip_percent}
                      onChange={(e) =>
                        updateBattery(idx, {
                          efficiency_roundtrip_percent: parseFloat(e.target.value) || 0,
                        })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-md"
                      min="0"
                      max="100"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Comunicazione (opzionale)
                    </label>
                    <input
                      type="text"
                      value={battery.communication || ''}
                      onChange={(e) => updateBattery(idx, { communication: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md"
                      placeholder="es. CAN, RS485, Modbus"
                    />
                  </div>
                </div>

                <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                  <h5 className="text-sm font-semibold text-blue-900 mb-2">
                    ℹ️ Tipologie di Accoppiamento
                  </h5>
                  <div className="space-y-2 text-sm text-blue-800">
                    <div>
                      <strong>DC-coupled HV:</strong> Collegamento diretto al bus DC inverter (300-600V).
                      Più efficiente (una conversione). Vincoli tensione/corrente stretti.
                      <br />
                      <span className="text-xs text-blue-700">
                        Es: Huawei Luna2000 HV, Pylontech Force H2, BYD HVS
                      </span>
                    </div>
                    <div>
                      <strong>DC-coupled LV:</strong> Bassa tensione (tipico 48V). Configurazioni
                      modulari. Richiede DC/DC converter inverter.
                      <br />
                      <span className="text-xs text-blue-700">
                        Es: Pylontech US2000/US3000, LG RESU
                      </span>
                    </div>
                    <div>
                      <strong>AC-coupled:</strong> Inverter batteria dedicato lato AC. Indipendente
                      dall'inverter FV. Più flessibile ma doppia conversione.
                      <br />
                      <span className="text-xs text-blue-700">
                        Es: Tesla Powerwall, SMA Sunny Island
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
