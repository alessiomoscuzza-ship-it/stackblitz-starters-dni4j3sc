import React from 'react';
import type { ScenarioInput } from '../../types';

interface Page4BatteryProps {
  inputData: ScenarioInput;
  onChange: (updates: Partial<ScenarioInput>) => void;
}

const Page4Battery: React.FC<Page4BatteryProps> = ({ inputData, onChange }) => {
  return (
    <div className="p-4 md:p-6 space-y-4 md:space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-800 mb-2">Sistema di Accumulo</h2>
        <p className="text-gray-600">Configura il sistema di accumulo energetico (opzionale)</p>
      </div>

      <div className="bg-white border border-gray-300 rounded-lg p-6 space-y-6">
        <div className="flex items-center">
          <input
            type="checkbox"
            id="hasBattery"
            checked={inputData.hasBattery}
            onChange={(e) => onChange({ hasBattery: e.target.checked })}
            className="h-4 w-4 text-brand-blue rounded border-gray-300 focus:ring-brand-blue"
          />
          <label htmlFor="hasBattery" className="ml-2 block text-sm font-medium text-gray-900">
            Includi Sistema di Accumulo
          </label>
        </div>

        {inputData.hasBattery && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Capacità Batteria (kWh) *
                </label>
                <input
                  type="number"
                  value={inputData.batterySize}
                  onChange={(e) => onChange({ batterySize: parseFloat(e.target.value) || 0 })}
                  step="1"
                  min="0"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-brand-blue focus:border-transparent"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Capacità nominale della batteria
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Efficienza Round-trip (%) *
                </label>
                <input
                  type="number"
                  value={inputData.batteryEfficiency}
                  onChange={(e) => onChange({ batteryEfficiency: parseFloat(e.target.value) || 0 })}
                  step="1"
                  min="0"
                  max="100"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-brand-blue focus:border-transparent"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Efficienza di carica-scarica (tipico 85-95%)
                </p>
              </div>
            </div>

            <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <h4 className="text-sm font-semibold text-blue-900 mb-2">Informazioni Sistema di Accumulo</h4>
              <ul className="text-sm text-blue-800 space-y-1">
                <li>Il sistema di accumulo aumenta l'autoconsumo immagazzinando l'energia prodotta in eccesso</li>
                <li>Efficienza tipica: 85-95% (perdite in carica/scarica)</li>
                <li>Il costo della batteria va incluso nel costo impianto base</li>
              </ul>
            </div>
          </>
        )}

        {!inputData.hasBattery && (
          <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg">
            <p className="text-sm text-gray-600">
              Senza sistema di accumulo, l'energia prodotta in eccesso viene immessa in rete e valorizzata secondo il prezzo di ritiro configurato.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Page4Battery;
