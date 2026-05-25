import React, { useState } from 'react';

interface ProjectTypeSelectorProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (projectType: 'ritiro' | 'cessione' | 'cer') => void;
  showCER?: boolean;
}

const ProjectTypeSelector: React.FC<ProjectTypeSelectorProps> = ({ isOpen, onClose, onSelect, showCER = false }) => {
  const [selectedType, setSelectedType] = useState<'ritiro' | 'cessione' | 'cer' | null>(null);

  if (!isOpen) return null;

  const handleConfirm = () => {
    if (selectedType) {
      onSelect(selectedType);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <h2 className="text-2xl font-bold text-gray-800 mb-2">Nuovo Progetto</h2>
          <p className="text-gray-600 mb-6">Seleziona la tipologia di progetto che vuoi creare</p>

          <div className="space-y-4">
            <div
              onClick={() => setSelectedType('ritiro')}
              className={`
                relative p-6 rounded-lg border-2 cursor-pointer transition-all
                ${selectedType === 'ritiro'
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-gray-200 hover:border-blue-300 hover:bg-blue-25'
                }
              `}
            >
              <div className="flex items-start">
                <div className="flex-shrink-0">
                  <div className={`
                    w-6 h-6 rounded-full border-2 flex items-center justify-center
                    ${selectedType === 'ritiro' ? 'border-blue-500 bg-blue-500' : 'border-gray-300'}
                  `}>
                    {selectedType === 'ritiro' && (
                      <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    )}
                  </div>
                </div>
                <div className="ml-4 flex-1">
                  <div className="flex items-center mb-2">
                    <span className="text-3xl mr-3">🔵</span>
                    <h3 className="text-lg font-semibold text-gray-800">Ritiro Dedicato</h3>
                  </div>
                  <p className="text-sm text-gray-600 mb-3">
                    Progetto con autoconsumo e vendita dell'energia in eccesso tramite Ritiro Dedicato GSE
                  </p>
                  <ul className="text-sm text-gray-600 space-y-1">
                    <li className="flex items-start">
                      <span className="mr-2">•</span>
                      <span>Calcolo autoconsumo e risparmio bolletta</span>
                    </li>
                    <li className="flex items-start">
                      <span className="mr-2">•</span>
                      <span>Valorizzazione energia immessa in rete</span>
                    </li>
                    <li className="flex items-start">
                      <span className="mr-2">•</span>
                      <span>Analisi economica con payback e IRR</span>
                    </li>
                  </ul>
                </div>
              </div>
            </div>

            <div
              onClick={() => setSelectedType('cessione')}
              className={`
                relative p-6 rounded-lg border-2 cursor-pointer transition-all
                ${selectedType === 'cessione'
                  ? 'border-green-500 bg-green-50'
                  : 'border-gray-200 hover:border-green-300 hover:bg-green-25'
                }
              `}
            >
              <div className="flex items-start">
                <div className="flex-shrink-0">
                  <div className={`
                    w-6 h-6 rounded-full border-2 flex items-center justify-center
                    ${selectedType === 'cessione' ? 'border-green-500 bg-green-500' : 'border-gray-300'}
                  `}>
                    {selectedType === 'cessione' && (
                      <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    )}
                  </div>
                </div>
                <div className="ml-4 flex-1">
                  <div className="flex items-center mb-2">
                    <span className="text-3xl mr-3">🟢</span>
                    <h3 className="text-lg font-semibold text-gray-800">Cessione Diretta</h3>
                  </div>
                  <p className="text-sm text-gray-600 mb-3">
                    Progetto con vendita totale dell'energia prodotta (no autoconsumo)
                  </p>
                  <ul className="text-sm text-gray-600 space-y-1">
                    <li className="flex items-start">
                      <span className="mr-2">•</span>
                      <span>Vendita energia a prezzo fisso (€/kWh)</span>
                    </li>
                    <li className="flex items-start">
                      <span className="mr-2">•</span>
                      <span>Eventuali incentivi aggiuntivi</span>
                    </li>
                    <li className="flex items-start">
                      <span className="mr-2">•</span>
                      <span>Analisi economica su ricavi da vendita</span>
                    </li>
                  </ul>
                </div>
              </div>
            </div>

            {showCER && (
              <div
                onClick={() => setSelectedType('cer')}
                className={`
                  relative p-6 rounded-lg border-2 cursor-pointer transition-all
                  ${selectedType === 'cer'
                    ? 'border-emerald-500 bg-emerald-50'
                    : 'border-gray-200 hover:border-emerald-300 hover:bg-emerald-25'
                  }
                `}
              >
                <div className="flex items-start">
                  <div className="flex-shrink-0">
                    <div className={`
                      w-6 h-6 rounded-full border-2 flex items-center justify-center
                      ${selectedType === 'cer' ? 'border-emerald-500 bg-emerald-500' : 'border-gray-300'}
                    `}>
                      {selectedType === 'cer' && (
                        <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                      )}
                    </div>
                  </div>
                  <div className="ml-4 flex-1">
                    <div className="flex items-center mb-2">
                      <span className="text-3xl mr-3">⚡</span>
                      <h3 className="text-lg font-semibold text-gray-800">Comunità Energetica (CER)</h3>
                    </div>
                    <p className="text-sm text-gray-600 mb-3">
                      Progetto di Comunità Energetica Rinnovabile con energia condivisa tra membri
                    </p>
                    <ul className="text-sm text-gray-600 space-y-1">
                      <li className="flex items-start">
                        <span className="mr-2">•</span>
                        <span>Gestione membri produttori e consumatori</span>
                      </li>
                      <li className="flex items-start">
                        <span className="mr-2">•</span>
                        <span>Calcolo energia condivisa e incentivi CER</span>
                      </li>
                      <li className="flex items-start">
                        <span className="mr-2">•</span>
                        <span>Analisi economica e ripartizione benefici</span>
                      </li>
                    </ul>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-3 mt-6 pt-6 border-t">
            <button
              onClick={onClose}
              className="px-6 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Annulla
            </button>
            <button
              onClick={handleConfirm}
              disabled={!selectedType}
              className={`
                px-6 py-2 rounded-lg font-medium transition-colors
                ${selectedType
                  ? 'bg-brand-blue text-white hover:bg-blue-700'
                  : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                }
              `}
            >
              Continua
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProjectTypeSelector;
