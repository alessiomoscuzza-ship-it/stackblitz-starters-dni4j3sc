import React, { useState, useEffect } from 'react';
import type { TermsClause } from '../types';

interface TermsEditorProps {
  terms: TermsClause[];
  onTermsChange: (terms: TermsClause[]) => void;
}

const DEFAULT_TERMS: TermsClause[] = [
  {
    id: 'validity',
    title: 'Validità Offerta',
    content: 'Il presente preventivo è valido per {validity_days} giorni dalla data di emissione.',
    enabled: true,
    sortOrder: 0,
  },
  {
    id: 'payment',
    title: 'Condizioni di Pagamento',
    content:
      '• 30% all\'ordine\n• 60% a SAL (Sistema installato)\n• 10% a collaudo finale e connessione alla rete',
    enabled: true,
    sortOrder: 1,
  },
  {
    id: 'delivery',
    title: 'Tempi di Consegna e Posa',
    content:
      'La fornitura e installazione dell\'impianto fotovoltaico avverrà entro 60 giorni lavorativi dalla conferma d\'ordine e dal ricevimento del primo pagamento, salvo cause di forza maggiore o ritardi nella fornitura dei materiali.',
    enabled: true,
    sortOrder: 2,
  },
  {
    id: 'warranties',
    title: 'Garanzie',
    content:
      '• Moduli fotovoltaici: 25 anni garanzia prodotto e prestazioni\n• Inverter: 10 anni garanzia prodotto (estendibile)\n• Strutture di montaggio: 10 anni garanzia prodotto\n• Manodopera e installazione: 2 anni garanzia\n• Sistema completo: 5 anni garanzia all risks (opzionale)',
    enabled: true,
    sortOrder: 3,
  },
  {
    id: 'compliance',
    title: 'Conformità Normativa',
    content:
      'L\'impianto sarà realizzato secondo:\n• Normativa CEI 0-21 e CEI 0-16 per la connessione alla rete\n• Certificazione impianti elettrici (DM 37/08)\n• Norme tecniche di settore (CEI 82-25, CEI EN 62446)\n• Delibere ARERA vigenti',
    enabled: true,
    sortOrder: 4,
  },
  {
    id: 'exclusions',
    title: 'Esclusioni',
    content:
      'Sono esclusi dal presente preventivo:\n• Opere murarie e ripristini\n• Linea vita e sistemi anticaduta\n• Pratiche edilizie/urbanistiche (CILA, DIA, permessi)\n• Adeguamento cabina elettrica (se necessario)\n• Allaccio trifase (se attualmente monofase)\n• Opere di rinforzo strutturale',
    enabled: true,
    sortOrder: 5,
  },
  {
    id: 'admin',
    title: 'Pratiche Amministrative Incluse',
    content:
      '• Progetto preliminare e definitivo\n• Comunicazione al Comune (se richiesta)\n• Pratica GSE per Scambio sul Posto o Ritiro Dedicato\n• Comunicazione preventiva al gestore di rete\n• Richiesta di connessione\n• Certificato di collaudo impianto',
    enabled: true,
    sortOrder: 6,
  },
  {
    id: 'privacy',
    title: 'Privacy',
    content:
      'I dati personali forniti saranno trattati in conformità al Regolamento UE 2016/679 (GDPR) e utilizzati esclusivamente per le finalità connesse alla gestione del presente preventivo e dell\'eventuale contratto.',
    enabled: true,
    sortOrder: 7,
  },
];

