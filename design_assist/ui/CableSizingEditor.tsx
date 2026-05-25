import React, { useState, useEffect } from 'react';
import { DesignAssist, CableInputData, CableSegment } from '../types';
import { calculateCableSection, getDefaultCableInputs } from '../engine/cableSizer';
import { getSegmentsFromDiagram } from '../engine/diagramGenerator';

interface CableSizingEditorProps {
  designAssist: DesignAssist;
  onUpdate: (updates: Partial<DesignAssist>) => void;
}

export const CableSizingEditor: React.FC<CableSizingEditorProps> = ({ designAssist, onUpdate }) => {
  const [cableInputs, setCableInputs] = useState<Record<string, Partial<CableInputData>>>({});
  const [calculatedSegments, setCalculatedSegments] = useState<CableSegment[]>([]);

  useEffect(() => {
    if (designAssist.diagram && designAssist.diagram.nodes && designAssist.diagram.nodes.length > 0) {
      const segments = getSegmentsFromDiagram(designAssist.diagram);
      const defaultInputs: Record<string, Partial<CableInputData>> = {};

      segments.forEach((seg) => {
        defaultInputs[seg.segment_id] = getDefaultCableInputs(
          seg.segment_id,
          seg.from_type,
          seg.to_type,
          designAssist.inputs,
          designAssist.results
        );
      });

      setCableInputs(defaultInputs);
    }
  }, [designAssist.diagram]);

  const handleCalculateAll = () => {
    const results: CableSegment[] = [];

    Object.entries(cableInputs).forEach(([segmentId, input]) => {
      if (input.segment_id && input.system && input.V_ref && input.I_design) {
        const fullInput: CableInputData = {
          segment_id: input.segment_id,
          system: input.system,
          from_node: '',
          to_node: '',
          length_m: input.length_m || 10,
          posing: input.posing || 'canale',
          temp_ambient_C: input.temp_ambient_C || 40,
          grouping: input.grouping || 2,
          deltaV_max_percent: input.deltaV_max_percent || 2.0,
          V_ref: input.V_ref,
          I_design: input.I_design,
          I_protection: input.I_protection,
        };

        const result = calculateCableSection(fullInput);
        results.push(result);
      }
    });

    setCalculatedSegments(results);

    onUpdate({
      cable_sizing: { segments: results },
    });
  };

  const handleInputChange = (segmentId: string, field: string, value: any) => {
    setCableInputs((prev) => ({
      ...prev,
      [segmentId]: {
        ...prev[segmentId],
        [field]: value,
      },
    }));
  };

  const hasDiagram = designAssist.diagram && designAssist.diagram.nodes && designAssist.diagram.nodes.length > 0;

  if (!hasDiagram) {
    return (
      <div className="text-center py-12">
        <div className="text-6xl mb-4">🔌</div>
        <h3 className="text-lg font-medium text-gray-800 mb-2">Schema non disponibile</h3>
        <p className="text-gray-600">
          Genera prima la configurazione nella sezione [C] Risultati & Schema
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-800">Dimensionamento Cavi</h3>
        <button
          onClick={handleCalculateAll}
          className="px-6 py-2 bg-brand-blue text-white rounded hover:bg-blue-700 transition-colors"
        >
          Calcola Tutti i Cavi
        </button>
      </div>

      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
        <h4 className="font-semibold text-gray-800 mb-2">Istruzioni</h4>
        <p className="text-sm text-gray-700">
          Per ogni tratto, inserisci la lunghezza del cavo e i parametri di posa. L'algoritmo calcolerà
          automaticamente la sezione minima che rispetta i vincoli di caduta di tensione e portata.
        </p>
      </div>

      <div className="space-y-4">
        {Object.entries(cableInputs).map(([segmentId, input]) => (
          <div key={segmentId} className="bg-white border border-gray-200 rounded-lg p-4">
            <h4 className="font-semibold text-gray-800 mb-3">{segmentId}</h4>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Lunghezza (m)</label>
                <input
                  type="number"
                  value={input.length_m || 10}
                  onChange={(e) => handleInputChange(segmentId, 'length_m', parseFloat(e.target.value))}
                  className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-brand-blue"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Posa</label>
                <select
                  value={input.posing || 'canale'}
                  onChange={(e) => handleInputChange(segmentId, 'posing', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-brand-blue"
                >
                  <option value="aria">Aria/Passerella</option>
                  <option value="canale">Canale/Tubo</option>
                  <option value="interrata">Interrata</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Temp. ambiente (°C)</label>
                <input
                  type="number"
                  value={input.temp_ambient_C || 40}
                  onChange={(e) => handleInputChange(segmentId, 'temp_ambient_C', parseFloat(e.target.value))}
                  className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-brand-blue"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Raggruppamento</label>
                <input
                  type="number"
                  min="1"
                  value={input.grouping || 2}
                  onChange={(e) => handleInputChange(segmentId, 'grouping', parseInt(e.target.value))}
                  className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-brand-blue"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">ΔV max (%)</label>
                <input
                  type="number"
                  step="0.1"
                  value={input.deltaV_max_percent || 2.0}
                  onChange={(e) => handleInputChange(segmentId, 'deltaV_max_percent', parseFloat(e.target.value))}
                  className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-brand-blue"
                />
              </div>
            </div>

            {calculatedSegments.find((seg) => seg.segment_id === segmentId) && (
              <div className="bg-green-50 border border-green-200 rounded p-3">
                {(() => {
                  const result = calculatedSegments.find((seg) => seg.segment_id === segmentId);
                  if (!result) return null;

                  const deltaVOk = result.deltaV_percent <= (input.deltaV_max_percent || 2.0);
                  const IzOk = result.Iz_corrected_A >= result.I_required_A;

                  return (
                    <div className="space-y-2">
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                        <div>
                          <span className="text-gray-600">Sezione:</span>{' '}
                          <span className="font-medium">{result.section_mm2} mm²</span>
                        </div>
                        <div>
                          <span className="text-gray-600">ΔV:</span>{' '}
                          <span className={`font-medium ${deltaVOk ? 'text-green-700' : 'text-red-700'}`}>
                            {result.deltaV_percent.toFixed(2)}%
                          </span>
                        </div>
                        <div>
                          <span className="text-gray-600">Iz:</span>{' '}
                          <span className={`font-medium ${IzOk ? 'text-green-700' : 'text-red-700'}`}>
                            {result.Iz_corrected_A.toFixed(1)} A
                          </span>
                        </div>
                        <div>
                          <span className="text-gray-600">Margine:</span>{' '}
                          <span className="font-medium">{result.margine_Iz_percent.toFixed(1)}%</span>
                        </div>
                      </div>

                      <div className="text-xs text-gray-600">
                        K fattori: KT={result.K.KT.toFixed(2)}, KG={result.K.KG.toFixed(2)}, Kposa=
                        {result.K.Kposa.toFixed(2)}
                      </div>

                      {result.warnings.length > 0 && (
                        <div className="space-y-1">
                          {result.warnings.map((warning, idx) => (
                            <p key={idx} className="text-sm text-red-700">
                              ⚠️ {warning}
                            </p>
                          ))}
                        </div>
                      )}

                      {result.notes.length > 0 && (
                        <div className="space-y-1">
                          {result.notes.map((note, idx) => (
                            <p key={idx} className="text-xs text-gray-600">
                              💡 {note}
                            </p>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
            )}
          </div>
        ))}
      </div>

      {calculatedSegments.length > 0 && (
        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <h4 className="font-semibold text-gray-800 mb-3">Riepilogo Cavi</h4>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 py-2 text-left">Tratto</th>
                  <th className="px-3 py-2 text-left">Sezione</th>
                  <th className="px-3 py-2 text-left">Lunghezza</th>
                  <th className="px-3 py-2 text-left">ΔV%</th>
                  <th className="px-3 py-2 text-left">Stato</th>
                </tr>
              </thead>
              <tbody>
                {calculatedSegments.map((seg) => {
                  const input = cableInputs[seg.segment_id];
                  const deltaVOk = seg.deltaV_percent <= (input?.deltaV_max_percent || 2.0);
                  const IzOk = seg.Iz_corrected_A >= seg.I_required_A;
                  const ok = deltaVOk && IzOk;

                  return (
                    <tr key={seg.segment_id} className="border-t">
                      <td className="px-3 py-2">{seg.segment_id}</td>
                      <td className="px-3 py-2 font-medium">{seg.section_mm2} mm²</td>
                      <td className="px-3 py-2">{seg.length_m} m</td>
                      <td className="px-3 py-2">{seg.deltaV_percent.toFixed(2)}%</td>
                      <td className="px-3 py-2">
                        <span
                          className={`px-2 py-1 rounded text-xs ${
                            ok ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                          }`}
                        >
                          {ok ? 'OK' : 'VERIFICA'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
