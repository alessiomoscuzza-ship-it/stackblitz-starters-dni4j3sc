import React from 'react';
import type { CalculationResult, ScenarioInput } from '../../types';
import ResultsDisplay from '../ResultsDisplay';
import { StandardSensitivityPanel } from '../StandardSensitivityPanel';

interface Page6ResultsProps {
  inputs?: ScenarioInput;
  result: CalculationResult | null;
  isLoading: boolean;
  onCalculate: () => void;
  onGenerateReport: () => void;
}

const Page6Results: React.FC<Page6ResultsProps> = ({
  inputs,
  result,
  isLoading,
  onCalculate,
  onGenerateReport
}) => {
  return (
    <div className="p-4 md:p-6 space-y-4 md:space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-800 mb-2">Calcolo e Risultati</h2>
        <p className="text-gray-600">Visualizza i risultati economici del preventivo fotovoltaico</p>
      </div>

      {!result && (
        <div className="bg-gradient-to-r from-green-50 to-blue-50 border-2 border-green-300 rounded-lg p-8 text-center">
          <div className="mb-4">
            <svg className="w-16 h-16 mx-auto text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
            </svg>
          </div>
          <h3 className="text-xl font-bold text-gray-800 mb-2">Pronto per il Calcolo</h3>
          <p className="text-gray-600 mb-6">
            Hai completato tutti i parametri necessari. Clicca sul pulsante per calcolare le analisi.
          </p>
          <button
            onClick={onCalculate}
            disabled={isLoading}
            className="px-8 py-4 bg-brand-green text-white font-bold text-lg rounded-lg shadow-lg hover:bg-opacity-90 disabled:bg-gray-400 transition-all"
          >
            {isLoading ? (
              <span className="flex items-center">
                <svg className="animate-spin -ml-1 mr-3 h-6 w-6 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Calcolo in corso...
              </span>
            ) : (
              'CALCOLA ANALISI'
            )}
          </button>
        </div>
      )}

      {result && (
        <>
          <ResultsDisplay result={result} />

          {inputs && <StandardSensitivityPanel inputs={inputs} />}

          <div className="bg-white border border-gray-300 rounded-lg p-6 text-center">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">Genera Report PDF</h3>
            <p className="text-gray-600 mb-6">
              Scarica un report PDF completo con tutti i dettagli del preventivo
            </p>
            <button
              onClick={onGenerateReport}
              data-action="generate-report"
              className="px-6 py-3 bg-brand-blue text-white font-semibold rounded-lg shadow-md hover:bg-opacity-90 transition-colors"
            >
              Genera Report PDF
            </button>
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <p className="text-sm text-blue-800">
              <strong>Nota:</strong> Puoi tornare alle pagine precedenti per modificare i parametri e ricalcolare il preventivo.
            </p>
          </div>
        </>
      )}
    </div>
  );
};

export default Page6Results;
