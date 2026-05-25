import React, { useMemo, useEffect, useState } from 'react';
import type { ScenarioInput } from '../types';
import { getTemperatureForCoordinates } from '../services/temperatureData';
import MapShadingEditor from './MapShadingEditor';
import { calculateDetailedShading } from '../services/shadingService';
import { calculateHourlyProductionWithClipping } from '../services/pvProductionService';

interface SystemLossesSectionProps {
  inputData: ScenarioInput;
  onChange: (updates: Partial<ScenarioInput>) => void;
}

export default function SystemLossesSection({ inputData, onChange }: SystemLossesSectionProps) {
  const [showShadingModal, setShowShadingModal] = useState(false);
  const [accurateProduction, setAccurateProduction] = useState<number | null>(null);
  const [isCalculating, setIsCalculating] = useState(false);

  const handleCalculateAccurateProduction = () => {
    if (!calculatedProduction) return;

    setIsCalculating(true);

    // Simula un breve delay per mostrare che sta calcolando
    setTimeout(() => {
      const totalPower = inputData.pvArrays.reduce((sum, arr) => sum + arr.pvSize, 0);
      const weightedProduction = inputData.pvArrays.reduce((sum, arr) =>
        sum + (arr.pvProduction * arr.pvSize), 0) / totalPower;

      // Usa la prima falda per la location (assumendo stesso location per tutte)
      const location = inputData.location || 'RM';

      const result = calculateHourlyProductionWithClipping({
        pvSize: totalPower,
        pvProduction: weightedProduction,
        inverterSize: inputData.inverterSize,
        location: location
      });

      // Applica le perdite di sistema e ombreggiamento
      const systemLossFactor = 1 - (calculatedProduction.systemLosses / 100);
      const shadingLossFactor = 1 - (calculatedProduction.shadingLosses / 100);
      const finalProduction = result.totalProduction * systemLossFactor * shadingLossFactor;

      setAccurateProduction(finalProduction);
      setIsCalculating(false);
    }, 300);
  };

  // Reset accurate production when relevant parameters change
  useEffect(() => {
    setAccurateProduction(null);
  }, [inputData.inverterSize, inputData.pvArrays, inputData.systemLosses, inputData.shadingLosses]);

  // Auto-update shading losses when using advanced shading
  useEffect(() => {
    if (inputData.useAdvancedShading && inputData.shadingObstacles.length > 0) {
      const latitude = inputData.pvArrays.length > 0 && inputData.pvArrays[0].latitude
        ? inputData.pvArrays[0].latitude
        : (inputData.latitude || 45);

      // Prepara azimuth e potenze per multi-array
      const arrayAzimuths = inputData.pvArrays.length > 0
        ? new Map(inputData.pvArrays.map(arr => [arr.id, arr.azimuth]))
        : undefined;

      const arrayPowers = inputData.pvArrays.length > 0
        ? new Map(inputData.pvArrays.map(arr => [arr.id, arr.pvSize]))
        : undefined;

      // Prepara le posizioni delle falde e i dati raw degli ostacoli se disponibili
      const arrayPositions = inputData.shadingMapData?.pvSystems
        ? new Map(inputData.shadingMapData.pvSystems.map(sys => [
            sys.id,
            { lat: sys.center[0], lng: sys.center[1] }
          ]))
        : undefined;

      const obstacleRawData = inputData.shadingMapData?.drawnObstacles?.map(obs => ({
        latlngs: obs.latlngs,
        height: obs.obstacleHeight
      }));

      const analysis = calculateDetailedShading(
        inputData.shadingObstacles,
        latitude,
        undefined,
        inputData.hasOptimizers,
        arrayAzimuths,
        arrayPowers,
        arrayPositions,
        obstacleRawData
      );

      const newShadingLoss = inputData.hasOptimizers
        ? analysis.effectiveWithOptimizers
        : analysis.totalShadingLoss;

      // Only update if the value has changed to avoid infinite loops
      if (Math.abs(newShadingLoss - inputData.shadingLosses) > 0.01) {
        onChange({ shadingLosses: newShadingLoss });
      }
    }
  }, [inputData.useAdvancedShading, inputData.shadingObstacles, inputData.hasOptimizers, inputData.pvArrays, inputData.latitude, inputData.azimuth, inputData.shadingMapData]);

  const calculatedTemperatureLosses = useMemo(() => {
    if (!inputData.useDetailedLosses) return 0;

    if (inputData.detailedLosses.useNOCT) {
      const avgAmbientTemp = inputData.pvArrays.length > 0 && inputData.pvArrays[0].latitude
        ? getTemperatureForCoordinates(inputData.pvArrays[0].latitude, inputData.pvArrays[0].longitude)
        : 15;

      const avgIrradiance = 800;
      const cellTemp = avgAmbientTemp + ((inputData.detailedLosses.noct - 20) * (avgIrradiance / 800));
      const tempDiff = cellTemp - 25;
      const powerLoss = Math.abs(tempDiff * inputData.detailedLosses.thermalCoefficient);

      return powerLoss;
    } else {
      return inputData.detailedLosses.temperatureLosses || 0;
    }
  }, [inputData.useDetailedLosses, inputData.detailedLosses, inputData.pvArrays]);

  const calculatedProduction = useMemo(() => {
    if (inputData.pvArrays.length === 0) {
      return null;
    }

    if (inputData.pvArrays.some(arr => arr.pvProduction === 0)) {
      return null;
    }

    const totalPower = inputData.pvArrays.reduce((sum, arr) => sum + arr.pvSize, 0);
    const weightedProduction = inputData.pvArrays.reduce((sum, arr) =>
      sum + (arr.pvProduction * arr.pvSize), 0) / totalPower;

    const temperatureLosses = calculatedTemperatureLosses;

    const effectiveSystemLosses = inputData.useDetailedLosses
      ? Object.entries(inputData.detailedLosses)
          .filter(([key]) => key !== 'useNOCT' && key !== 'noct' && key !== 'thermalCoefficient' && key !== 'averageAmbientTemp' && key !== 'temperatureLosses')
          .reduce((sum, [, val]) => sum + (typeof val === 'number' ? val : 0), 0) + temperatureLosses
      : inputData.systemLosses;

    // Gestione perdite ombreggiamento
    let effectiveShadingLosses = inputData.shadingLosses;

    // Se usi l'ombreggiamento avanzato, ricalcola le perdite in tempo reale
    if (inputData.useAdvancedShading && inputData.shadingObstacles.length > 0) {
      const latitude = inputData.pvArrays.length > 0 && inputData.pvArrays[0].latitude
        ? inputData.pvArrays[0].latitude
        : (inputData.latitude || 45);

      const arrayAzimuths = inputData.pvArrays.length > 0
        ? new Map(inputData.pvArrays.map(arr => [arr.id, arr.azimuth]))
        : undefined;

      const arrayPowers = inputData.pvArrays.length > 0
        ? new Map(inputData.pvArrays.map(arr => [arr.id, arr.pvSize]))
        : undefined;

      // Prepara le posizioni delle falde e i dati raw degli ostacoli se disponibili
      const arrayPositions = inputData.shadingMapData?.pvSystems
        ? new Map(inputData.shadingMapData.pvSystems.map(sys => [
            sys.id,
            { lat: sys.center[0], lng: sys.center[1] }
          ]))
        : undefined;

      const obstacleRawData = inputData.shadingMapData?.drawnObstacles?.map(obs => ({
        latlngs: obs.latlngs,
        height: obs.obstacleHeight
      }));

      const analysis = calculateDetailedShading(
        inputData.shadingObstacles,
        latitude,
        undefined,
        inputData.hasOptimizers,
        arrayAzimuths,
        arrayPowers,
        arrayPositions,
        obstacleRawData
      );

      effectiveShadingLosses = inputData.hasOptimizers
        ? analysis.effectiveWithOptimizers
        : analysis.totalShadingLoss;
    } else if (!inputData.useAdvancedShading && inputData.hasOptimizers) {
      // Se NON usi l'ombreggiamento avanzato e hai ottimizzatori, riduci del 50%
      effectiveShadingLosses = inputData.shadingLosses * 0.5;
    }

    const finalProduction = weightedProduction * (1 - (effectiveSystemLosses / 100)) * (1 - (effectiveShadingLosses / 100));

    // Total annual without clipping (will be calculated accurately on button click)
    const totalAnnual = finalProduction * totalPower;

    return {
      ideal: weightedProduction,
      systemLosses: effectiveSystemLosses,
      shadingLosses: effectiveShadingLosses,
      temperatureLosses: inputData.useDetailedLosses && inputData.detailedLosses.useNOCT ? temperatureLosses : null,
      final: finalProduction,
      totalAnnual: totalAnnual,
      totalPower: totalPower
    };
  }, [inputData.pvArrays, inputData.useDetailedLosses, inputData.detailedLosses, inputData.systemLosses, inputData.shadingLosses, inputData.hasOptimizers, inputData.useAdvancedShading, inputData.shadingObstacles, inputData.latitude, inputData.inverterSize, calculatedTemperatureLosses]);

  return (
    <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
      <h3 className="text-lg font-semibold text-gray-800 mb-4">Configurazione Sistema e Perdite</h3>

      {/* Inverter - Full Width */}
      <div className="border-b border-gray-200 pb-4 mb-6">
        <h4 className="text-md font-semibold text-gray-700 mb-3">Inverter</h4>
        <div className="max-w-md">
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Potenza Inverter (kW)
          </label>
          <input
            type="number"
            value={inputData.inverterSize}
            onChange={(e) => onChange({ inverterSize: parseFloat(e.target.value) || 0 })}
            step="0.1"
            min="0.1"
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-brand-blue focus:border-transparent"
          />
          <p className="text-xs text-gray-500 mt-1">
            Potenza nominale AC dell'inverter
          </p>
        </div>
      </div>

      {/* Degrado - Full Width */}
      <div className="border-b border-gray-200 pb-4 mb-6">
        <h4 className="text-md font-semibold text-gray-700 mb-3">Degrado Moduli</h4>
        <div className="max-w-md">
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Degrado Annuo Moduli (%)
          </label>
          <input
            type="number"
            value={inputData.pvDegradation}
            onChange={(e) => onChange({ pvDegradation: parseFloat(e.target.value) || 0 })}
            step="0.1"
            min="0"
            max="5"
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-brand-blue focus:border-transparent"
          />
          <p className="text-xs text-gray-500 mt-1">
            Tipicamente 0.4-0.7% annuo
          </p>
        </div>
      </div>

      {/* Two Column Layout: System Losses + Shading Losses */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">

        {/* LEFT COLUMN: System Losses + Detailed Losses */}
        <div className="space-y-4">
          {/* System Losses Simple */}
          <div className="border border-gray-300 rounded-lg p-4">
            <h4 className="text-md font-semibold text-gray-700 mb-3">Perdite di Sistema</h4>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Perdite di Sistema (%)
              </label>
              <input
                type="number"
                value={inputData.systemLosses}
                onChange={(e) => onChange({ systemLosses: parseFloat(e.target.value) || 0 })}
                step="0.5"
                min="0"
                max="50"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-brand-blue focus:border-transparent"
              />
              <p className="text-xs text-gray-500 mt-1">
                Include perdite cavi, inverter, ecc. (tipico 10-14%)
              </p>
            </div>
          </div>

          {/* Detailed Losses */}
          <div className="border border-gray-300 rounded-lg p-4">
            <label className="flex items-center space-x-2 mb-4">
              <input
                type="checkbox"
                checked={inputData.useDetailedLosses}
                onChange={(e) => onChange({ useDetailedLosses: e.target.checked })}
                className="w-4 h-4 text-brand-blue border-gray-300 rounded focus:ring-brand-blue"
              />
              <span className="text-sm font-semibold text-gray-700">
                Usa Calcolo Perdite Dettagliato
              </span>
            </label>

            {inputData.useDetailedLosses && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Perdite Inverter (%)
                    </label>
                    <input
                      type="number"
                      value={inputData.detailedLosses.inverterEfficiency}
                      onChange={(e) => onChange({
                        detailedLosses: { ...inputData.detailedLosses, inverterEfficiency: parseFloat(e.target.value) || 0 }
                      })}
                      step="0.1"
                      min="0"
                      max="10"
                      className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-brand-blue focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Resistenza Cavi (%)
                    </label>
                    <input
                      type="number"
                      value={inputData.detailedLosses.cableResistance}
                      onChange={(e) => onChange({
                        detailedLosses: { ...inputData.detailedLosses, cableResistance: parseFloat(e.target.value) || 0 }
                      })}
                      step="0.1"
                      min="0"
                      max="10"
                      className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-brand-blue focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Mismatch Moduli (%)
                    </label>
                    <input
                      type="number"
                      value={inputData.detailedLosses.moduleMismatch}
                      onChange={(e) => onChange({
                        detailedLosses: { ...inputData.detailedLosses, moduleMismatch: parseFloat(e.target.value) || 0 }
                      })}
                      step="0.1"
                      min="0"
                      max="10"
                      className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-brand-blue focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Sporcizia/Soiling (%)
                    </label>
                    <input
                      type="number"
                      value={inputData.detailedLosses.soiling}
                      onChange={(e) => onChange({
                        detailedLosses: { ...inputData.detailedLosses, soiling: parseFloat(e.target.value) || 0 }
                      })}
                      step="0.1"
                      min="0"
                      max="20"
                      className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-brand-blue focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Perdite da Temperatura (%)
                    </label>
                    <input
                      type="number"
                      value={inputData.detailedLosses.useNOCT ? calculatedTemperatureLosses.toFixed(1) : inputData.detailedLosses.temperatureLosses}
                      onChange={(e) => onChange({
                        detailedLosses: { ...inputData.detailedLosses, temperatureLosses: parseFloat(e.target.value) || 0, useNOCT: false }
                      })}
                      step="0.1"
                      min="0"
                      max="20"
                      disabled={inputData.detailedLosses.useNOCT}
                      className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-brand-blue focus:border-transparent disabled:bg-gray-100"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Altre Perdite (%)
                    </label>
                    <input
                      type="number"
                      value={inputData.detailedLosses.otherLosses}
                      onChange={(e) => onChange({
                        detailedLosses: { ...inputData.detailedLosses, otherLosses: parseFloat(e.target.value) || 0 }
                      })}
                      step="0.1"
                      min="0"
                      max="10"
                      className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-brand-blue focus:border-transparent"
                    />
                  </div>
                </div>

                <div className="p-3 bg-blue-50 border border-blue-200 rounded-md">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-gray-700">Totale:</span>
                    <span className="text-lg font-bold text-brand-blue">
                      {(
                        inputData.detailedLosses.inverterEfficiency +
                        inputData.detailedLosses.cableResistance +
                        inputData.detailedLosses.moduleMismatch +
                        inputData.detailedLosses.soiling +
                        calculatedTemperatureLosses +
                        inputData.detailedLosses.otherLosses
                      ).toFixed(1)}%
                    </span>
                  </div>
                </div>

                <div className="pt-3 border-t border-gray-300">
                  <label className="flex items-center space-x-2 mb-3">
                    <input
                      type="checkbox"
                      checked={inputData.detailedLosses.useNOCT}
                      onChange={(e) => onChange({
                        detailedLosses: { ...inputData.detailedLosses, useNOCT: e.target.checked }
                      })}
                      className="w-4 h-4 text-brand-blue border-gray-300 rounded focus:ring-brand-blue"
                    />
                    <span className="text-xs font-medium text-gray-700">
                      Calcola Perdite Temperatura (NOCT)
                    </span>
                  </label>

                  {inputData.detailedLosses.useNOCT && (
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-gray-700 mb-1">
                          NOCT (°C)
                        </label>
                        <input
                          type="number"
                          value={inputData.detailedLosses.noct}
                          onChange={(e) => onChange({
                            detailedLosses: { ...inputData.detailedLosses, noct: parseFloat(e.target.value) || 0 }
                          })}
                          step="1"
                          min="0"
                          max="55"
                          className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-brand-blue focus:border-transparent"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-gray-700 mb-1">
                          Coeff. Termico (%/°C)
                        </label>
                        <input
                          type="number"
                          value={inputData.detailedLosses.thermalCoefficient}
                          onChange={(e) => onChange({
                            detailedLosses: { ...inputData.detailedLosses, thermalCoefficient: parseFloat(e.target.value) || -0.4 }
                          })}
                          step="0.01"
                          min="-1"
                          max="0"
                          className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-brand-blue focus:border-transparent"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Shading Losses */}
        <div className="space-y-4">
          <div className="border border-gray-300 rounded-lg p-4">
            <h4 className="text-md font-semibold text-gray-700 mb-4">Perdite Ombreggiamento</h4>

            <div className="space-y-4">
              <label className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  checked={inputData.useAdvancedShading}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    onChange({ useAdvancedShading: checked });
                    if (checked) {
                      setShowShadingModal(true);
                    }
                  }}
                  className="w-4 h-4 text-brand-blue border-gray-300 rounded focus:ring-brand-blue"
                />
                <span className="text-sm font-semibold text-gray-700">
                  Usa Calcolo Ombreggiamento Avanzato
                </span>
              </label>

              {!inputData.useAdvancedShading ? (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Perdite Ombreggiamento (%)
                  </label>
                  <input
                    type="number"
                    value={inputData.shadingLosses}
                    onChange={(e) => onChange({ shadingLosses: parseFloat(e.target.value) || 0 })}
                    step="0.5"
                    min="0"
                    max="100"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-brand-blue focus:border-transparent"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Perdite dovute a ombre su pannelli
                  </p>
                </div>
              ) : (
                <div className="mt-3">
                  <button
                    onClick={() => setShowShadingModal(true)}
                    className="w-full px-4 py-3 bg-gradient-to-r from-orange-500 to-orange-600 text-white rounded-md hover:from-orange-600 hover:to-orange-700 transition-all font-medium shadow-md"
                  >
                    Modifica Editor Ombreggiamento Avanzato
                  </button>
                  {inputData.shadingObstacles.length > 0 && (
                    <p className="text-sm text-green-600 mt-2 text-center font-medium">
                      ✓ {inputData.shadingObstacles.length} ostacol{inputData.shadingObstacles.length === 1 ? 'o' : 'i'} configurati
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Ottimizzatori - Full Width */}
      <div className="border-t border-gray-200 pt-6 mb-6">
        <h4 className="text-md font-semibold text-gray-700 mb-3">Ottimizzatori di Potenza</h4>
        <label className="flex items-center space-x-2 mb-2">
          <input
            type="checkbox"
            checked={inputData.hasOptimizers}
            onChange={(e) => onChange({ hasOptimizers: e.target.checked })}
            className="w-4 h-4 text-brand-blue border-gray-300 rounded focus:ring-brand-blue"
          />
          <span className="text-sm font-medium text-gray-700">
            Include Ottimizzatori di Potenza
          </span>
        </label>
        <p className="text-xs text-gray-500 mt-1 ml-6">
          Con ombreggiamento semplice: riduzione fissa del 50% delle perdite. Con ombreggiamento avanzato su mappa: riduzione del 40-60% calcolata in base alla distribuzione degli ostacoli. I costi vengono configurati nella sezione Parametri Economici.
        </p>
      </div>

      {/* Production Summary */}
      {calculatedProduction && (
        <div className="mt-6 p-4 bg-gradient-to-r from-blue-50 to-green-50 border-2 border-blue-200 rounded-lg">
          <h4 className="text-md font-semibold text-gray-800 mb-3">Produzione Finale con Perdite</h4>

          <div className="p-3 bg-white rounded-md shadow-sm">
            <div className="flex items-center justify-between text-sm mb-2">
              <span className="text-gray-600">Perdite di Sistema:</span>
              <span className="font-semibold text-red-600">{calculatedProduction.systemLosses.toFixed(1)}%</span>
            </div>
            {calculatedProduction.temperatureLosses !== null && (
              <div className="flex items-center justify-between text-sm mb-2 ml-4">
                <span className="text-gray-500 text-xs">↳ di cui Perdite Termiche (NOCT):</span>
                <span className="font-medium text-orange-600 text-xs">{calculatedProduction.temperatureLosses.toFixed(1)}%</span>
              </div>
            )}
            <div className="flex items-center justify-between text-sm mb-2">
              <span className="text-gray-600">Perdite Ombreggiamento{inputData.hasOptimizers ? ' (con ottimizzatori)' : ''}:</span>
              <span className="font-semibold text-red-600">{calculatedProduction.shadingLosses.toFixed(1)}%</span>
            </div>

            {inputData.useAdvancedShading && inputData.useMultipleArrays && inputData.pvArrays.length > 1 && (
              <div className="ml-4 mb-2 space-y-1">
                {inputData.pvArrays.map((array) => {
                  // Trova le perdite per questa falda negli ostacoli
                  const arrayObstacles = inputData.shadingObstacles.filter(obs => obs.arrayId === array.id);
                  if (arrayObstacles.length === 0) return null;

                  // Calcola una stima delle perdite per questa falda (placeholder, verrà calcolato correttamente dal sistema)
                  return (
                    <div key={array.id} className="flex items-center justify-between text-xs text-gray-500">
                      <span className="text-gray-500">↳ {array.name}:</span>
                      <span className="text-gray-600">{arrayObstacles.length} ostacoli</span>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="flex items-center justify-between text-sm pt-2 border-t border-gray-200">
              <span className="text-gray-700 font-medium flex items-center">
                Perdite Totali:
                <span
                  className="ml-1 text-gray-400 cursor-help"
                  title="Le perdite si applicano in modo composto, non additivo. Formula: 1 - (1 - perdite_sistema) × (1 - perdite_ombreggiamento)"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </span>
              </span>
              <span className="font-bold text-red-600">
                {(100 - (calculatedProduction.final / calculatedProduction.ideal * 100)).toFixed(1)}%
              </span>
            </div>
            <p className="text-xs text-gray-500 mt-2 italic">
              Nota: Le perdite non si sommano linearmente ma si applicano in sequenza
            </p>
          </div>

          <div className="mt-3 space-y-3">
            {accurateProduction === null ? (
              <div className="flex items-center gap-2">
                <button
                  onClick={handleCalculateAccurateProduction}
                  disabled={isCalculating}
                  className="flex-1 px-4 py-3 bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white rounded-md font-medium transition-colors text-lg"
                >
                  {isCalculating ? 'Calcolo in corso...' : 'Calcola Produzione Netta'}
                </button>
              </div>
            ) : (
              <div className="p-3 bg-green-600 text-white rounded-md shadow-sm">
                <p className="text-sm font-medium mb-1">Produzione Annua Netta Impianto</p>
                <p className="text-3xl font-bold">
                  {accurateProduction.toFixed(0)} <span className="text-lg font-normal">kWh/anno</span>
                </p>
                {inputData.inverterSize < calculatedProduction.totalPower && (
                  <p className="text-xs mt-2 opacity-90">
                    Perdita da clipping inverter: {((calculatedProduction.totalAnnual - accurateProduction) / calculatedProduction.totalAnnual * 100).toFixed(1)}%
                    ({(calculatedProduction.totalAnnual - accurateProduction).toFixed(0)} kWh/anno)
                  </p>
                )}
                {inputData.inverterSize >= calculatedProduction.totalPower && (
                  <p className="text-xs mt-2 opacity-90">
                    ✓ Nessun clipping (Inverter: {inputData.inverterSize.toFixed(1)} kW ≥ Pannelli: {calculatedProduction.totalPower.toFixed(1)} kW)
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {!calculatedProduction && inputData.pvArrays.length > 0 && (
        <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
          <p className="text-sm text-yellow-800">
            ⚠️ Calcola la produzione per tutte le falde nella sezione sopra per vedere il riepilogo con perdite
          </p>
        </div>
      )}

      {showShadingModal && (
        <>
          <div className="fixed inset-0 bg-white z-50 flex flex-col overflow-hidden">
            <div className="sticky top-0 bg-gradient-to-r from-orange-500 to-orange-600 text-white px-3 sm:px-6 py-3 sm:py-4 flex items-center justify-between z-20 shadow-md">
              <h2 className="text-lg sm:text-2xl font-bold pr-2">Editor Ombreggiamento Avanzato</h2>
              <button
                type="button"
                onClick={() => setShowShadingModal(false)}
                className="p-2 hover:bg-white hover:bg-opacity-20 rounded-full transition-colors flex-shrink-0"
                aria-label="Chiudi editor"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-6 py-6">
              <MapShadingEditor
                obstacles={inputData.shadingObstacles}
                onChange={(obstacles) => onChange({ shadingObstacles: obstacles })}
                latitude={inputData.pvArrays.length > 0 && inputData.pvArrays[0].latitude ? inputData.pvArrays[0].latitude : (inputData.latitude || 45)}
                longitude={inputData.pvArrays.length > 0 && inputData.pvArrays[0].longitude ? inputData.pvArrays[0].longitude : (inputData.longitude || 12)}
                panelAzimuth={inputData.pvArrays.length > 0 ? inputData.pvArrays[0].azimuth : inputData.azimuth}
                hasOptimizers={inputData.hasOptimizers}
                mapData={inputData.shadingMapData}
                onMapDataChange={(mapData) => onChange({ shadingMapData: mapData })}
                pvArrays={inputData.pvArrays.length > 0 ? inputData.pvArrays.map(arr => ({
                  id: arr.id,
                  name: arr.name,
                  azimuth: arr.azimuth,
                  power: arr.pvSize
                })) : undefined}
              />
            </div>
            <div className="sticky bottom-0 bg-gray-50 border-t border-gray-200 px-6 py-4 flex justify-end shadow-lg">
              <button
                onClick={() => setShowShadingModal(false)}
                className="px-8 py-3 bg-brand-blue text-white rounded-md hover:bg-opacity-90 transition-colors font-semibold text-lg"
              >
                Chiudi
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
