import React, { useState, useEffect } from 'react';
import { DesignAssistInputs } from '../types';

interface ProjectConditionsEditorProps {
  inputs: DesignAssistInputs;
  onUpdate: (inputs: DesignAssistInputs) => void;
}

export const ProjectConditionsEditor: React.FC<ProjectConditionsEditorProps> = ({
  inputs,
  onUpdate,
}) => {
  const [localInputs, setLocalInputs] = useState(() => {
    if (!inputs.targets) {
      return {
        ...inputs,
        targets: {
          total_panels: 20,
          dc_ac_ratio: 1.2,
          voc_margin: 0.95,
          top_k: 3,
        },
      };
    }
    if (typeof inputs.targets.total_panels !== 'number') {
      return {
        ...inputs,
        targets: {
          ...inputs.targets,
          total_panels: 20,
        },
      };
    }
    return inputs;
  });

  useEffect(() => {
    if (inputs.targets && typeof inputs.targets.total_panels === 'number') {
      setLocalInputs(inputs);
    }
  }, [inputs]);

  const handleSiteChange = (field: keyof typeof inputs.site, value: number) => {
    const updated = {
      ...localInputs,
      site: { ...localInputs.site, [field]: value },
    };
    setLocalInputs(updated);
  };

  const handleTargetsChange = (field: keyof typeof inputs.targets, value: number) => {
    const updated = {
      ...localInputs,
      targets: { ...localInputs.targets, [field]: value },
    };
    setLocalInputs(updated);
  };

  const handleSave = () => {
    onUpdate(localInputs);
  };

  return (
    <div className="space-y-6">
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Condizioni Ambientali Sito</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Temperatura minima (°C)
            </label>
            <input
              type="number"
              value={localInputs.site.Tmin_C}
              onChange={(e) => handleSiteChange('Tmin_C', parseFloat(e.target.value))}
              className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-brand-blue"
            />
            <p className="text-xs text-gray-500 mt-1">Per calcolo Voc@Tmin</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Temperatura massima (°C)
            </label>
            <input
              type="number"
              value={localInputs.site.Tmax_C}
              onChange={(e) => handleSiteChange('Tmax_C', parseFloat(e.target.value))}
              className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-brand-blue"
            />
            <p className="text-xs text-gray-500 mt-1">Per calcolo Vmp@Tmax (retro modulo)</p>
          </div>
        </div>
      </div>

      <div className="bg-green-50 border border-green-200 rounded-lg p-4">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Parametri Progetto</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Numero pannelli da installare
            </label>
            <input
              type="number"
              min="1"
              value={localInputs.targets.total_panels}
              onChange={(e) => handleTargetsChange('total_panels', parseInt(e.target.value))}
              className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-brand-blue"
            />
            <p className="text-xs text-gray-500 mt-1">
              Numero totale di moduli dell'impianto
            </p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Margine Voc (%)
            </label>
            <input
              type="number"
              step="0.01"
              min="0.8"
              max="1"
              value={localInputs.targets.voc_margin}
              onChange={(e) => handleTargetsChange('voc_margin', parseFloat(e.target.value))}
              className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-brand-blue"
            />
            <p className="text-xs text-gray-500 mt-1">
              Margine sicurezza Voc@Tmin vs Vdc_max (0.95 = 5% margine)
            </p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              N. proposte Top-K
            </label>
            <input
              type="number"
              min="1"
              max="10"
              value={localInputs.targets.top_k}
              onChange={(e) => handleTargetsChange('top_k', parseInt(e.target.value))}
              className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-brand-blue"
            />
            <p className="text-xs text-gray-500 mt-1">Numero di configurazioni alternative da mostrare</p>
          </div>
        </div>
      </div>

      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
        <h3 className="text-lg font-semibold text-gray-800 mb-3">Note Tecniche</h3>
        <ul className="text-sm text-gray-700 space-y-1 list-disc list-inside">
          <li>La temperatura minima deve considerare il record storico della zona</li>
          <li>La temperatura massima retro-modulo può raggiungere 70-75°C in estate</li>
          <li>Il margine Voc consigliato è 0.95 (5%) per sicurezza</li>
          <li>L'algoritmo cercherà configurazioni che massimizzano lo score rispettando i vincoli</li>
        </ul>
      </div>

      <div className="flex justify-end">
        <button
          onClick={handleSave}
          className="px-6 py-2 bg-brand-blue text-white rounded hover:bg-blue-700 transition-colors"
        >
          Salva Condizioni
        </button>
      </div>
    </div>
  );
};
