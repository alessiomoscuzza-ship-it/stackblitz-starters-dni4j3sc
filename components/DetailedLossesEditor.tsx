import React from 'react';
import type { DetailedSystemLosses } from '../types';

interface DetailedLossesEditorProps {
  losses: DetailedSystemLosses;
  onChange: (losses: DetailedSystemLosses) => void;
  totalLosses: number;
}

const DetailedLossesEditor: React.FC<DetailedLossesEditorProps> = ({
  losses,
  onChange,
  totalLosses
}) => {
  const calculateThermalLosses = (noct: number, thermalCoeff: number, ambientTemp: number): number => {
    const irradiance = 800;
    const cellTemp = ambientTemp + ((noct - 20) * (irradiance / 800));
    const tempDiff = cellTemp - 25;
    return Math.abs(tempDiff * (thermalCoeff / 100));
  };

  const handleChange = (field: keyof DetailedSystemLosses, value: number | boolean) => {
    const newLosses = { ...losses, [field]: value };

    if (field === 'useNOCT' && value === true) {
      newLosses.temperatureLosses = calculateThermalLosses(
        losses.noct,
        losses.thermalCoefficient,
        losses.averageAmbientTemp
      );
    } else if (field === 'noct' || field === 'thermalCoefficient' || field === 'averageAmbientTemp') {
      if (losses.useNOCT) {
        newLosses.temperatureLosses = calculateThermalLosses(
          field === 'noct' ? value as number : losses.noct,
          field === 'thermalCoefficient' ? value as number : losses.thermalCoefficient,
          field === 'averageAmbientTemp' ? value as number : losses.averageAmbientTemp
        );
      }
    }

    onChange(newLosses);
  };

  const lossesConfig = [
    {
      key: 'inverterEfficiency' as const,
      label: 'Efficienza Inverter',
      default: 2,
      tooltip: 'Perdite nella conversione DC→AC (tipico 1-4%)',
      isComplementary: true
    },
    {
      key: 'cableResistance' as const,
      label: 'Resistenza Cavi',
      default: 1.5,
      tooltip: 'Perdite ohmiche nei collegamenti (tipico 1-2%)',
      isComplementary: false
    },
    {
      key: 'moduleMismatch' as const,
      label: 'Mismatching Moduli',
      default: 2,
      tooltip: 'Differenze di prestazione tra moduli (tipico 1-3%)',
      isComplementary: false
    },
    {
      key: 'soiling' as const,
      label: 'Sporcizia',
      default: 3,
      tooltip: 'Polvere, foglie, escrementi (tipico 2-5%)',
      isComplementary: false
    },
    {
      key: 'otherLosses' as const,
      label: 'Altre Perdite',
      default: 1.5,
      tooltip: 'Connessioni, diodi, invecchiamento (tipico 1-2%)',
      isComplementary: false
    }
  ];

  return (
    <div className="bg-gray-50 p-4 rounded-md border border-gray-200 space-y-3">
      <div className="flex justify-between items-center mb-2">
        <h4 className="text-sm font-semibold text-gray-800">Dettaglio Perdite di Sistema</h4>
        <div className="text-right">
          <span className="text-xs text-gray-600">Perdita Totale: </span>
          <span className={`text-lg font-bold ${totalLosses > 20 ? 'text-red-600' : totalLosses > 15 ? 'text-orange-600' : 'text-green-600'}`}>
            {totalLosses.toFixed(1)}%
          </span>
        </div>
      </div>

      <div className="bg-white p-4 rounded-md border border-gray-200 mb-3">
        <div className="flex items-center justify-between mb-3">
          <label className="flex items-center space-x-2">
            <input
              type="checkbox"
              checked={losses.useNOCT}
              onChange={(e) => handleChange('useNOCT', e.target.checked)}
              className="w-4 h-4 text-brand-blue border-gray-300 rounded focus:ring-brand-blue"
            />
            <span className="text-sm font-semibold text-gray-700">Calcola Perdite Termiche da NOCT</span>
          </label>
          {losses.useNOCT && (
            <span className="text-sm font-semibold text-gray-900">
              Perdite: {losses.temperatureLosses.toFixed(2)}%
            </span>
          )}
        </div>

        {losses.useNOCT ? (
          <div className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  NOCT (°C)
                  <span className="ml-1 text-gray-400 cursor-help" title="Nominal Operating Cell Temperature - temperatura di funzionamento delle celle in condizioni standard">
                    ⓘ
                  </span>
                </label>
                <input
                  type="number"
                  value={losses.noct}
                  onChange={(e) => handleChange('noct', parseFloat(e.target.value) || 45)}
                  step="0.5"
                  min="35"
                  max="55"
                  className="w-full px-2 py-1 text-sm border border-gray-300 rounded-md focus:ring-brand-blue focus:border-brand-blue"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Coeff. Termico (%/°C)
                  <span className="ml-1 text-gray-400 cursor-help" title="Coefficiente di temperatura del modulo (tipico -0.3 a -0.5%/°C)">
                    ⓘ
                  </span>
                </label>
                <input
                  type="number"
                  value={losses.thermalCoefficient}
                  onChange={(e) => handleChange('thermalCoefficient', parseFloat(e.target.value) || -0.4)}
                  step="0.01"
                  min="-0.6"
                  max="-0.2"
                  className="w-full px-2 py-1 text-sm border border-gray-300 rounded-md focus:ring-brand-blue focus:border-brand-blue"
                />
              </div>
            </div>
            <div className="bg-blue-50 p-2 rounded-md border border-blue-200">
              <div className="flex items-center justify-between text-sm">
                <span className="text-blue-700">
                  <span className="font-medium">Temp. Ambiente Media:</span> {losses.averageAmbientTemp.toFixed(1)}°C
                </span>
                <span className="text-xs text-blue-600">(rilevata automaticamente dalla località)</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-white p-3 rounded-md border border-gray-200">
            <div className="flex items-center justify-between mb-1">
              <label className="block text-sm font-medium text-gray-700">
                Perdite Termiche
              </label>
              <span className="text-sm font-semibold text-gray-900">
                {losses.temperatureLosses.toFixed(1)}%
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="10"
              step="0.1"
              value={losses.temperatureLosses}
              onChange={(e) => handleChange('temperatureLosses', parseFloat(e.target.value))}
              className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-brand-blue"
            />
            <div className="flex justify-between text-xs text-gray-500 mt-1">
              <span>0%</span>
              <span className="cursor-help" title="Riduzione efficienza con alte temperature (tipico 3-5%)">ⓘ</span>
              <span>10%</span>
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {lossesConfig.map(({ key, label, tooltip, isComplementary }) => {
          const displayValue = isComplementary ? 100 - losses[key] : losses[key];
          const displayLabel = isComplementary ? `${label} (%)` : label;

          return (
            <div key={key} className="bg-white p-3 rounded-md border border-gray-200">
              <div className="flex items-center justify-between mb-1">
                <label className="block text-sm font-medium text-gray-700">
                  {displayLabel}
                </label>
                <span className="text-sm font-semibold text-gray-900">
                  {displayValue.toFixed(1)}%
                </span>
              </div>
              <input
                type="range"
                min={isComplementary ? "90" : "0"}
                max={isComplementary ? "100" : "10"}
                step="0.1"
                value={isComplementary ? 100 - losses[key] : losses[key]}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  handleChange(key, isComplementary ? 100 - val : val);
                }}
                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-brand-blue"
              />
              <div className="flex justify-between text-xs text-gray-500 mt-1">
                <span>{isComplementary ? '90%' : '0%'}</span>
                <span title={tooltip} className="cursor-help">ⓘ</span>
                <span>{isComplementary ? '100%' : '10%'}</span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="bg-blue-50 p-3 rounded-md border border-blue-200 text-sm text-blue-900">
        <p className="font-medium mb-1">Note:</p>
        <ul className="text-xs space-y-1 list-disc list-inside">
          <li>Il valore standard totale è 14% per impianti ben progettati</li>
          <li>Impianti con ottimizzatori possono ridurre mismatching e perdite termiche</li>
          <li>La pulizia regolare dei moduli riduce le perdite da sporcizia</li>
          <li>Temperature operative elevate aumentano le perdite termiche</li>
        </ul>
      </div>
    </div>
  );
};

export default DetailedLossesEditor;
