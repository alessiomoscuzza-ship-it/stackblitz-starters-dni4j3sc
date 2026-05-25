import React, { useState, useMemo } from 'react';
import { DesignAssist } from '../types';
import { calculateMPPTConfiguration } from '../engine/mpptCalculator';
import { generateUnifiedDiagram } from '../engine/diagramGenerator';
import { verifyBatteryCompatibility } from '../engine/batteryVerification';
import { calculateEnergyFlows } from '../engine/energyCalculator';
import { generateCEISchema } from '../engine/ceiSchemaGenerator';
import { DiagramRenderer } from './DiagramRenderer';
import { EnergyFlowAnalysis } from './EnergyFlowAnalysis';

interface ResultsAndDiagramProps {
  designAssist: DesignAssist;
  onUpdate: (updates: Partial<DesignAssist>) => void;
}

export const ResultsAndDiagram: React.FC<ResultsAndDiagramProps> = ({ designAssist, onUpdate }) => {
  const [calculating, setCalculating] = useState(false);

  const hasResults = designAssist.results && designAssist.results.mppts && designAssist.results.mppts.length > 0;

  const handleGenerate = () => {
    setCalculating(true);
    try {
      const results = calculateMPPTConfiguration(designAssist.inputs);
      const diagram = generateUnifiedDiagram(designAssist.inputs, results);

      onUpdate({
        results,
        diagram,
      });
    } catch (error) {
      console.error('Error generating configuration:', error);
      alert('Errore durante la generazione della configurazione');
    } finally {
      setCalculating(false);
    }
  };

  const handleAccept = () => {
    alert('Configurazione accettata! Procedere con il dimensionamento cavi nella sezione [D]');
  };

  if (!hasResults) {
    return (
      <div className="text-center py-12">
        <div className="text-6xl mb-4">⚡</div>
        <h3 className="text-lg font-medium text-gray-800 mb-2">Nessuna configurazione generata</h3>
        <p className="text-gray-600 mb-6">
          Genera la configurazione ottimale per gli MPPT con i dati inseriti
        </p>
        <button
          onClick={handleGenerate}
          disabled={calculating}
          className="px-6 py-3 bg-brand-blue text-white rounded-lg hover:bg-blue-700 transition-colors disabled:bg-gray-400"
        >
          {calculating ? 'Calcolo in corso...' : 'Genera Configurazione'}
        </button>
      </div>
    );
  }

  const { mppts, global_dc_ac_ratio, global_warnings } = designAssist.results;
  const inputs = designAssist.inputs;

  const Pfv_total_W = mppts.reduce((sum, m) => {
    const sel = m.proposals[m.selected_index];
    return sum + (sel ? sel.Pdc_W : 0);
  }, 0);

  const batteryVerification = verifyBatteryCompatibility(
    inputs.battery,
    inputs.inverter,
    Pfv_total_W
  );

  const annual_production_estimate_kWh = Pfv_total_W * 1200 / 1000;
  const annual_consumption_estimate_kWh = 5000;

  const energyFlow = calculateEnergyFlows(
    annual_production_estimate_kWh,
    annual_consumption_estimate_kWh,
    inputs.battery
  );

  const ceiSchema = useMemo(() => {
    if (!hasResults || !designAssist.results) return undefined;
    try {
      return generateCEISchema(inputs, designAssist.results);
    } catch (error) {
      console.error('Error generating CEI schema:', error);
      return undefined;
    }
  }, [inputs, designAssist.results, hasResults]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-800">Configurazione Generata</h3>
        <div className="flex gap-2">
          <button
            onClick={handleGenerate}
            disabled={calculating}
            className="px-4 py-2 border border-brand-blue text-brand-blue rounded hover:bg-brand-blue hover:text-white transition-colors disabled:bg-gray-400 disabled:border-gray-400 disabled:text-white"
          >
            {calculating ? 'Generazione...' : 'Rigenera'}
          </button>
          <button
            onClick={handleAccept}
            className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 transition-colors"
          >
            Accetta Configurazione
          </button>
        </div>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h4 className="font-semibold text-gray-800 mb-2">Riepilogo Globale</h4>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-sm">
          <div>
            <span className="text-gray-600">Pannelli installati:</span>{' '}
            <span className="font-medium">
              {mppts.reduce((sum, m) => {
                const sel = m.proposals[m.selected_index];
                return sum + (sel ? sel.Ns * sel.Np : 0);
              }, 0)} / {inputs.targets.total_panels}
            </span>
          </div>
          <div>
            <span className="text-gray-600">DC/AC ratio totale:</span>{' '}
            <span className="font-medium">{global_dc_ac_ratio.toFixed(2)}</span>
          </div>
          <div>
            <span className="text-gray-600">MPPT attivi:</span>{' '}
            <span className="font-medium">
              {mppts.filter(m => m.proposals.length > 0 && m.proposals[m.selected_index]).length}
            </span>
          </div>
        </div>
        {global_warnings.length > 0 && (
          <div className="mt-3 space-y-1">
            {global_warnings.map((warning, idx) => (
              <p key={idx} className="text-sm text-yellow-700">
                ⚠️ {warning}
              </p>
            ))}
          </div>
        )}
      </div>

      {inputs.battery.present && (
        <div className={`border rounded-lg p-4 ${
          batteryVerification.compatible
            ? 'bg-green-50 border-green-200'
            : 'bg-red-50 border-red-200'
        }`}>
          <div className="flex items-center justify-between mb-3">
            <h4 className="font-semibold text-gray-800">
              🔋 Verifica Batteria {inputs.battery.coupling}
            </h4>
            <span className={`px-3 py-1 rounded-full text-sm font-medium ${
              batteryVerification.compatible
                ? 'bg-green-100 text-green-800'
                : 'bg-red-100 text-red-800'
            }`}>
              {batteryVerification.compatible ? '✓ Compatibile' : '✗ Non Compatibile'}
            </span>
          </div>

          {inputs.battery.make && inputs.battery.model && (
            <p className="text-sm text-gray-700 mb-3">
              {inputs.battery.make} {inputs.battery.model} - {inputs.battery.capacity_kWh} kWh
            </p>
          )}

          <div className="space-y-3">
            <div className={`border-l-4 pl-3 ${
              batteryVerification.voltage_check.valid ? 'border-green-500' : 'border-red-500'
            }`}>
              <p className="text-sm font-medium text-gray-700">Check Tensione</p>
              <p className="text-sm text-gray-600">{batteryVerification.voltage_check.message}</p>
            </div>

            <div className={`border-l-4 pl-3 ${
              batteryVerification.current_check.valid ? 'border-green-500' : 'border-yellow-500'
            }`}>
              <p className="text-sm font-medium text-gray-700">Check Corrente</p>
              <p className="text-sm text-gray-600">{batteryVerification.current_check.message}</p>
            </div>

            <div className={`border-l-4 pl-3 ${
              batteryVerification.power_check.valid ? 'border-green-500' : 'border-yellow-500'
            }`}>
              <p className="text-sm font-medium text-gray-700">Check Potenza</p>
              <p className="text-sm text-gray-600">{batteryVerification.power_check.message}</p>
            </div>

            <div className="border-t pt-3 grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
              <div>
                <span className="text-gray-600">Capacità nominale:</span>
                <p className="font-medium">{batteryVerification.energy_metrics.E_nominal_kWh.toFixed(1)} kWh</p>
              </div>
              <div>
                <span className="text-gray-600">Energia utile:</span>
                <p className="font-medium">{batteryVerification.energy_metrics.E_usable_kWh.toFixed(1)} kWh</p>
              </div>
              <div>
                <span className="text-gray-600">Energia effettiva:</span>
                <p className="font-medium">{batteryVerification.energy_metrics.E_effective_kWh.toFixed(1)} kWh</p>
              </div>
              <div>
                <span className="text-gray-600">Rapporto FV/Batt:</span>
                <p className="font-medium">{batteryVerification.sizing_analysis.ratio_kWh_per_kW.toFixed(2)} kWh/kW</p>
              </div>
            </div>

            <div className={`border-l-4 pl-3 ${
              batteryVerification.sizing_analysis.category === 'balanced' ? 'border-green-500' : 'border-yellow-500'
            }`}>
              <p className="text-sm font-medium text-gray-700">Dimensionamento</p>
              <p className="text-sm text-gray-600">{batteryVerification.sizing_analysis.message}</p>
            </div>

            {batteryVerification.warnings.length > 0 && (
              <div className="bg-yellow-50 border border-yellow-200 rounded p-2 space-y-1">
                {batteryVerification.warnings.map((warning, idx) => (
                  <p key={idx} className="text-xs text-yellow-700">⚠️ {warning}</p>
                ))}
              </div>
            )}

            {batteryVerification.errors.length > 0 && (
              <div className="bg-red-50 border border-red-200 rounded p-2 space-y-1">
                {batteryVerification.errors.map((error, idx) => (
                  <p key={idx} className="text-xs text-red-700">❌ {error}</p>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <EnergyFlowAnalysis energyFlow={energyFlow} hasBattery={inputs.battery.present} />

      {mppts.map((mppt) => {
        const selected = mppt.proposals[mppt.selected_index];

        if (!selected) {
          return (
            <div key={mppt.mppt_id} className="bg-gray-50 border border-gray-300 rounded-lg p-4">
              <h4 className="font-semibold text-gray-600 mb-2">MPPT {mppt.mppt_id}</h4>
              <p className="text-sm text-gray-500">Nessuna configurazione disponibile</p>
            </div>
          );
        }

        return (
          <div key={mppt.mppt_id} className="bg-white border border-gray-200 rounded-lg p-4">
            <h4 className="font-semibold text-gray-800 mb-3">MPPT {mppt.mppt_id}</h4>

            <div className="mb-4">
              <p className="text-sm font-medium text-gray-700 mb-2">Configurazione Selezionata:</p>
              <div className="bg-green-50 border border-green-200 rounded p-3">
                <div className="space-y-3">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                    <div>
                      <span className="text-gray-600">Configurazione:</span>{' '}
                      <span className="font-medium">
                        {selected.Ns}×{selected.Np} ({selected.Ns * selected.Np} moduli)
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-600">Pdc MPPT:</span>{' '}
                      <span className="font-medium">{selected.Pdc_W.toFixed(0)} W</span>
                    </div>
                    <div>
                      <span className="text-gray-600">DC/AC ratio:</span>{' '}
                      <span className="font-medium">{selected.dc_ac_ratio.toFixed(2)}</span>
                      {selected.clipping_estimate_percent > 0 && (
                        <span className="text-xs text-orange-600 ml-1">
                          (clip ~{selected.clipping_estimate_percent.toFixed(1)}%)
                        </span>
                      )}
                    </div>
                    <div>
                      <span className="text-gray-600">Score:</span>{' '}
                      <span className="font-medium">{selected.score.toFixed(1)}/100</span>
                    </div>
                  </div>

                  <div className="border-t pt-2 space-y-2">
                    <div className="text-sm">
                      <span className="text-gray-600 font-medium">Check Voc@Tmin:</span>{' '}
                      <span className="font-mono">{selected.Voc_string_Tmin_V.toFixed(1)} V</span>
                      {' < '}
                      <span className="font-mono">{(inputs.inverter.Vdc_max_V * inputs.targets.voc_margin).toFixed(0)} V</span>
                      <span className={`ml-2 font-medium ${
                        selected.Voc_margin_V > 50 ? 'text-green-600' : 'text-yellow-600'
                      }`}>
                        ✓ Margine: {selected.Voc_margin_V.toFixed(0)} V
                      </span>
                    </div>

                    <div className="text-sm">
                      <span className="text-gray-600 font-medium">Check Vmp@Tmax:</span>{' '}
                      <span className="font-mono">{selected.Vmp_string_Tmax_V.toFixed(1)} V</span>
                      {' in ['}
                      <span className="font-mono">{inputs.inverter.Vmp_min_V}-{inputs.inverter.Vmp_max_V}</span>
                      {' V] '}
                      <span className="text-green-600 font-medium">✓ OK</span>
                    </div>

                    <div className="text-sm">
                      <span className="text-gray-600 font-medium">Check Corrente MPPT:</span>{' '}
                      <span className="font-mono">{selected.Np} × {selected.Istring_mpp_A.toFixed(1)} A = {selected.Iin_total_A.toFixed(1)} A</span>
                      {' ≤ '}
                      <span className="font-mono">{inputs.inverter.Iin_max_A_per_mppt} A</span>
                      <span className={`ml-2 font-medium ${
                        selected.Iin_total_A <= inputs.inverter.Iin_max_A_per_mppt ? 'text-green-600' : 'text-red-600'
                      }`}>
                        {selected.Iin_total_A <= inputs.inverter.Iin_max_A_per_mppt ? '✓ OK' : '✗ FUORI LIMITE'}
                      </span>
                    </div>

                    <div className="text-sm">
                      <span className="text-gray-600 font-medium">Protezioni:</span>{' '}
                      {selected.needs_combiner && <span className="text-blue-600">Combiner box necessaria</span>}
                      {selected.needs_combiner && selected.needs_string_fuses && ' • '}
                      {selected.needs_string_fuses && (
                        <span className="text-blue-600">
                          Fusibili stringa {selected.fuse_rating_A}A
                        </span>
                      )}
                      {!selected.needs_combiner && !selected.needs_string_fuses && (
                        <span className="text-gray-500">Collegamento diretto</span>
                      )}
                    </div>
                  </div>
                </div>
                {selected.warnings.length > 0 && (
                  <div className="mt-2 space-y-1">
                    {selected.warnings.map((warning, idx) => (
                      <p key={idx} className="text-xs text-yellow-700">
                        ⚠️ {warning}
                      </p>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {mppt.proposals.length > 1 && (
              <div>
                <p className="text-sm font-medium text-gray-700 mb-2">Alternative (Top-{mppt.proposals.length}):</p>
                <div className="space-y-2">
                  {mppt.proposals.slice(1).map((proposal, idx) => (
                    <div key={idx} className="bg-gray-50 border border-gray-200 rounded p-2 text-sm">
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                        <div>
                          Ns×Np: {proposal.Ns}×{proposal.Np}
                        </div>
                        <div>Pdc: {proposal.Pdc_W.toFixed(0)} W</div>
                        <div>DC/AC: {proposal.dc_ac_ratio.toFixed(2)}</div>
                        <div>Score: {proposal.score.toFixed(1)}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        );
      })}

      {designAssist.diagram && designAssist.diagram.nodes && designAssist.diagram.nodes.length > 0 && (
        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <DiagramRenderer diagram={designAssist.diagram} ceiSchema={ceiSchema} />
        </div>
      )}
    </div>
  );
};
