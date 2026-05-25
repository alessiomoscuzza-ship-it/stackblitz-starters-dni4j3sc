import React, { useState } from 'react';
import { DesignAssistInputs } from '../types';

interface ComponentDataEditorProps {
  inputs: DesignAssistInputs;
  onUpdate: (inputs: DesignAssistInputs) => void;
}

export const ComponentDataEditor: React.FC<ComponentDataEditorProps> = ({ inputs, onUpdate }) => {
  const [localInputs, setLocalInputs] = useState(inputs);

  const handleModuleChange = (field: keyof typeof inputs.module, value: string | number) => {
    const updated = {
      ...localInputs,
      module: { ...localInputs.module, [field]: value },
    };
    setLocalInputs(updated);
  };

  const handleInverterChange = (field: keyof typeof inputs.inverter, value: string | number | boolean) => {
    const updated = {
      ...localInputs,
      inverter: { ...localInputs.inverter, [field]: value },
    };
    setLocalInputs(updated);
  };

  const handleBatteryChange = (field: keyof typeof inputs.battery, value: string | number | boolean) => {
    const updated = {
      ...localInputs,
      battery: { ...localInputs.battery, [field]: value },
    };
    setLocalInputs(updated);
  };

  const handleSave = () => {
    onUpdate(localInputs);
  };

  return (
    <div className="space-y-6">
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Modulo Fotovoltaico</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Produttore</label>
            <input
              type="text"
              value={localInputs.module.make}
              onChange={(e) => handleModuleChange('make', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-brand-blue"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Modello</label>
            <input
              type="text"
              value={localInputs.module.model}
              onChange={(e) => handleModuleChange('model', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-brand-blue"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Pmpp (W)</label>
            <input
              type="number"
              value={localInputs.module.Pmpp_W}
              onChange={(e) => handleModuleChange('Pmpp_W', parseFloat(e.target.value))}
              className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-brand-blue"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Vmpp (V)</label>
            <input
              type="number"
              step="0.1"
              value={localInputs.module.Vmpp_V}
              onChange={(e) => handleModuleChange('Vmpp_V', parseFloat(e.target.value))}
              className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-brand-blue"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Impp (A)</label>
            <input
              type="number"
              step="0.1"
              value={localInputs.module.Impp_A}
              onChange={(e) => handleModuleChange('Impp_A', parseFloat(e.target.value))}
              className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-brand-blue"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Voc (V)</label>
            <input
              type="number"
              step="0.1"
              value={localInputs.module.Voc_V}
              onChange={(e) => handleModuleChange('Voc_V', parseFloat(e.target.value))}
              className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-brand-blue"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Isc (A)</label>
            <input
              type="number"
              step="0.1"
              value={localInputs.module.Isc_A}
              onChange={(e) => handleModuleChange('Isc_A', parseFloat(e.target.value))}
              className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-brand-blue"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">γ Vmp (%/°C)</label>
            <input
              type="number"
              step="0.0001"
              value={localInputs.module.gamma_Vmp_perC}
              onChange={(e) => handleModuleChange('gamma_Vmp_perC', parseFloat(e.target.value))}
              className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-brand-blue"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">γ Voc (%/°C)</label>
            <input
              type="number"
              step="0.0001"
              value={localInputs.module.gamma_Voc_perC}
              onChange={(e) => handleModuleChange('gamma_Voc_perC', parseFloat(e.target.value))}
              className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-brand-blue"
            />
          </div>
        </div>
      </div>

      <div className="bg-green-50 border border-green-200 rounded-lg p-4">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Inverter</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Produttore</label>
            <input
              type="text"
              value={localInputs.inverter.make}
              onChange={(e) => handleInverterChange('make', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-brand-blue"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Modello</label>
            <input
              type="text"
              value={localInputs.inverter.model}
              onChange={(e) => handleInverterChange('model', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-brand-blue"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">N. MPPT</label>
            <input
              type="number"
              value={localInputs.inverter.n_mppt}
              onChange={(e) => handleInverterChange('n_mppt', parseInt(e.target.value))}
              className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-brand-blue"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Ingressi per MPPT</label>
            <input
              type="number"
              value={localInputs.inverter.inputs_per_mppt}
              onChange={(e) => handleInverterChange('inputs_per_mppt', parseInt(e.target.value))}
              className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-brand-blue"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Vmp min (V)</label>
            <input
              type="number"
              value={localInputs.inverter.Vmp_min_V}
              onChange={(e) => handleInverterChange('Vmp_min_V', parseFloat(e.target.value))}
              className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-brand-blue"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Vmp max (V)</label>
            <input
              type="number"
              value={localInputs.inverter.Vmp_max_V}
              onChange={(e) => handleInverterChange('Vmp_max_V', parseFloat(e.target.value))}
              className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-brand-blue"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Vdc max (V)</label>
            <input
              type="number"
              value={localInputs.inverter.Vdc_max_V}
              onChange={(e) => handleInverterChange('Vdc_max_V', parseFloat(e.target.value))}
              className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-brand-blue"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Iin max per MPPT (A)</label>
            <input
              type="number"
              step="0.1"
              value={localInputs.inverter.Iin_max_A_per_mppt}
              onChange={(e) => handleInverterChange('Iin_max_A_per_mppt', parseFloat(e.target.value))}
              className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-brand-blue"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Pac nominale (W)</label>
            <input
              type="number"
              value={localInputs.inverter.Pac_nom_W}
              onChange={(e) => handleInverterChange('Pac_nom_W', parseFloat(e.target.value))}
              className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-brand-blue"
            />
          </div>
          <div className="flex items-center">
            <label className="flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={localInputs.inverter.hybrid}
                onChange={(e) => handleInverterChange('hybrid', e.target.checked)}
                className="mr-2"
              />
              <span className="text-sm font-medium text-gray-700">Inverter ibrido (con canale batteria)</span>
            </label>
          </div>
        </div>

        {localInputs.inverter.hybrid && (
          <div className="mt-4 bg-white border border-gray-200 rounded p-3">
            <h4 className="text-sm font-semibold text-gray-700 mb-3">Specifiche Canale Batteria (opzionali)</h4>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Vbatt min (V)</label>
                <input
                  type="number"
                  value={localInputs.inverter.Vbatt_min_V || ''}
                  onChange={(e) => handleInverterChange('Vbatt_min_V', e.target.value ? parseFloat(e.target.value) : undefined)}
                  placeholder="es. 300"
                  className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-brand-blue"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Vbatt max (V)</label>
                <input
                  type="number"
                  value={localInputs.inverter.Vbatt_max_V || ''}
                  onChange={(e) => handleInverterChange('Vbatt_max_V', e.target.value ? parseFloat(e.target.value) : undefined)}
                  placeholder="es. 500"
                  className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-brand-blue"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Ibatt max (A)</label>
                <input
                  type="number"
                  step="0.1"
                  value={localInputs.inverter.Ibatt_max_A || ''}
                  onChange={(e) => handleInverterChange('Ibatt_max_A', e.target.value ? parseFloat(e.target.value) : undefined)}
                  placeholder="es. 25"
                  className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-brand-blue"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Pbatt max (W)</label>
                <input
                  type="number"
                  value={localInputs.inverter.Pbatt_max_W || ''}
                  onChange={(e) => handleInverterChange('Pbatt_max_W', e.target.value ? parseFloat(e.target.value) : undefined)}
                  placeholder="es. 10000"
                  className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-brand-blue"
                />
              </div>
            </div>
            <p className="text-xs text-gray-500 mt-2">
              Questi parametri sono necessari per verificare la compatibilità con la batteria. Se non inseriti, le verifiche saranno limitate.
            </p>
          </div>
        )}
      </div>

      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Batteria (DC-coupled)</h3>
        <div className="space-y-4">
          <div className="flex items-center">
            <label className="flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={localInputs.battery.present}
                onChange={(e) => handleBatteryChange('present', e.target.checked)}
                className="mr-2"
              />
              <span className="text-sm font-medium text-gray-700">Batteria presente</span>
            </label>
          </div>

          {localInputs.battery.present && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Tipo accoppiamento</label>
                  <select
                    value={localInputs.battery.coupling}
                    onChange={(e) => handleBatteryChange('coupling', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-brand-blue"
                  >
                    <option value="DC-HV">DC-HV (Alta tensione)</option>
                    <option value="DC-LV">DC-LV (Bassa tensione)</option>
                    <option value="AC-coupled">AC-coupled</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Produttore (opz.)</label>
                  <input
                    type="text"
                    value={localInputs.battery.make || ''}
                    onChange={(e) => handleBatteryChange('make', e.target.value)}
                    placeholder="es. Huawei"
                    className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-brand-blue"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Modello (opz.)</label>
                  <input
                    type="text"
                    value={localInputs.battery.model || ''}
                    onChange={(e) => handleBatteryChange('model', e.target.value)}
                    placeholder="es. Luna2000"
                    className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-brand-blue"
                  />
                </div>
              </div>

              <div className="bg-white border border-gray-200 rounded p-3">
                <h4 className="text-sm font-semibold text-gray-700 mb-3">Parametri Elettrici</h4>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Capacità (kWh)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={localInputs.battery.capacity_kWh}
                      onChange={(e) => handleBatteryChange('capacity_kWh', parseFloat(e.target.value))}
                      className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-brand-blue"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">V nominale (V)</label>
                    <input
                      type="number"
                      value={localInputs.battery.V_nom_V}
                      onChange={(e) => handleBatteryChange('V_nom_V', parseFloat(e.target.value))}
                      className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-brand-blue"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">V min (V)</label>
                    <input
                      type="number"
                      value={localInputs.battery.V_min_V}
                      onChange={(e) => handleBatteryChange('V_min_V', parseFloat(e.target.value))}
                      className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-brand-blue"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">V max (V)</label>
                    <input
                      type="number"
                      value={localInputs.battery.V_max_V}
                      onChange={(e) => handleBatteryChange('V_max_V', parseFloat(e.target.value))}
                      className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-brand-blue"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">I carica max (A)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={localInputs.battery.I_charge_max_A}
                      onChange={(e) => handleBatteryChange('I_charge_max_A', parseFloat(e.target.value))}
                      className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-brand-blue"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">I scarica max (A)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={localInputs.battery.I_discharge_max_A}
                      onChange={(e) => handleBatteryChange('I_discharge_max_A', parseFloat(e.target.value))}
                      className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-brand-blue"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">DOD (%)</label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={localInputs.battery.DOD_percent}
                      onChange={(e) => handleBatteryChange('DOD_percent', parseFloat(e.target.value))}
                      className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-brand-blue"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Efficienza RT (%)</label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.1"
                      value={localInputs.battery.efficiency_roundtrip_percent}
                      onChange={(e) => handleBatteryChange('efficiency_roundtrip_percent', parseFloat(e.target.value))}
                      className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-brand-blue"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Comunicazione (opz.)</label>
                <input
                  type="text"
                  value={localInputs.battery.communication || ''}
                  onChange={(e) => handleBatteryChange('communication', e.target.value)}
                  placeholder="es. CAN, RS485"
                  className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-brand-blue"
                />
              </div>
            </>
          )}
        </div>
      </div>

      <div className="flex justify-end">
        <button
          onClick={handleSave}
          className="px-6 py-2 bg-brand-blue text-white rounded hover:bg-blue-700 transition-colors"
        >
          Salva Componenti
        </button>
      </div>
    </div>
  );
};
