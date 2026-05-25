import React from 'react';
import type { ScenarioInput } from '../../types';
import ProfileCharacterization from '../ProfileCharacterization';
import CustomProfileInput from '../CustomProfileInput';

interface Page2ConsumptionTariffProps {
  inputData: ScenarioInput;
  onChange: (updates: Partial<ScenarioInput>) => void;
}

const Page2ConsumptionTariff: React.FC<Page2ConsumptionTariffProps> = ({ inputData, onChange }) => {
  const handleProfileChange = (id: keyof ScenarioInput['consumptionProfile'], value: string | number | boolean | number[]) => {
    onChange({
      consumptionProfile: {
        ...inputData.consumptionProfile,
        [id]: value,
      },
    });
  };

  const isCessioneDirecta = inputData.projectType === 'cessione';

  return (
    <div className="p-4 md:p-6 space-y-4 md:space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-800 mb-2">
          {isCessioneDirecta ? 'Tariffe Energia' : 'Consumi e Profilo Energetico'}
        </h2>
        <p className="text-gray-600">
          {isCessioneDirecta
            ? 'Definisci le tariffe per il calcolo economico'
            : 'Definisci il consumo annuo e il profilo di utilizzo dell\'energia'}
        </p>
      </div>

      {isCessioneDirecta && (
        <div className="bg-green-50 border-2 border-green-300 rounded-lg p-6">
          <div className="flex items-start gap-3">
            <div className="flex-shrink-0 w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
              <span className="text-2xl">🟢</span>
            </div>
            <div className="flex-1">
              <h3 className="text-lg font-bold text-green-900 mb-2">Cessione Diretta - Vendita Totale</h3>
              <p className="text-green-800 mb-3">
                In questa modalità, tutta l'energia prodotta viene venduta.
                Non è necessario definire profili di consumo o autoconsumo.
              </p>
              <div className="bg-white rounded-lg p-4 border border-green-200">
                <p className="text-sm text-gray-700">
                  <strong>Nota:</strong> I parametri di consumo non sono rilevanti per questo tipo di progetto.
                  Puoi procedere direttamente alla configurazione dell'impianto (Pagina 3).
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {!isCessioneDirecta && (
        <>

      <div className="bg-white border border-gray-300 rounded-lg p-6 space-y-6">
        <h3 className="text-lg font-semibold text-gray-800">Consumo Annuo</h3>

        <div className="max-w-md">
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Consumo Annuo (kWh) *
          </label>
          <input
            type="number"
            value={inputData.annualConsumption}
            onChange={(e) => onChange({ annualConsumption: parseFloat(e.target.value) || 0 })}
            step="100"
            min="0"
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-brand-blue focus:border-transparent"
          />
          <p className="text-xs text-gray-500 mt-1">
            Consumo energetico annuale in kWh
          </p>
        </div>
      </div>

      <div className="bg-white border border-gray-300 rounded-lg p-6 space-y-6">
        <h3 className="text-lg font-semibold text-gray-800">Profilo di Consumo</h3>

        <div className="max-w-md">
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Tipo di Profilo *
          </label>
          <select
            value={inputData.consumptionProfile.type}
            onChange={(e) => handleProfileChange('type', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-brand-blue focus:border-transparent"
          >
            <option value="residenziale">Residenziale</option>
            <option value="ufficio">Ufficio</option>
            <option value="negozi">Negozi</option>
            <option value="ristorazione">Ristorazione</option>
            <option value="industria">Industria</option>
            <option value="agricolo">Agro/Serre/Pompe</option>
            <option value="personalizzato">Personalizzato</option>
          </select>
        </div>

        <ProfileCharacterization
          profile={inputData.consumptionProfile}
          setProfile={(p) => onChange({ consumptionProfile: p })}
        />

        {inputData.consumptionProfile.type === 'personalizzato' && (
          <CustomProfileInput
            percentages={inputData.consumptionProfile.customPercentages}
            setPercentages={(p) => handleProfileChange('customPercentages', p)}
          />
        )}
      </div>

      <div className="bg-white border border-gray-300 rounded-lg p-6 space-y-6">
        <h3 className="text-lg font-semibold text-gray-800">Tariffa Energetica</h3>

        <div className="max-w-md">
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Modello Tariffario *
          </label>
          <select
            value={inputData.pricingModel}
            onChange={(e) => onChange({ pricingModel: e.target.value as any })}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-brand-blue focus:border-transparent"
          >
            <option value="tiers">A Fasce (F1, F2, F3)</option>
            <option value="flat">Flat (Monoraria)</option>
            <option value="package">A Pacchetto (Soglia kWh)</option>
          </select>
        </div>

        {inputData.pricingModel === 'tiers' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Costo Energia F1 (€/kWh)
              </label>
              <input
                type="number"
                value={inputData.energyCostF1}
                onChange={(e) => onChange({ energyCostF1: parseFloat(e.target.value) || 0 })}
                step="0.01"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-brand-blue focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Costo Energia F2 (€/kWh)
              </label>
              <input
                type="number"
                value={inputData.energyCostF2}
                onChange={(e) => onChange({ energyCostF2: parseFloat(e.target.value) || 0 })}
                step="0.01"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-brand-blue focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Costo Energia F3 (€/kWh)
              </label>
              <input
                type="number"
                value={inputData.energyCostF3}
                onChange={(e) => onChange({ energyCostF3: parseFloat(e.target.value) || 0 })}
                step="0.01"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-brand-blue focus:border-transparent"
              />
            </div>
          </div>
        )}

        {inputData.pricingModel === 'flat' && (
          <div className="max-w-md">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Costo Energia Unico (€/kWh)
            </label>
            <input
              type="number"
              value={inputData.energyCostFlat}
              onChange={(e) => onChange({ energyCostFlat: parseFloat(e.target.value) || 0 })}
              step="0.01"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-brand-blue focus:border-transparent"
            />
          </div>
        )}

        {inputData.pricingModel === 'package' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Soglia kWh Inclusi/Anno
              </label>
              <input
                type="number"
                value={inputData.packageKwh}
                onChange={(e) => onChange({ packageKwh: parseFloat(e.target.value) || 0 })}
                step="100"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-brand-blue focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Costo Pacchetto (€/Anno)
              </label>
              <input
                type="number"
                value={inputData.packageCost}
                onChange={(e) => onChange({ packageCost: parseFloat(e.target.value) || 0 })}
                step="10"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-brand-blue focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Costo Extra-Soglia (€/kWh)
              </label>
              <input
                type="number"
                value={inputData.extraKwhCost}
                onChange={(e) => onChange({ extraKwhCost: parseFloat(e.target.value) || 0 })}
                step="0.01"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-brand-blue focus:border-transparent"
              />
            </div>
          </div>
        )}
      </div>
      </>
      )}
    </div>
  );
};

export default Page2ConsumptionTariff;
