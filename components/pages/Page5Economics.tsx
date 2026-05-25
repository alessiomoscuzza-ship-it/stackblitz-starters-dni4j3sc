import React, { useEffect } from 'react';
import type { ScenarioInput } from '../../types';
import Tooltip from '../Tooltip';
import TaxationSection from '../TaxationSection';

interface Page5EconomicsProps {
  inputData: ScenarioInput;
  onChange: (updates: Partial<ScenarioInput>) => void;
}

const Page5Economics: React.FC<Page5EconomicsProps> = ({ inputData, onChange }) => {

  useEffect(() => {
    // Nominal power is the MINIMUM between panels and inverter
    const totalPvSize = inputData.useMultipleArrays
      ? inputData.pvArrays.reduce((sum, arr) => sum + arr.pvSize, 0)
      : inputData.pvSize;
    const nominalPower = Math.min(totalPvSize, inputData.inverterSize);

    if (nominalPower >= 20 && inputData.customerType === 'persona_fisica') {
      onChange({ customerType: 'persona_giuridica' });
    }
  }, [inputData.pvSize, inputData.pvArrays, inputData.useMultipleArrays, inputData.inverterSize, inputData.customerType]);

  return (
    <div className="p-4 md:p-6 space-y-4 md:space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-800 mb-2">Parametri Economici e Finanziari</h2>
        <p className="text-gray-600">Configura i costi, incentivi e parametri finanziari avanzati</p>
      </div>

      <div className="bg-white border border-gray-300 rounded-lg p-6 space-y-6">
        <h3 className="text-lg font-semibold text-gray-800">Costi Impianto</h3>

        <div className="max-w-md">
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Costo Impianto Totale (€, IVA escl.) *
          </label>
          <input
            type="number"
            value={inputData.plantCapex}
            onChange={(e) => onChange({ plantCapex: parseFloat(e.target.value) || 0 })}
            step="100"
            min="0"
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-brand-blue focus:border-transparent"
          />
          <p className="text-xs text-gray-500 mt-1">
            Costo chiavi in mano dell'impianto{inputData.hasOptimizers ? ' (comprensivo di ottimizzatori)' : ''}
          </p>
        </div>
      </div>

      <div className="bg-white border border-gray-300 rounded-lg p-6 space-y-6">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-800">Ricavi e Tariffe</h3>
          {inputData.projectType && (
            <span className={`px-3 py-1 rounded-full text-xs font-medium ${
              inputData.projectType === 'ritiro'
                ? 'bg-blue-100 text-blue-800'
                : 'bg-green-100 text-green-800'
            }`}>
              {inputData.projectType === 'ritiro' ? '🔵 Ritiro Dedicato' : '🟢 Cessione Diretta'}
            </span>
          )}
        </div>

        {inputData.projectType === 'cessione' ? (
          <div className="bg-green-50 border border-green-200 rounded-md p-4 mb-4">
            <h4 className="text-sm font-semibold text-green-800 mb-2">Modalità: Cessione Diretta</h4>
            <p className="text-sm text-green-700">
              L'energia prodotta viene venduta integralmente a prezzo fisso.
              Non è previsto autoconsumo: tutto viene immesso in rete e valorizzato.
            </p>
          </div>
        ) : null}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {inputData.projectType === 'cessione' ? (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Prezzo Vendita Energia (€/kWh)
                  <Tooltip text="Prezzo fisso concordato per la vendita dell'energia prodotta. Tipicamente tra 0.08 e 0.15 €/kWh." />
                </label>
                <input
                  type="number"
                  value={inputData.salePricePerKwh || 0.10}
                  onChange={(e) => onChange({ salePricePerKwh: parseFloat(e.target.value) || 0 })}
                  step="0.01"
                  min="0"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-brand-blue focus:border-transparent"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Prezzo di vendita per tutta l'energia prodotta
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Incentivo Aggiuntivo (€/kWh)
                  <Tooltip text="Eventuali incentivi o premi aggiuntivi riconosciuti per la produzione di energia (es. feed-in tariff). Lasciare 0 se non previsti." />
                </label>
                <input
                  type="number"
                  value={inputData.incentivePerKwh || 0}
                  onChange={(e) => onChange({ incentivePerKwh: parseFloat(e.target.value) || 0 })}
                  step="0.01"
                  min="0"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-brand-blue focus:border-transparent"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Incentivi supplementari opzionali
                </p>
              </div>
            </>
          ) : (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Prezzo Ritiro Energia (€/kWh)
                <Tooltip text="Prezzo a cui viene ritirata l'energia immessa in rete. Solitamente tra 0.08 e 0.12 €/kWh per il ritiro dedicato." />
              </label>
              <input
                type="number"
                value={inputData.energySellPrice}
                onChange={(e) => onChange({ energySellPrice: parseFloat(e.target.value) || 0 })}
                step="0.01"
                min="0"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-brand-blue focus:border-transparent"
              />
              <p className="text-xs text-gray-500 mt-1">
                Prezzo di vendita energia immessa in rete
              </p>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Aliquota IVA
            </label>
            <select
              value={inputData.vatRate}
              onChange={(e) => onChange({ vatRate: parseInt(e.target.value, 10) })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-brand-blue focus:border-transparent"
            >
              <option value={0}>Esente (0%)</option>
              <option value={10}>Agevolata (10%)</option>
              <option value={22}>Ordinaria (22%)</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Costi Manutenzione Annui (% Impianto)
            </label>
            <input
              type="number"
              value={inputData.opexPercentage}
              onChange={(e) => onChange({ opexPercentage: parseFloat(e.target.value) || 0 })}
              step="0.1"
              min="0"
              max="10"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-brand-blue focus:border-transparent"
            />
          </div>
        </div>
      </div>

      <TaxationSection inputData={inputData} onChange={onChange} />

      <div className="bg-white border border-gray-300 rounded-lg p-6 space-y-6">
        <h3 className="text-lg font-semibold text-gray-800">Incentivi e Bonus</h3>

        <div className="max-w-md">
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Tipo di Bonus
          </label>
          <select
            value={inputData.bonusType}
            onChange={(e) => onChange({ bonusType: e.target.value as any })}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-brand-blue focus:border-transparent"
          >
            <option value="detrazione">Detrazione Fiscale</option>
            <option value="fondo_perduto">Contributo a Fondo Perduto</option>
            <option value="nessuno">Nessuno</option>
          </select>
        </div>

        {inputData.bonusType === 'detrazione' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Aliquota Detrazione Fiscale (%)
              </label>
              <input
                type="number"
                value={inputData.taxDeductionPercentage}
                onChange={(e) => onChange({ taxDeductionPercentage: parseFloat(e.target.value) || 0 })}
                step="1"
                min="0"
                max="100"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-brand-blue focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Anni Ripartizione Detrazione
              </label>
              <input
                type="number"
                value={inputData.taxDeductionYears}
                onChange={(e) => onChange({ taxDeductionYears: parseInt(e.target.value, 10) || 0 })}
                step="1"
                min="1"
                max="20"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-brand-blue focus:border-transparent"
              />
            </div>
          </div>
        )}

        {inputData.bonusType === 'fondo_perduto' && (
          <div className="max-w-md">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Importo Contributo (€)
            </label>
            <input
              type="number"
              value={inputData.grantAmount}
              onChange={(e) => onChange({ grantAmount: parseFloat(e.target.value) || 0 })}
              step="100"
              min="0"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-brand-blue focus:border-transparent"
            />
          </div>
        )}
      </div>

      <div className="bg-white border border-gray-300 rounded-lg p-6 space-y-6">
        <h3 className="text-lg font-semibold text-gray-800">Parametri Finanziari Avanzati</h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Vita Utile Impianto (anni)
            </label>
            <input
              type="number"
              value={inputData.usefulLife}
              onChange={(e) => onChange({ usefulLife: parseInt(e.target.value, 10) || 0 })}
              step="1"
              min="10"
              max="40"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-brand-blue focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Crescita Prezzo Energia (%/anno)
            </label>
            <input
              type="number"
              value={inputData.energyPriceGrowth}
              onChange={(e) => onChange({ energyPriceGrowth: parseFloat(e.target.value) || 0 })}
              step="0.1"
              min="-5"
              max="15"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-brand-blue focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Inflazione OPEX (%/anno)
            </label>
            <input
              type="number"
              value={inputData.opexInflation}
              onChange={(e) => onChange({ opexInflation: parseFloat(e.target.value) || 0 })}
              step="0.1"
              min="0"
              max="10"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-brand-blue focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Valore Residuo (% Capex)
            </label>
            <input
              type="number"
              value={inputData.residualValuePercentage}
              onChange={(e) => onChange({ residualValuePercentage: parseFloat(e.target.value) || 0 })}
              step="1"
              min="0"
              max="50"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-brand-blue focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Tasso di Sconto (%)
            </label>
            <input
              type="number"
              value={inputData.discountRate}
              onChange={(e) => onChange({ discountRate: parseFloat(e.target.value) || 0 })}
              step="0.1"
              min="0"
              max="15"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-brand-blue focus:border-transparent"
            />
          </div>
        </div>
      </div>

      <div className="bg-white border border-gray-300 rounded-lg p-6 space-y-6">
        <h3 className="text-lg font-semibold text-gray-800">Sostituzioni</h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Anno Sostituzione Inverter
            </label>
            <input
              type="number"
              value={inputData.inverterReplacementYear}
              onChange={(e) => onChange({ inverterReplacementYear: parseInt(e.target.value, 10) || 0 })}
              step="1"
              min="0"
              max="30"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-brand-blue focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Costo Sostituzione Inverter (€)
            </label>
            <input
              type="number"
              value={inputData.inverterReplacementCost}
              onChange={(e) => onChange({ inverterReplacementCost: parseFloat(e.target.value) || 0 })}
              step="100"
              min="0"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-brand-blue focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Anno Sostituzione Batteria
            </label>
            <input
              type="number"
              value={inputData.batteryReplacementYear}
              onChange={(e) => onChange({ batteryReplacementYear: parseInt(e.target.value, 10) || 0 })}
              step="1"
              min="0"
              max="30"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-brand-blue focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Costo Sostituzione Batteria (€)
            </label>
            <input
              type="number"
              value={inputData.batteryReplacementCost}
              onChange={(e) => onChange({ batteryReplacementCost: parseFloat(e.target.value) || 0 })}
              step="100"
              min="0"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-brand-blue focus:border-transparent"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default Page5Economics;