const TermsEditor: React.FC<TermsEditorProps> = ({ terms, onTermsChange }) => {
  const [localTerms, setLocalTerms] = useState<TermsClause[]>(
    terms.length > 0 ? terms : DEFAULT_TERMS
  );
  const [editingId, setEditingId] = useState<string | null>(null);

  useEffect(() => {
    if (terms.length === 0) {
      onTermsChange(DEFAULT_TERMS);
    }
  }, []);

  const handleToggle = (id: string) => {
    const updated = localTerms.map((term) =>
      term.id === id ? { ...term, enabled: !term.enabled } : term
    );
    setLocalTerms(updated);
    onTermsChange(updated);
  };

  const handleEdit = (id: string, field: 'title' | 'content', value: string) => {
    const updated = localTerms.map((term) =>
      term.id === id ? { ...term, [field]: value } : term
    );
    setLocalTerms(updated);
    onTermsChange(updated);
  };

  const handleMove = (id: string, direction: 'up' | 'down') => {
    const index = localTerms.findIndex((t) => t.id === id);
    if (index === -1) return;
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === localTerms.length - 1) return;

    const newTerms = [...localTerms];
    const swapIndex = direction === 'up' ? index - 1 : index + 1;
    [newTerms[index], newTerms[swapIndex]] = [newTerms[swapIndex], newTerms[index]];
    newTerms.forEach((term, idx) => {
      term.sortOrder = idx;
    });
    setLocalTerms(newTerms);
    onTermsChange(newTerms);
  };

  const handleAdd = () => {
    const newTerm: TermsClause = {
      id: `custom-${Date.now()}`,
      title: 'Nuova Clausola',
      content: 'Inserisci il contenuto della clausola...',
      enabled: true,
      sortOrder: localTerms.length,
    };
    const updated = [...localTerms, newTerm];
    setLocalTerms(updated);
    onTermsChange(updated);
    setEditingId(newTerm.id);
  };

  const handleDelete = (id: string) => {
    const updated = localTerms.filter((term) => term.id !== id);
    setLocalTerms(updated);
    onTermsChange(updated);
  };

  const handleResetDefaults = () => {
    if (
      confirm(
        'Ripristinare le clausole predefinite? Le modifiche personalizzate andranno perse.'
      )
    ) {
      setLocalTerms(DEFAULT_TERMS);
      onTermsChange(DEFAULT_TERMS);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-bold text-gray-800">Condizioni Generali</h3>
        <div className="flex space-x-2">
          <button
            onClick={handleResetDefaults}
            className="px-3 py-1 text-sm border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
          >
            Ripristina Default
          </button>
          <button
            onClick={handleAdd}
            className="px-3 py-1 text-sm bg-brand-blue text-white rounded-lg hover:bg-blue-700"
          >
            + Aggiungi Clausola
          </button>
        </div>
      </div>

      <div className="space-y-3">
        {localTerms.map((term, index) => (
          <div
            key={term.id}
            className={`border rounded-lg p-4 transition-all ${
              term.enabled
                ? 'bg-white border-gray-300'
                : 'bg-gray-100 border-gray-200 opacity-60'
            }`}
          >
            <div className="flex items-start justify-between mb-2">
              <div className="flex items-center space-x-3 flex-1">
                <input
                  type="checkbox"
                  checked={term.enabled}
                  onChange={() => handleToggle(term.id)}
                  className="w-5 h-5 text-brand-blue focus:ring-brand-blue border-gray-300 rounded"
                />
                {editingId === term.id ? (
                  <input
                    type="text"
                    value={term.title}
                    onChange={(e) => handleEdit(term.id, 'title', e.target.value)}
                    onBlur={() => setEditingId(null)}
                    autoFocus
                    className="flex-1 px-2 py-1 font-semibold text-gray-800 border border-brand-blue rounded focus:outline-none focus:ring-2 focus:ring-brand-blue"
                  />
                ) : (
                  <h4
                    className="font-semibold text-gray-800 cursor-pointer hover:text-brand-blue"
                    onClick={() => setEditingId(term.id)}
                  >
                    {term.title}
                  </h4>
                )}
              </div>
              <div className="flex items-center space-x-2">
                {index > 0 && (
                  <button
                    onClick={() => handleMove(term.id, 'up')}
                    className="p-1 text-gray-600 hover:text-gray-800"
                    title="Sposta su"
                  >
                    ↑
                  </button>
                )}
                {index < localTerms.length - 1 && (
                  <button
                    onClick={() => handleMove(term.id, 'down')}
                    className="p-1 text-gray-600 hover:text-gray-800"
                    title="Sposta giù"
                  >
                    ↓
                  </button>
                )}
                {term.id.startsWith('custom-') && (
                  <button
                    onClick={() => handleDelete(term.id)}
                    className="p-1 text-red-600 hover:text-red-800"
                    title="Elimina"
                  >
                    ×
                  </button>
                )}
              </div>
            </div>

            {term.enabled && (
              <div className="ml-8">
                <textarea
                  value={term.content}
                  onChange={(e) => handleEdit(term.id, 'content', e.target.value)}
                  rows={term.content.split('\n').length + 1}
                  className="w-full px-3 py-2 text-sm text-gray-700 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-blue resize-y"
                  placeholder="Contenuto della clausola..."
                />
                <p className="text-xs text-gray-500 mt-1">
                  Puoi usare variabili: {'{'}validity_days{'}'}, {'{'}company_name{'}'}
                </p>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
        <p className="text-sm text-blue-800">
          <strong>Suggerimento:</strong> Attiva/disattiva le clausole con il checkbox. Le
          clausole disattivate non verranno stampate nel PDF. Riordina con le frecce.
        </p>
      </div>
    </div>
  );
};

export default TermsEditor;
