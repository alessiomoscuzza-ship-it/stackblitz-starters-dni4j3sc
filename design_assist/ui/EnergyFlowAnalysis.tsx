import React from 'react';
import type { EnergyFlowResult } from '../engine/energyCalculator';

interface EnergyFlowAnalysisProps {
  energyFlow: EnergyFlowResult;
  hasBattery: boolean;
}

export const EnergyFlowAnalysis: React.FC<EnergyFlowAnalysisProps> = ({ energyFlow, hasBattery }) => {
  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4">
      <h4 className="font-semibold text-gray-800 mb-4">📊 Analisi Flussi Energetici</h4>

      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div className="bg-yellow-50 border border-yellow-200 rounded p-3">
            <p className="text-xs text-gray-600 mb-1">Produzione giornaliera</p>
            <p className="text-lg font-semibold text-yellow-700">
              {energyFlow.daily_production_kWh.toFixed(1)} kWh/giorno
            </p>
          </div>
          <div className="bg-blue-50 border border-blue-200 rounded p-3">
            <p className="text-xs text-gray-600 mb-1">Consumo giornaliero</p>
            <p className="text-lg font-semibold text-blue-700">
              {energyFlow.consumption_daily_kWh.toFixed(1)} kWh/giorno
            </p>
          </div>
        </div>

        <div className="border-t pt-4">
          <h5 className="font-medium text-gray-700 mb-3">Senza Batteria</h5>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
            <div>
              <p className="text-xs text-gray-600">Autoconsumo</p>
              <p className="font-medium text-green-700">
                {energyFlow.without_battery.self_consumption_kWh.toFixed(1)} kWh
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-600">Immesso in rete</p>
              <p className="font-medium text-orange-700">
                {energyFlow.without_battery.grid_export_kWh.toFixed(1)} kWh
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-600">Prelevato da rete</p>
              <p className="font-medium text-red-700">
                {energyFlow.without_battery.grid_import_kWh.toFixed(1)} kWh
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-600">Autosufficienza</p>
              <p className="font-medium text-blue-700">
                {energyFlow.without_battery.self_sufficiency_percent.toFixed(0)}%
              </p>
            </div>
          </div>
          <div className="mt-2 bg-gray-50 rounded p-2">
            <p className="text-xs text-gray-600">
              Tasso autoconsumo: <span className="font-medium">{energyFlow.without_battery.self_consumption_rate_percent.toFixed(0)}%</span>
            </p>
          </div>
        </div>

        {hasBattery && (
          <>
            <div className="border-t pt-4">
              <h5 className="font-medium text-gray-700 mb-3">Con Batteria 🔋</h5>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                <div>
                  <p className="text-xs text-gray-600">Autoconsumo</p>
                  <p className="font-medium text-green-700">
                    {energyFlow.with_battery.self_consumption_kWh.toFixed(1)} kWh
                  </p>
                  <p className="text-xs text-green-600">
                    +{(energyFlow.with_battery.self_consumption_kWh - energyFlow.without_battery.self_consumption_kWh).toFixed(1)} kWh
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-600">Immesso in rete</p>
                  <p className="font-medium text-orange-700">
                    {energyFlow.with_battery.grid_export_kWh.toFixed(1)} kWh
                  </p>
                  <p className="text-xs text-gray-600">
                    {(energyFlow.with_battery.grid_export_kWh - energyFlow.without_battery.grid_export_kWh).toFixed(1)} kWh
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-600">Prelevato da rete</p>
                  <p className="font-medium text-red-700">
                    {energyFlow.with_battery.grid_import_kWh.toFixed(1)} kWh
                  </p>
                  <p className="text-xs text-green-600">
                    {(energyFlow.without_battery.grid_import_kWh - energyFlow.with_battery.grid_import_kWh).toFixed(1)} kWh
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-600">Autosufficienza</p>
                  <p className="font-medium text-blue-700">
                    {energyFlow.with_battery.self_sufficiency_percent.toFixed(0)}%
                  </p>
                  <p className="text-xs text-green-600">
                    +{energyFlow.improvement.self_sufficiency_increase_percent.toFixed(1)}%
                  </p>
                </div>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <div className="bg-gray-50 rounded p-2">
                  <p className="text-xs text-gray-600">
                    Tasso autoconsumo: <span className="font-medium">{energyFlow.with_battery.self_consumption_rate_percent.toFixed(0)}%</span>
                  </p>
                </div>
                <div className="bg-gray-50 rounded p-2">
                  <p className="text-xs text-gray-600">
                    Cicli batteria/anno: <span className="font-medium">{energyFlow.with_battery.battery_cycles_per_year.toFixed(0)}</span>
                  </p>
                </div>
              </div>
            </div>

            <div className="border-t pt-4 bg-green-50 border border-green-200 rounded p-3">
              <h5 className="font-medium text-green-800 mb-2">Miglioramento con Batteria</h5>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-sm">
                <div>
                  <p className="text-xs text-gray-700">Autosufficienza</p>
                  <p className="text-lg font-semibold text-green-700">
                    +{energyFlow.improvement.self_sufficiency_increase_percent.toFixed(1)}%
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-700">Riduzione prelievo</p>
                  <p className="text-lg font-semibold text-green-700">
                    -{energyFlow.improvement.grid_import_reduction_kWh.toFixed(1)} kWh
                  </p>
                  <p className="text-xs text-gray-600">
                    ({energyFlow.improvement.grid_import_reduction_percent.toFixed(0)}%)
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-700">Autoconsumo</p>
                  <p className="text-lg font-semibold text-green-700">
                    +{energyFlow.improvement.self_consumption_increase_percent.toFixed(1)}%
                  </p>
                </div>
              </div>
            </div>
          </>
        )}

        <div className="text-xs text-gray-500 bg-gray-50 rounded p-2">
          <p>ℹ️ Stima basata su fattore di simultaneità tipico (30% senza batteria). Per analisi dettagliata inserire profili orari di produzione e consumo.</p>
        </div>
      </div>
    </div>
  );
};
