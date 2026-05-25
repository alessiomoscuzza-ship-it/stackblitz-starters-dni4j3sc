import React, { useState } from 'react';
import { Quote } from '../services/quotesService';
import AdvancedQuoteEditor from './AdvancedQuoteEditor';
import TermsEditor from './TermsEditor';
import ProfessionalQuotePDF from './ProfessionalQuotePDF';
import type { TermsClause, SiteSummary } from '../types';

interface QuoteEditorModalProps {
  quote: Quote;
  onQuoteUpdate: (updates: Partial<Quote>) => void;
  onClose: () => void;
}

const QuoteEditorModal: React.FC<QuoteEditorModalProps> = ({
  quote,
  onQuoteUpdate,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'items' | 'terms' | 'preview'>('items');
  const [localQuote, setLocalQuote] = useState<Quote>(quote);
  const [showPDF, setShowPDF] = useState(false);

  const handleQuoteChange = (updates: Partial<Quote>) => {
    const updated = { ...localQuote, ...updates };
    setLocalQuote(updated);
    onQuoteUpdate(updates);
  };

  const handleTermsChange = (terms: TermsClause[]) => {
    handleQuoteChange({ terms_and_conditions: terms });
  };

  const handleGeneratePDF = () => {
    setShowPDF(true);
  };

  return (
    <>
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-40 overflow-auto p-4">
        <div className="bg-white rounded-lg shadow-xl max-w-7xl w-full max-h-[95vh] overflow-auto">
          <div className="sticky top-0 bg-white border-b border-gray-200 p-4 z-10">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-2xl font-bold text-gray-800">Editor Preventivo Professionale</h2>
                <p className="text-sm text-gray-600 mt-1">
                  {localQuote.customer_name} - {localQuote.title}
                </p>
              </div>
              <button
                onClick={onClose}
                className="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors"
              >
                Salva e Chiudi
              </button>
            </div>

            <div className="flex space-x-2 border-b border-gray-300">
              <button
                onClick={() => setActiveTab('items')}
                className={`px-4 py-2 font-semibold transition-colors ${
                  activeTab === 'items'
                    ? 'text-brand-blue border-b-2 border-brand-blue'
                    : 'text-gray-600 hover:text-gray-800'
                }`}
              >
                Righe e Calcoli
              </button>
              <button
                onClick={() => setActiveTab('terms')}
                className={`px-4 py-2 font-semibold transition-colors ${
                  activeTab === 'terms'
                    ? 'text-brand-blue border-b-2 border-brand-blue'
                    : 'text-gray-600 hover:text-gray-800'
                }`}
              >
                Condizioni Generali
              </button>
              <button
                onClick={() => setActiveTab('preview')}
                className={`px-4 py-2 font-semibold transition-colors ${
                  activeTab === 'preview'
                    ? 'text-brand-blue border-b-2 border-brand-blue'
                    : 'text-gray-600 hover:text-gray-800'
                }`}
              >
                Anteprima e Note
              </button>
            </div>
          </div>

          <div className="p-6">
            {activeTab === 'items' && (
              <AdvancedQuoteEditor
                quote={localQuote}
                onQuoteChange={handleQuoteChange}
                onClose={onClose}
                onGeneratePDF={handleGeneratePDF}
              />
            )}

            {activeTab === 'terms' && (
              <TermsEditor
                terms={localQuote.terms_and_conditions || []}
                onTermsChange={handleTermsChange}
              />
            )}

            {activeTab === 'preview' && (
              <div className="space-y-6">
                <div className="bg-white border border-gray-300 rounded-lg p-6">
                  <h3 className="text-lg font-bold text-gray-800 mb-4">
                    Riepilogo Impianto (mostrato nel PDF)
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Indirizzo Sito
                      </label>
                      <input
                        type="text"
                        value={localQuote.site_summary?.address || ''}
                        onChange={(e) =>
                          handleQuoteChange({
                            site_summary: {
                              ...(localQuote.site_summary || ({} as SiteSummary)),
                              address: e.target.value,
                            },
                          })
                        }
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                        placeholder="Via, numero civico"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Città e Provincia
                      </label>
                      <div className="flex space-x-2">
                        <input
                          type="text"
                          value={localQuote.site_summary?.city || ''}
                          onChange={(e) =>
                            handleQuoteChange({
                              site_summary: {
                                ...(localQuote.site_summary || ({} as SiteSummary)),
                                city: e.target.value,
                              },
                            })
                          }
                          className="flex-1 px-3 py-2 border border-gray-300 rounded-lg"
                          placeholder="Città"
                        />
                        <input
                          type="text"
                          value={localQuote.site_summary?.province || ''}
                          onChange={(e) =>
                            handleQuoteChange({
                              site_summary: {
                                ...(localQuote.site_summary || ({} as SiteSummary)),
                                province: e.target.value,
                              },
                            })
                          }
                          className="w-20 px-3 py-2 border border-gray-300 rounded-lg"
                          placeholder="Prov"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Tipologia Tetto
                      </label>
                      <select
                        value={localQuote.site_summary?.roofType || ''}
                        onChange={(e) =>
                          handleQuoteChange({
                            site_summary: {
                              ...(localQuote.site_summary || ({} as SiteSummary)),
                              roofType: e.target.value,
                            },
                          })
                        }
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                      >
                        <option value="">Seleziona...</option>
                        <option value="Tetto piano">Tetto piano</option>
                        <option value="Tetto a falde">Tetto a falde</option>
                        <option value="Suolo">Suolo</option>
                        <option value="Pergolato">Pergolato</option>
                        <option value="Pensilina">Pensilina</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div className="bg-white border border-gray-300 rounded-lg p-6">
                  <h3 className="text-lg font-bold text-gray-800 mb-4">Note</h3>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Note Interne (NON stampate nel PDF)
                      </label>
                      <textarea
                        value={localQuote.internal_notes || ''}
                        onChange={(e) => handleQuoteChange({ internal_notes: e.target.value })}
                        rows={3}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-blue"
                        placeholder="Note private per uso interno..."
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Note per il Cliente (stampate nel PDF)
                      </label>
                      <textarea
                        value={localQuote.customer_notes || ''}
                        onChange={(e) => handleQuoteChange({ customer_notes: e.target.value })}
                        rows={4}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-blue"
                        placeholder="Note visibili al cliente nel preventivo..."
                      />
                    </div>
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    onClick={handleGeneratePDF}
                    className="px-6 py-3 bg-brand-green text-white font-semibold rounded-lg hover:bg-green-700 shadow-lg"
                  >
                    Genera PDF Preventivo
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {showPDF && (
        <ProfessionalQuotePDF quote={localQuote} onClose={() => setShowPDF(false)} />
      )}
    </>
  );
};

export default QuoteEditorModal;
