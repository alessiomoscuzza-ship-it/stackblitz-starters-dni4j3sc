import React from 'react';
import type { SectionBData, CableSegmentInput, CablePosing } from '../types';

interface Props {
  data: SectionBData;
  onChange: (data: SectionBData) => void;
}

export function SectionB_Cables({ data, onChange }: Props) {
  const addCableSegment = () => {
    const newSegment: CableSegmentInput = {
      id: `cable_${Date.now()}`,
      name: `Tratta ${data.cable_segments.length + 1}`,
      from: 'Campo FV',
      to: 'Inverter',
      length_m: 10,
      cable_type: 'FG16OR16',
      posing: 'canale',
      cables_in_conduit: 1,
    };
    onChange({
      ...data,
      cable_segments: [...data.cable_segments, newSegment],
    });
  };

  const updateSegment = (index: number, updates: Partial<CableSegmentInput>) => {
    const newSegments = [...data.cable_segments];
    newSegments[index] = { ...newSegments[index], ...updates };
    onChange({
      ...data,
      cable_segments: newSegments,
    });
  };

  const removeSegment = (index: number) => {
    onChange({
      ...data,
      cable_segments: data.cable_segments.filter((_, i) => i !== index),
    });
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-semibold text-gray-900">B – Cavi e Tratte</h2>
          <button
            onClick={addCableSegment}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors text-sm font-medium"
          >
            + Aggiungi Tratta
          </button>
        </div>

        {data.cable_segments.length === 0 && (
          <div className="text-center py-12 text-gray-500">
            Nessuna tratta configurata. Clicca "+ Aggiungi Tratta" per iniziare.
          </div>
        )}

        <div className="space-y-4">
          {data.cable_segments.map((segment, idx) => (
            <div key={segment.id} className="border border-gray-200 rounded-lg p-4">
              <div className="flex justify-between items-start mb-4">
                <h3 className="font-medium text-gray-900">{segment.name}</h3>
                <button
                  onClick={() => removeSegment(idx)}
                  className="text-red-600 hover:text-red-800 text-sm font-medium"
                >
                  Rimuovi
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Nome Tratta
                  </label>
                  <input
                    type="text"
                    value={segment.name}
                    onChange={(e) => updateSegment(idx, { name: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Da</label>
                  <input
                    type="text"
                    value={segment.from}
                    onChange={(e) => updateSegment(idx, { from: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                    placeholder="es. Campo FV"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">A</label>
                  <input
                    type="text"
                    value={segment.to}
                    onChange={(e) => updateSegment(idx, { to: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                    placeholder="es. Inverter"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Lunghezza (m)
                  </label>
                  <input
                    type="number"
                    value={segment.length_m}
                    onChange={(e) =>
                      updateSegment(idx, { length_m: parseFloat(e.target.value) || 0 })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                    min="0"
                    step="0.1"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Tipo Cavo
                  </label>
                  <select
                    value={segment.cable_type}
                    onChange={(e) => updateSegment(idx, { cable_type: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  >
                    <option value="FG16OR16">FG16OR16 (Unipolare)</option>
                    <option value="FG7OR">FG7OR (Multipolare)</option>
                    <option value="N1VV-K">N1VV-K (Bassa Tensione)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Tipo Posa
                  </label>
                  <select
                    value={segment.posing}
                    onChange={(e) =>
                      updateSegment(idx, { posing: e.target.value as CablePosing })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  >
                    <option value="aria">In Aria</option>
                    <option value="canale">In Canale</option>
                    <option value="interrata">Interrata</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Cavi in Conduttura
                  </label>
                  <input
                    type="number"
                    value={segment.cables_in_conduit}
                    onChange={(e) =>
                      updateSegment(idx, { cables_in_conduit: parseInt(e.target.value) || 1 })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                    min="1"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
