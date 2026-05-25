import React from 'react';
import type { SectionCData } from '../types';

interface Props {
  data: SectionCData;
  onChange: (data: SectionCData) => void;
}

export function SectionC_Conditions({ data, onChange }: Props) {
  const updateSite = (updates: Partial<typeof data.site>) => {
    onChange({
      ...data,
      site: { ...data.site, ...updates },
    });
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-6">C – Condizioni Progetto</h2>

        <div className="space-y-6">
          <div>
            <h3 className="font-medium text-gray-900 mb-4">Condizioni Ambientali</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Località (opzionale)
                </label>
                <input
                  type="text"
                  value={data.site.location || ''}
                  onChange={(e) => updateSite({ location: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="es. Milano"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Temperatura Min (°C)
                </label>
                <input
                  type="number"
                  value={data.site.Tmin_C}
                  onChange={(e) => updateSite({ Tmin_C: parseFloat(e.target.value) || -10 })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  step="0.1"
                />
                <p className="mt-1 text-xs text-gray-500">
                  Usata per calcolo Voc max (stringhe)
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Temperatura Max (°C)
                </label>
                <input
                  type="number"
                  value={data.site.Tmax_C}
                  onChange={(e) => updateSite({ Tmax_C: parseFloat(e.target.value) || 70 })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  step="0.1"
                />
                <p className="mt-1 text-xs text-gray-500">
                  Usata per calcolo Vmp min (stringhe)
                </p>
              </div>
            </div>
          </div>

          <div className="border-t border-gray-200 pt-6">
            <h3 className="font-medium text-gray-900 mb-4">Parametri Avanzati (Opzionali)</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  DC/AC Ratio Target
                </label>
                <input
                  type="number"
                  value={data.dc_ac_ratio_target || 1.2}
                  onChange={(e) =>
                    onChange({ ...data, dc_ac_ratio_target: parseFloat(e.target.value) || 1.2 })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  step="0.1"
                  min="0.8"
                  max="1.5"
                />
                <p className="mt-1 text-xs text-gray-500">
                  Rapporto ideale potenza DC/AC (tipico: 1.1-1.3)
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Margine Voc (%)
                </label>
                <input
                  type="number"
                  value={data.voc_margin_percent || 15}
                  onChange={(e) =>
                    onChange({ ...data, voc_margin_percent: parseFloat(e.target.value) || 15 })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  step="1"
                  min="5"
                  max="30"
                />
                <p className="mt-1 text-xs text-gray-500">
                  Margine di sicurezza rispetto a Vdc max inverter
                </p>
              </div>
            </div>
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-start">
              <svg
                className="w-5 h-5 text-blue-600 mt-0.5 mr-3"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              <div>
                <h4 className="text-sm font-medium text-blue-900 mb-1">
                  Temperature di Riferimento
                </h4>
                <ul className="text-sm text-blue-800 space-y-1">
                  <li>
                    <strong>Tmin:</strong> Determina la tensione Voc massima delle stringhe
                    (condizione più critica)
                  </li>
                  <li>
                    <strong>Tmax:</strong> Determina la tensione Vmp minima delle stringhe (verifica
                    range MPPT)
                  </li>
                  <li>
                    Valori tipici Italia: Tmin -10°C (Nord) / 0°C (Sud), Tmax 70°C (moduli sotto
                    sole)
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
