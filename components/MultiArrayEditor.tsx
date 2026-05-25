import React, { useState } from 'react';
import type { PVArray } from '../types';
import { calculateSpecificProduction } from '../services/pvProductionService';

interface MultiArrayEditorProps {
  arrays: PVArray[];
  onChange: (arrays: PVArray[]) => void;
  onClose: () => void;
  location: string;
  latitude: number | null;
  longitude: number | null;
  installationAddress: string;
}

const MultiArrayEditor: React.FC<MultiArrayEditorProps> = ({
  arrays,
  onChange,
  onClose,
  location,
  latitude,
  longitude,
  installationAddress,
}) => {
  const createDefaultArray = (index: number): PVArray => {
    return {
      id: `array-${Date.now()}-${Math.random()}`,
      name: `Falda ${index + 1}`,
      pvSize: 3,
      tilt: 30,
      azimuth: 0,
      installationType: 'standard',
      pvProduction: 0,
    };
  };

  const [editingArrays, setEditingArrays] = useState<PVArray[]>(
    arrays.length > 0 ? arrays : [createDefaultArray(0)]
  );
  const [calculating, setCalculating] = useState<string | null>(null);

  const addArray = () => {
    setEditingArrays([...editingArrays, createDefaultArray(editingArrays.length)]);
  };

  const removeArray = (id: string) => {
    setEditingArrays(editingArrays.filter(arr => arr.id !== id));
  };

  const updateArray = (id: string, field: keyof PVArray, value: any) => {
    setEditingArrays(editingArrays.map(arr =>
      arr.id === id ? { ...arr, [field]: value } : arr
    ));
  };

  const calculateProduction = async (arrayId: string) => {
    const array = editingArrays.find(a => a.id === arrayId);
    if (!array) return;

    setCalculating(arrayId);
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
      alert('Errore nel calcolo della produzione. Riprova.');
    } finally {
      setCalculating(null);
    }
  };

  const handleSave = () => {
    const hasInvalidProduction = editingArrays.some(arr => arr.pvProduction === 0);
    if (hasInvalidProduction) {
      alert('Calcola la produzione per tutte le falde prima di salvare.');
      return;
    }
    onChange(editingArrays);
    onClose();
  };

  const totalPower = editingArrays.reduce((sum, arr) => sum + arr.pvSize, 0);

  return (
    <>
      <div
        className="fixed inset-0 bg-black bg-opacity-50 z-40"
        onClick={onClose}
      />
      <div className="fixed top-0 right-0 h-full w-full md:w-[700px] bg-white shadow-2xl z-50 overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-200 p-4 flex items-center justify-between z-10">
          <div>
            <h2 className="text-xl font-bold text-gray-800">Configurazione Multi-Falda</h2>
            <p className="text-sm text-gray-600">Potenza totale: {totalPower.toFixed(2)} kWp</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <svg className="w-6 h-6 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-6 space-y-6">
          {editingArrays.map((array, index) => (
            <div key={array.id} className="border border-gray-300 rounded-lg p-4 bg-gray-50">
              <div className="flex items-center justify-between mb-4">
                <input
                  type="text"
                  value={array.name}
                  onChange={(e) => updateArray(array.id, 'name', e.target.value)}
                  className="text-lg font-bold text-gray-800 bg-transparent border-b border-gray-300 focus:border-brand-blue outline-none"
                />
                {editingArrays.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeArray(array.id)}
                    className="text-red-500 hover:text-red-700 p-1"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-1 block">
                    Potenza (kWp)
                  </label>
                  <input
                    type="number"
                    value={array.pvSize}
                    onChange={(e) => updateArray(array.id, 'pvSize', parseFloat(e.target.value) || 0)}
                    step={0.1}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  />
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-700 mb-1 block">
                    Inclinazione (°)
                  </label>
                  <input
                    type="number"
                    value={array.tilt}
                    onChange={(e) => updateArray(array.id, 'tilt', parseFloat(e.target.value) || 0)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  />
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-700 mb-1 block">
                    Azimut (°)
                  </label>
                  <input
                    type="number"
                    value={array.azimuth}
                    onChange={(e) => updateArray(array.id, 'azimuth', parseFloat(e.target.value) || 0)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  />
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-700 mb-1 block">
                    Tipo Installazione
                  </label>
                  <select
                    value={array.installationType}
                    onChange={(e) => updateArray(array.id, 'installationType', e.target.value as 'standard' | 'integrato')}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  >
                    <option value="standard">Standard</option>
                    <option value="integrato">Integrato</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-between bg-white p-3 rounded-md border border-gray-200">
                <div>
                  <p className="text-sm font-medium text-gray-700">Produzione Specifica</p>
                  {array.pvProduction > 0 ? (
                    <p className="text-lg font-bold text-green-600">
                      {array.pvProduction.toFixed(0)} kWh/kWp/anno
                    </p>
                  ) : (
                    <p className="text-sm text-gray-500">Non calcolata</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => calculateProduction(array.id)}
                  disabled={calculating === array.id}
                  className="px-4 py-2 bg-brand-blue text-white rounded-md hover:bg-opacity-90 disabled:bg-gray-400"
                >
                  {calculating === array.id ? 'Calcolo...' : 'Calcola'}
                </button>
              </div>
            </div>
          ))}

          <button
            type="button"
            onClick={addArray}
            className="w-full py-3 border-2 border-dashed border-gray-300 rounded-lg text-gray-600 hover:border-brand-blue hover:text-brand-blue transition-colors flex items-center justify-center space-x-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            <span className="font-medium">Aggiungi Falda</span>
          </button>
        </div>

        <div className="sticky bottom-0 bg-white border-t border-gray-200 p-4 flex justify-end space-x-3">
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
          >
            Annulla
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="px-6 py-2 bg-brand-blue text-white rounded-md hover:bg-opacity-90"
          >
            Salva Configurazione
          </button>
        </div>
      </div>
    </>
  );
};

export default MultiArrayEditor;
