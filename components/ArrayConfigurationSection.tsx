import React, { useState } from 'react';
import type { PVArray } from '../types';
import { calculateSpecificProduction } from '../services/pvProductionService';

interface ArrayConfigurationSectionProps {
  arrays: PVArray[];
  onChange: (arrays: PVArray[]) => void;
  location: string;
  latitude: number | null;
  longitude: number | null;
  installationAddress: string;
}

export default function ArrayConfigurationSection({
  arrays,
  onChange,
  location,
  latitude,
  longitude,
  installationAddress
}: ArrayConfigurationSectionProps) {
  const [calculatingId, setCalculatingId] = useState<string | null>(null);

  const addArray = () => {
    const newArray: PVArray = {
      id: `array-${Date.now()}`,
      name: `Falda ${arrays.length + 1}`,
      pvSize: 3,
      tilt: 30,
      azimuth: 0,
      installationType: 'standard',
      pvProduction: 0,
    };
    onChange([...arrays, newArray]);
  };

  const removeArray = (id: string) => {
    if (arrays.length <= 1) {
      alert('Devi avere almeno una falda');
      return;
    }
    onChange(arrays.filter(arr => arr.id !== id));
  };

  const updateArray = (id: string, field: keyof PVArray, value: any) => {
    onChange(arrays.map(arr =>
      arr.id === id ? { ...arr, [field]: value } : arr
    ));
  };

  const calculateProduction = async (arrayId: string) => {
    const array = arrays.find(a => a.id === arrayId);
    if (!array || latitude == null || longitude == null) {
      alert('Devi prima selezionare una località valida sulla mappa');
      return;
    }

    setCalculatingId(arrayId);
    try {
      const productionResult = await calculateSpecificProduction({
        location: location,
        latitude: latitude,
        longitude: longitude,
        tilt: array.tilt,
        azimuth: array.azimuth,
        installationType: array.installationType,
        shadingLosses: 0,
        systemLosses: 0,
        hasOptimizers: false,
        useAdvancedShading: false,
        shadingObstacles: [],
        useDetailedLosses: false,
        detailedLosses: {
          inverterEfficiency: 0,
          cableResistance: 0,
          moduleMismatch: 0,
          soiling: 0,
          temperatureLosses: 0,
          otherLosses: 0,
          useNOCT: false,
          noct: 40,
          thermalCoefficient: -0.4,
          averageAmbientTemp: 15
        },
      });

      const production = typeof productionResult === 'number' ? productionResult : productionResult.production;
      updateArray(arrayId, 'pvProduction', production);
    } catch (error) {
      console.error('Errore calcolo produzione:', error);
      const errorMessage = error instanceof Error ? error.message : 'Errore sconosciuto';
      alert(`Errore nel calcolo della produzione:\n\n${errorMessage}\n\nVerifica che le coordinate siano corrette e riprova. Se il problema persiste, verrà utilizzato un calcolo di fallback.`);
    } finally {
      setCalculatingId(null);
    }
  };

  const hasInvalidProduction = arrays.some(arr => arr.pvProduction === 0);
  const totalPower = arrays.reduce((sum, arr) => sum + arr.pvSize, 0);

  return (
    <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold text-gray-800">Configurazione Falde</h3>
        <button
          onClick={addArray}
          className="px-4 py-2 bg-brand-blue text-white rounded-md hover:bg-opacity-90 text-sm"
        >
          + Aggiungi Falda
        </button>
      </div>

      {hasInvalidProduction && (
        <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded-md">
          <p className="text-sm text-yellow-800">
            ⚠️ Calcola la produzione per tutte le falde prima di procedere
          </p>
        </div>
      )}

      <div className="space-y-4">
        {arrays.map((array, index) => (
          <div key={array.id} className="border border-gray-300 rounded-lg p-4 bg-gray-50">
            <div className="flex justify-between items-start mb-3">
              <input
                type="text"
                value={array.name}
                onChange={(e) => updateArray(array.id, 'name', e.target.value)}
                className="text-base font-semibold bg-transparent border-b border-transparent hover:border-gray-400 focus:border-brand-blue focus:outline-none px-1"
              />
              {arrays.length > 1 && (
                <button
                  onClick={() => removeArray(array.id)}
                  className="text-red-600 hover:text-red-800 text-sm"
                >
                  Rimuovi
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Potenza (kWp)
                </label>
                <input
                  type="number"
                  value={array.pvSize}
                  onChange={(e) => updateArray(array.id, 'pvSize', parseFloat(e.target.value) || 0)}
                  step="0.1"
                  min="0.1"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-brand-blue focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Inclinazione (°)
                </label>
                <input
                  type="number"
                  value={array.tilt}
                  onChange={(e) => updateArray(array.id, 'tilt', parseInt(e.target.value) || 0)}
                  min="0"
                  max="90"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-brand-blue focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Azimut (°)
                </label>
                <input
                  type="number"
                  value={array.azimuth}
                  onChange={(e) => updateArray(array.id, 'azimuth', parseInt(e.target.value) || 0)}
                  min="-180"
                  max="180"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-brand-blue focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Tipo Installazione
                </label>
                <select
                  value={array.installationType}
                  onChange={(e) => updateArray(array.id, 'installationType', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-brand-blue focus:border-transparent"
                >
                  <option value="standard">Standard</option>
                  <option value="integrated">Integrato</option>
                </select>
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-gray-200">
              <div>
                {array.pvProduction > 0 ? (
                  <div className="text-sm">
                    <span className="font-medium text-gray-700">Produzione Specifica: </span>
                    <span className="text-brand-blue font-semibold">{array.pvProduction.toFixed(0)} kWh/kWp</span>
                    <span className="text-gray-500 ml-2">
                      ({(array.pvProduction * array.pvSize).toFixed(0)} kWh/anno)
                    </span>
                  </div>
                ) : (
                  <span className="text-sm text-gray-500">Produzione non calcolata</span>
                )}
              </div>
              <button
                onClick={() => calculateProduction(array.id)}
                disabled={calculatingId === array.id || latitude == null || longitude == null}
                className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-sm"
              >
                {calculatingId === array.id ? 'Calcolo...' : 'Calcola Produzione'}
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <span className="font-medium text-gray-700">Potenza Totale: </span>
            <span className="text-brand-blue font-semibold">{totalPower.toFixed(2)} kWp</span>
          </div>
          <div>
            <span className="font-medium text-gray-700">Produzione Annua Totale: </span>
            <span className="text-brand-blue font-semibold">
              {arrays.reduce((sum, arr) => sum + (arr.pvProduction * arr.pvSize), 0).toFixed(0)} kWh/anno
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
