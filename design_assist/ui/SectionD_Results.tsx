import React from 'react';
import type { SectionDResults, SectionAData } from '../types';
import { generateDiagramFromSections } from '../services/diagramService';
import { DiagramRenderer } from './DiagramRenderer';

interface Props {
  results: SectionDResults | null;
  sectionA?: SectionAData;
  onGenerateSchema?: () => void;
}

export function SectionD_Results({ results, sectionA, onGenerateSchema }: Props) {
  if (!results) {
    return (
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-12 text-center">
        <svg
          className="w-16 h-16 text-gray-400 mx-auto mb-4"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
          />
        </svg>
        <h3 className="text-lg font-medium text-gray-900 mb-2">Nessun Risultato Disponibile</h3>
        <p className="text-gray-600 mb-6">
          Compila le sezioni A, B e C, poi clicca "Genera Verifiche" per visualizzare i risultati.
        </p>
      </div>
    );
  }

  const { panel_inverter_verifications, inverter_battery_verifications, cable_verifications, global_summary } = results;

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-6">D – Risultati e Verifiche</h2>

        {/* Summary Generale */}
        <div className={`p-4 rounded-lg mb-6 ${global_summary.all_verifications_passed ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'}`}>
          <div className="flex items-center mb-3">
            {global_summary.all_verifications_passed ? (
              <svg className="w-6 h-6 text-green-600 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            ) : (
              <svg className="w-6 h-6 text-red-600 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            )}
            <h3 className={`font-semibold ${global_summary.all_verifications_passed ? 'text-green-900' : 'text-red-900'}`}>
              {global_summary.all_verifications_passed ? 'Tutte le Verifiche Superate ✓' : 'Verifiche con Problemi ✗'}
            </h3>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
            <div>
              <span className="text-gray-600">Pannelli:</span>
              <span className="ml-2 font-semibold">{global_summary.total_panels}</span>
              <span className="ml-1 text-gray-500">({(global_summary.total_power_modules_W / 1000).toFixed(1)} kWp)</span>
            </div>
            <div>
              <span className="text-gray-600">Inverter:</span>
              <span className="ml-2 font-semibold">{global_summary.total_inverters}</span>
              <span className="ml-1 text-gray-500">({(global_summary.total_power_inverters_W / 1000).toFixed(1)} kW)</span>
            </div>
            <div>
              <span className="text-gray-600">Batterie:</span>
              <span className="ml-2 font-semibold">{global_summary.total_batteries}</span>
              <span className="ml-1 text-gray-500">({global_summary.total_capacity_batteries_kWh.toFixed(1)} kWh)</span>
            </div>
          </div>
        </div>

        {/* Verifiche Pannelli-Inverter */}
        <div className="mb-6">
          <h3 className="font-semibold text-gray-900 mb-3">Verifica Pannelli - Inverter</h3>
          <div className="space-y-3">
            {panel_inverter_verifications.map((verification, idx) => (
              <div key={idx} className={`border rounded-lg p-4 ${verification.compatible ? 'border-green-300 bg-green-50' : 'border-red-300 bg-red-50'}`}>
                <div className="flex items-start justify-between mb-2">
                  <h4 className="font-medium text-gray-900">{verification.inverter_name}</h4>
                  <span className={`px-2 py-1 rounded text-xs font-medium ${verification.compatible ? 'bg-green-200 text-green-800' : 'bg-red-200 text-red-800'}`}>
                    {verification.compatible ? 'OK' : 'ERRORE'}
                  </span>
                </div>

                {verification.issues.length > 0 && (
                  <div className="mb-3">
                    <p className="text-sm font-medium text-red-800 mb-1">Problemi:</p>
                    <ul className="text-sm text-red-700 space-y-1">
                      {verification.issues.map((issue, i) => (
                        <li key={i}>• {issue}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                  <div>
                    <span className="text-gray-600">Moduli:</span>
                    <span className="ml-1 font-semibold">{verification.details.total_modules}</span>
                  </div>
                  <div>
                    <span className="text-gray-600">Pdc:</span>
                    <span className="ml-1 font-semibold">{(verification.details.total_power_dc_W / 1000).toFixed(1)} kW</span>
                  </div>
                  <div>
                    <span className="text-gray-600">Pac:</span>
                    <span className="ml-1 font-semibold">{(verification.details.total_power_ac_W / 1000).toFixed(1)} kW</span>
                  </div>
                  <div>
                    <span className="text-gray-600">DC/AC:</span>
                    <span className="ml-1 font-semibold">{verification.details.dc_ac_ratio.toFixed(2)}</span>
                  </div>
                </div>

                {verification.details.strings_per_mppt.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-gray-300">
                    <p className="text-xs font-medium text-gray-700 mb-2">Configurazione Stringhe:</p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      {verification.details.strings_per_mppt.map((mppt, i) => (
                        <div key={i} className="text-xs bg-white rounded p-2 border border-gray-200">
                          <strong>MPPT{mppt.mppt_id}:</strong> {mppt.Ns}s × {mppt.Np}p
                          <span className="ml-2 text-gray-600">
                            (Vmp: {mppt.Vmp_string_V.toFixed(0)}V, Voc: {mppt.Voc_string_V.toFixed(0)}V)
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Verifiche Inverter-Batteria */}
        {inverter_battery_verifications.length > 0 && (
          <div className="mb-6">
            <h3 className="font-semibold text-gray-900 mb-3">Verifica Inverter - Batteria</h3>
            <div className="space-y-3">
              {inverter_battery_verifications.map((verification, idx) => (
                <div key={idx} className={`border rounded-lg p-4 ${verification.compatible ? 'border-green-300 bg-green-50' : 'border-red-300 bg-red-50'}`}>
                  <div className="flex items-start justify-between mb-2">
                    <h4 className="font-medium text-gray-900">
                      Inverter {verification.inverter_id} - Batteria #{verification.battery_index + 1}
                    </h4>
                    <span className={`px-2 py-1 rounded text-xs font-medium ${verification.compatible ? 'bg-green-200 text-green-800' : 'bg-red-200 text-red-800'}`}>
                      {verification.compatible ? 'OK' : 'ERRORE'}
                    </span>
                  </div>

                  {verification.issues.length > 0 && (
                    <div className="mb-3">
                      <p className="text-sm font-medium text-red-800 mb-1">Problemi:</p>
                      <ul className="text-sm text-red-700 space-y-1">
                        {verification.issues.map((issue, i) => (
                          <li key={i}>• {issue}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="grid grid-cols-3 gap-3 text-sm">
                    <div>
                      <span className="text-gray-600">Tensione:</span>
                      <span className="ml-1 font-semibold">{verification.details.battery_voltage_V}V</span>
                      <span className={`ml-1 ${verification.details.within_voltage_range ? 'text-green-600' : 'text-red-600'}`}>
                        {verification.details.within_voltage_range ? '✓' : '✗'}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-600">Corrente:</span>
                      <span className="ml-1 font-semibold">{verification.details.battery_current_A.toFixed(1)}A</span>
                      <span className={`ml-1 ${verification.details.within_current_limit ? 'text-green-600' : 'text-red-600'}`}>
                        {verification.details.within_current_limit ? '✓' : '✗'}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-600">Potenza:</span>
                      <span className="ml-1 font-semibold">{(verification.details.battery_power_W / 1000).toFixed(1)}kW</span>
                      <span className={`ml-1 ${verification.details.within_power_limit ? 'text-green-600' : 'text-red-600'}`}>
                        {verification.details.within_power_limit ? '✓' : '✗'}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Verifiche Cavi */}
        {cable_verifications.length > 0 && (
          <div className="mb-6">
            <h3 className="font-semibold text-gray-900 mb-3">Verifica Cavi e Cadute di Tensione</h3>
            <div className="space-y-3">
              {cable_verifications.map((verification, idx) => (
                <div key={idx} className={`border rounded-lg p-4 ${verification.valid ? 'border-green-300 bg-green-50' : 'border-red-300 bg-red-50'}`}>
                  <div className="flex items-start justify-between mb-2">
                    <h4 className="font-medium text-gray-900">{verification.segment_name}</h4>
                    <span className={`px-2 py-1 rounded text-xs font-medium ${verification.valid ? 'bg-green-200 text-green-800' : 'bg-red-200 text-red-800'}`}>
                      {verification.valid ? 'OK' : 'ERRORE'}
                    </span>
                  </div>

                  {verification.issues.length > 0 && (
                    <div className="mb-3">
                      <p className="text-sm font-medium text-red-800 mb-1">Problemi:</p>
                      <ul className="text-sm text-red-700 space-y-1">
                        {verification.issues.map((issue, i) => (
                          <li key={i}>• {issue}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {verification.warnings.length > 0 && (
                    <div className="mb-3">
                      <p className="text-sm font-medium text-yellow-800 mb-1">Avvisi:</p>
                      <ul className="text-sm text-yellow-700 space-y-1">
                        {verification.warnings.map((warning, i) => (
                          <li key={i}>• {warning}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                    <div>
                      <span className="text-gray-600">Lunghezza:</span>
                      <span className="ml-1 font-semibold">{verification.details.length_m}m</span>
                    </div>
                    <div>
                      <span className="text-gray-600">Sezione:</span>
                      <span className="ml-1 font-semibold">{verification.details.section_mm2}mm²</span>
                    </div>
                    <div>
                      <span className="text-gray-600">ΔV:</span>
                      <span className={`ml-1 font-semibold ${verification.details.voltage_drop_ok ? 'text-green-700' : 'text-red-700'}`}>
                        {verification.details.deltaV_percent.toFixed(2)}%
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-600">Iz:</span>
                      <span className={`ml-1 font-semibold ${verification.details.current_ok ? 'text-green-700' : 'text-red-700'}`}>
                        {verification.details.Iz_corrected_A.toFixed(1)}A
                      </span>
                    </div>
                  </div>

                  <div className="mt-2 text-xs text-gray-600">
                    {verification.details.cable_type} • Posa: {verification.details.posing} • I<sub>design</sub>: {verification.details.I_design_A.toFixed(1)}A
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Schema Unifilare */}
        {sectionA && global_summary.all_verifications_passed && (
          <div className="mt-8 pt-6 border-t border-gray-200">
            <h3 className="font-semibold text-gray-900 mb-4">Schema Unifilare Impianto</h3>
            <DiagramRenderer
              diagram={generateDiagramFromSections(sectionA, results)}
            />
          </div>
        )}
      </div>
    </div>
  );
}
