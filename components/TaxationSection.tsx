import React from 'react';
import type { ScenarioInput, TaxationClientType, PlantUsageType } from '../types';
import { getTaxationWarnings } from '../services/taxationService';

interface TaxationSectionProps {
  inputData: ScenarioInput;
  onChange: (updates: Partial<ScenarioInput>) => void;
}

const TaxationSection: React.FC<TaxationSectionProps> = ({ inputData, onChange }) => {
  const warnings = getTaxationWarnings(inputData);

  // Calcolo potenza nominale
  const totalPvSize = inputData.useMultipleArrays
    ? inputData.pvArrays.reduce((sum, arr) => sum + arr.pvSize, 0)
    : inputData.pvSize;
  const nominalPower = Math.min(totalPvSize, inputData.inverterSize);
  const isUnder20kW = nominalPower < 20;

  return (
    <div className="bg-white border border-gray-300 rounded-lg p-6 space-y-6">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-10 h-10 bg-orange-100 rounded-full flex items-center justify-center">
          <span className="text-xl">📊</span>
        </div>
        <div>
          <h3 className="text-lg font-semibold text-gray-800">
            Tassazione Energia Venduta
            {inputData.projectType && (
              <span className={`ml-3 px-3 py-1 rounded-full text-xs font-medium ${
                inputData.projectType === 'ritiro'
                  ? 'bg-blue-100 text-blue-800'
                  : 'bg-green-100 text-green-800'
              }`}>
                {inputData.projectType === 'ritiro' ? 'Ritiro Dedicato' : 'Cessione Diretta'}
              </span>
            )}
          </h3>
          <p className="text-sm text-gray-600">
            {inputData.projectType === 'cessione'
              ? 'Configura i parametri fiscali per la vendita integrale dell\'energia'
              : 'Configura i parametri fiscali per il ritiro dedicato GSE'
            }
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {inputData.projectType === 'cessione' ? (
          <>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Tipologia Cliente *
              </label>
              <select
                value={inputData.taxationClientType || 'persona_giuridica'}
                onChange={(e) => {
                  const newType = e.target.value as TaxationClientType;
                  onChange({
                    taxationClientType: newType,
                    // Reset agrivoltaico se cambio tipo
                    isAgrivoltaico: false
                  });
                }}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-brand-blue focus:border-transparent"
              >
                <option value="persona_giuridica">Persona Giuridica (SRL/SRLS)</option>
                <option value="impresa_agricola">Impresa Agricola</option>
              </select>
              <p className="text-xs text-gray-500 mt-1">
                La cessione diretta richiede attività d'impresa
              </p>
            </div>

            {inputData.taxationClientType === 'impresa_agricola' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Tipo Impianto Agricolo
                </label>
                <select
                  value={inputData.isAgrivoltaico ? 'agrivoltaico' : 'standard'}
                  onChange={(e) => onChange({ isAgrivoltaico: e.target.value === 'agrivoltaico' })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-brand-blue focus:border-transparent"
                >
                  <option value="standard">Impianto Agricolo Standard</option>
                  <option value="agrivoltaico">Agrivoltaico (≤260k kWh = 0% tasse)</option>
                </select>
                <p className="text-xs text-gray-500 mt-1">
                  {inputData.isAgrivoltaico
                    ? '✅ Agrivoltaico: fino a 260.000 kWh/anno = 0% tasse'
                    : 'Standard: forfettario 25% → IRPEF'}
                </p>
              </div>
            )}

            {inputData.taxationClientType === 'impresa_agricola' && inputData.isAgrivoltaico && (
              <div className="md:col-span-2">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={inputData.isGroundMountedPost2026 || false}
                    onChange={(e) => onChange({ isGroundMountedPost2026: e.target.checked })}
                    className="w-5 h-5 text-brand-blue border-gray-300 rounded focus:ring-2 focus:ring-brand-blue"
                  />
                  <span className="text-sm font-medium text-gray-700">
                    Impianto a Terra costruito dopo il 2026
                  </span>
                </label>
                {inputData.isGroundMountedPost2026 && (
                  <div className="bg-orange-50 border-l-4 border-orange-400 p-3 mt-3 rounded">
                    <p className="text-sm text-orange-800">
                      ⚠️ <strong>Attenzione:</strong> Per impianti a terra costruiti dopo il 2026,
                      la produzione energetica è <strong>SEMPRE soggetta a tassazione ordinaria</strong>,
                      anche se agrivoltaici. Non si applica l'esenzione fino a 260.000 kWh.
                    </p>
                  </div>
                )}
              </div>
            )}

            {inputData.taxationClientType === 'impresa_agricola' && (
              <div className={!inputData.isAgrivoltaico ? 'md:col-span-2' : ''}>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Scaglione IRPEF (%)
                </label>
                <select
                  value={inputData.irpefBracket || 35}
                  onChange={(e) => onChange({ irpefBracket: parseInt(e.target.value) as 23 | 35 | 43 })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-brand-blue focus:border-transparent"
                >
                  <option value={23}>23% (fino a 28.000€/anno)</option>
                  <option value={35}>35% (28.000-50.000€/anno)</option>
                  <option value={43}>43% (oltre 50.000€/anno)</option>
                </select>
                <p className="text-xs text-gray-500 mt-1">
                  Scaglione IRPEF per impresa agricola
                </p>
              </div>
            )}
          </>
        ) : (
          <>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Potenza Nominale Impianto
              </label>
              <input
                type="text"
                value={`${nominalPower.toFixed(2)} kW ${isUnder20kW ? '(< 20 kW)' : '(≥ 20 kW)'}`}
                disabled
                className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50 text-gray-600"
              />
              <p className="text-xs text-gray-500 mt-1">
                Min(Pannelli: {totalPvSize.toFixed(2)} kW, Inverter: {inputData.inverterSize.toFixed(2)} kW)
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Tipologia Cliente
              </label>
              <select
                value={inputData.customerType}
                onChange={(e) => {
                  const newType = e.target.value as 'persona_fisica' | 'persona_giuridica';
                  onChange({ customerType: newType });
                }}
                disabled={!isUnder20kW}
                className={`w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-brand-blue focus:border-transparent ${
                  !isUnder20kW ? 'bg-gray-100 cursor-not-allowed' : ''
                }`}
              >
                {isUnder20kW && <option value="persona_fisica">Persona Fisica</option>}
                <option value="persona_giuridica">Persona Giuridica (P.IVA)</option>
              </select>
              <p className="text-xs text-gray-500 mt-1">
                {isUnder20kW ? 'Scegli il tipo di cliente' : 'P.IVA obbligatoria ≥ 20 kW'}
              </p>
            </div>

            {inputData.customerType === 'persona_fisica' && isUnder20kW && (
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Scaglione IRPEF (%)
                </label>
                <select
                  value={inputData.irpefBracket}
                  onChange={(e) => onChange({ irpefBracket: parseInt(e.target.value) as 23 | 35 | 43 })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-brand-blue focus:border-transparent max-w-md"
                >
                  <option value={23}>23% (fino a 28.000€/anno)</option>
                  <option value={35}>35% (28.000-50.000€/anno)</option>
                  <option value={43}>43% (oltre 50.000€/anno)</option>
                </select>
              </div>
            )}
          </>
        )}
      </div>

      {/* Box informativi per RITIRO DEDICATO */}
      {inputData.projectType === 'ritiro' && inputData.customerType === 'persona_fisica' && isUnder20kW && (
        <div className="bg-blue-50 border-l-4 border-blue-400 p-4 rounded">
          <div className="flex items-start gap-3">
            <div className="flex-shrink-0">
              <span className="text-2xl">ℹ️</span>
            </div>
            <div>
              <h4 className="text-sm font-bold text-blue-900">Ritiro Dedicato - Persona Fisica (&lt; 20 kW)</h4>
              <ul className="text-sm text-blue-800 mt-2 space-y-1 list-disc list-inside">
                <li><strong>Senza obbligo di P.IVA</strong></li>
                <li>Energia ceduta tassata come <strong>reddito diverso</strong></li>
                <li>Scaglione IRPEF: {inputData.irpefBracket}%</li>
                <li>Da dichiarare in <strong>730 (riga D5)</strong> o Redditi PF (RL14)</li>
                <li><strong>NO IVA</strong> applicata</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {inputData.projectType === 'ritiro' && (inputData.customerType === 'persona_giuridica' || !isUnder20kW) && (
        <div className="bg-blue-50 border-l-4 border-blue-400 p-4 rounded">
          <div className="flex items-start gap-3">
            <div className="flex-shrink-0">
              <span className="text-2xl">🏢</span>
            </div>
            <div>
              <h4 className="text-sm font-bold text-blue-900">Ritiro Dedicato - Persona Giuridica / P.IVA</h4>
              <ul className="text-sm text-blue-800 mt-2 space-y-1 list-disc list-inside">
                <li><strong>IRES: 24%</strong> sul reddito d'impresa</li>
                <li><strong>IVA: 10%</strong> sull'energia venduta</li>
                <li><strong>Ritenuta d'acconto GSE: 4%</strong></li>
                <li>Obbligo di emettere <strong>fattura al GSE</strong></li>
                {!isUnder20kW && <li><strong>Obbligatorio per impianti ≥ 20 kW</strong></li>}
              </ul>
            </div>
          </div>
        </div>
      )}


      {/* Persona Giuridica - Info IRES + IRAP */}
      {inputData.taxationClientType === 'persona_giuridica' && (
        <div className="bg-blue-50 border-l-4 border-blue-400 p-4 rounded">
          <div className="flex items-start gap-3">
            <div className="flex-shrink-0">
              <span className="text-2xl">🏢</span>
            </div>
            <div>
              <h4 className="text-sm font-bold text-blue-900">Tassazione Società (SRL/SRLS)</h4>
              <p className="text-sm text-blue-800 mt-2">
                La vendita di energia è soggetta a tassazione ordinaria d'impresa:
              </p>
              <ul className="text-sm text-blue-800 mt-2 space-y-1 list-disc list-inside">
                <li><strong>IRES 24%</strong> sull'utile netto</li>
                <li><strong>IRAP 3,9%</strong> (aliquota standard)</li>
                <li><strong>IVA 10-22%</strong> su corrispettivo (partita di giro)</li>
                <li><strong>Ritenuta d'acconto 4%</strong> applicata dal GSE</li>
              </ul>
              <p className="text-sm text-blue-800 mt-2 font-medium">
                💡 Tassazione effettiva totale: <strong>~28% sull'utile netto</strong>
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Agrivoltaico - Regime Agevolato */}
      {inputData.isAgrivoltaico && inputData.taxationClientType === 'impresa_agricola' && (
        <div className="bg-green-50 border-l-4 border-green-400 p-4 rounded">
          <div className="flex items-start gap-3">
            <div className="flex-shrink-0">
              <span className="text-2xl">🌾</span>
            </div>
            <div>
              <h4 className="text-sm font-bold text-green-900">Agrivoltaico - Regime Fiscale Agevolato</h4>
              <p className="text-sm text-green-800 mt-2">
                <strong>Entro 260.000 kWh/anno:</strong> Reddito agrario → <strong className="text-green-600">0% tasse ✅</strong>
              </p>
              <p className="text-sm text-green-800 mt-2">
                <strong>Oltre soglia:</strong> Sul ricavo eccedente, il 25% diventa imponibile e viene tassato con IRPEF
              </p>
              <p className="text-sm text-green-800 mt-2 font-medium">
                💡 Tassazione effettiva: <strong>6-10% sul ricavo eccedente</strong>
              </p>
              <div className="bg-green-100 rounded p-3 mt-3">
                <p className="text-xs text-green-900 font-medium">Esempio pratico:</p>
                <p className="text-xs text-green-800 mt-1">
                  Produzione 300.000 kWh × €0,10 = €30.000<br/>
                  • Primi 260.000 kWh (€26.000): <strong>0% tasse</strong><br/>
                  • Eccedenti 40.000 kWh (€4.000): 25% imponibile = €1.000 → IRPEF 35% = €350<br/>
                  • <strong>Tasse totali: €350 (1,2% sul ricavo totale)</strong>
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Impresa Agricola senza Agrivoltaico */}
      {inputData.taxationClientType === 'impresa_agricola' && !inputData.isAgrivoltaico && (
        <div className="bg-amber-50 border-l-4 border-amber-400 p-4 rounded">
          <div className="flex items-start gap-3">
            <div className="flex-shrink-0">
              <span className="text-2xl">🚜</span>
            </div>
            <div>
              <h4 className="text-sm font-bold text-amber-900">Impresa Agricola (senza Agrivoltaico)</h4>
              <p className="text-sm text-amber-800 mt-2">
                Il 25% del ricavo diventa imponibile e viene tassato con IRPEF
              </p>
              <p className="text-sm text-amber-800 mt-2 font-medium">
                💡 Tassazione effettiva: <strong>6-10% sul ricavo totale</strong>
              </p>
            </div>
          </div>
        </div>
      )}

      {warnings.length > 0 && (
        <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 rounded space-y-2">
          {warnings.map((warning, index) => (
            <p key={index} className="text-sm text-yellow-800">
              {warning}
            </p>
          ))}
        </div>
      )}

      {inputData.projectType === 'cessione' && (
        <div className="bg-gray-50 border border-gray-300 rounded-lg p-4">
          <h4 className="text-sm font-bold text-gray-900 mb-3">📋 Riepilogo Tassazione Cessione Diretta</h4>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-gray-300">
                  <th className="text-left py-2 px-2 font-semibold text-gray-700">Tipo Soggetto</th>
                  <th className="text-left py-2 px-2 font-semibold text-gray-700">Regime Fiscale</th>
                  <th className="text-left py-2 px-2 font-semibold text-gray-700">Tassazione Effettiva</th>
                </tr>
              </thead>
              <tbody className="text-gray-700">
                <tr className="border-b border-gray-200">
                  <td className="py-2 px-2">Persona Giuridica</td>
                  <td className="py-2 px-2">IRES 24% + IRAP 3,9%</td>
                  <td className="py-2 px-2 font-medium">~28% utile netto</td>
                </tr>
                <tr className="border-b border-gray-200">
                  <td className="py-2 px-2">Impresa Agricola</td>
                  <td className="py-2 px-2">Forfettario 25% → IRPEF</td>
                  <td className="py-2 px-2 font-medium">6-10% ricavo</td>
                </tr>
                <tr className="border-b border-gray-200">
                  <td className="py-2 px-2">Agrivoltaico ≤260k kWh</td>
                  <td className="py-2 px-2">Reddito agrario</td>
                  <td className="py-2 px-2 font-medium text-green-600">0% ✅</td>
                </tr>
                <tr>
                  <td className="py-2 px-2">Agrivoltaico &gt;260k kWh</td>
                  <td className="py-2 px-2">Forfettario su eccedente</td>
                  <td className="py-2 px-2 font-medium">6-10% eccedente</td>
                </tr>
              </tbody>
            </table>
          </div>
          <div className="mt-3 pt-3 border-t border-gray-300">
            <p className="text-xs text-gray-600">
              ℹ️ <strong>Note:</strong> IVA (10-22%) è partita di giro, non incide sul reddito.
              Ritenuta d'acconto 4% applicata dal GSE.
              Impianti a terra post-2026: sempre tassazione ordinaria.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default TaxationSection;
