import React, { useState, useEffect } from 'react';
import type { InstallationItem, SiteSummary, TermsClause } from '../types';
import { Quote } from '../services/quotesService';
import TermsEditor from './TermsEditor';

interface UnifiedQuoteEditorProps {
  quote: Quote;
  onQuoteUpdate: (updates: Partial<Quote>) => void;
  onClose: () => void;
  onGeneratePDF: () => void;
  analysisPrice?: number;
  analysisVatRate?: number;
  onAnalysisPriceUpdate?: (newPrice: number) => void;
  onAnalysisVatRateUpdate?: (newVatRate: number) => void;
}

const CATEGORIES = [
  'Moduli fotovoltaici',
  'Strutture di montaggio',
  'Inverter',
  'Ottimizzatori',
  'Batterie',
  'Quadri e protezioni',
  'Cablaggi e accessori',
  'Monitoraggio',
  'Manodopera e servizi',
  'Spese accessorie',
];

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

const UnifiedQuoteEditor: React.FC<UnifiedQuoteEditorProps> = ({
  quote,
  onQuoteUpdate,
  onClose,
  onGeneratePDF,
  analysisPrice,
  analysisVatRate,
  onAnalysisPriceUpdate,
  onAnalysisVatRateUpdate,
}) => {
  const [activeTab, setActiveTab] = useState<'items' | 'terms' | 'preview'>('items');
  const [items, setItems] = useState<InstallationItem[]>(quote.installation_details || []);

  // Intestazione
  const [quoteNumber, setQuoteNumber] = useState(quote.quote_number || '');
  const [quoteStatus, setQuoteStatus] = useState<'draft' | 'sent' | 'accepted' | 'expired'>(
    quote.quote_status || 'draft'
  );
  const [validityDays, setValidityDays] = useState(quote.validity_days || 30);
  const [issueDate, setIssueDate] = useState(
    quote.issue_date || new Date().toISOString().split('T')[0]
  );
  const [showSiteSummary, setShowSiteSummary] = useState(quote.show_site_summary ?? true);

  // Calcoli economici
  const [globalDiscountType, setGlobalDiscountType] = useState<'percentage' | 'fixed'>(
    quote.global_discount_type || 'percentage'
  );
  const [globalDiscountValue, setGlobalDiscountValue] = useState(quote.global_discount_value || 0);
  const [profitMargin, setProfitMargin] = useState(quote.profit_margin_percentage || 0);
  const [vatRate, setVatRate] = useState(quote.vat_rate || 22);

  // Riepilogo impianto
  const [siteSummary, setSiteSummary] = useState<SiteSummary>(
    quote.site_summary || {
      pvSizeKwp: quote.input_data?.pvSize || 0,
      inverterSizeKw: quote.input_data?.inverterSize || 0,
      batteryKwh: quote.input_data?.hasBattery ? quote.input_data.batterySize : 0,
      roofType: quote.input_data?.installationType === 'standard' ? 'Tetto a falde' : 'Integrato',
      address: quote.input_data?.installationAddress || '',
      city: quote.input_data?.customer?.city || '',
      province: quote.input_data?.location || '',
    }
  );

  // Note
  const [internalNotes, setInternalNotes] = useState(quote.internal_notes || '');
  const [customerNotes, setCustomerNotes] = useState(quote.customer_notes || '');
  const [executiveSummary, setExecutiveSummary] = useState(
    quote.executive_summary ||
    `La presente proposta commerciale è relativa alla fornitura e installazione chiavi in mano di un impianto fotovoltaico completo di sistema di accumulo, progettato per massimizzare l'autoconsumo e ridurre i costi energetici.

L'impianto sarà realizzato con componenti di alta qualità, garantendo massima efficienza e affidabilità nel tempo. La soluzione proposta include:

• Moduli fotovoltaici ad alta efficienza
• Inverter di ultima generazione con tecnologia smart
• Sistema di accumulo con batterie al litio
• Strutture di montaggio certificate
• Sistema di monitoraggio e controllo remoto
• Tutte le pratiche amministrative e autorizzative

L'installazione sarà eseguita da personale qualificato secondo le normative vigenti (CEI 0-21, DM 37/08) e garantirà la piena conformità agli standard di sicurezza e qualità.`
  );

  // Clausole - inizializza con DEFAULT_TERMS se non presenti
  const [terms, setTerms] = useState<TermsClause[]>(
    quote.terms_and_conditions && quote.terms_and_conditions.length > 0
      ? quote.terms_and_conditions
      : DEFAULT_TERMS
  );

  const addItem = (category: string) => {
    const newItem: InstallationItem = {
      id: `item-${Date.now()}`,
      category,
      description: '',
      quantity: 1,
      unit: 'pz',
      unitPrice: 0,
      lineDiscount: 0,
      sortOrder: items.length,
    };
    setItems([...items, newItem]);
  };

  const addSectionTitle = (category: string) => {
    const newItem: InstallationItem = {
      id: `section-${Date.now()}`,
      category,
      description: 'Titolo Sezione',
      quantity: 0,
      unit: 'pz',
      unitPrice: 0,
      isSection: true,
      sortOrder: items.length,
    };
    setItems([...items, newItem]);
  };

  const updateItem = (id: string, updates: Partial<InstallationItem>) => {
    setItems(items.map((item) => (item.id === id ? { ...item, ...updates } : item)));
  };

  const removeItem = (id: string) => {
    setItems(items.filter((item) => item.id !== id));
  };

  const duplicateItem = (id: string) => {
    const item = items.find((i) => i.id === id);
    if (item) {
      const newItem: InstallationItem = {
        ...item,
        id: `item-${Date.now()}`,
        sortOrder: items.length,
      };
      setItems([...items, newItem]);
    }
  };

  const moveItem = (id: string, direction: 'up' | 'down') => {
    const index = items.findIndex((i) => i.id === id);
    if (index === -1) return;
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === items.length - 1) return;

    const newItems = [...items];
    const swapIndex = direction === 'up' ? index - 1 : index + 1;
    [newItems[index], newItems[swapIndex]] = [newItems[swapIndex], newItems[index]];
    newItems.forEach((item, idx) => {
      item.sortOrder = idx;
    });
    setItems(newItems);
  };

  const calculateLineTotal = (item: InstallationItem): number => {
    if (item.isSection) return 0;
    const baseTotal = item.quantity * item.unitPrice;
    const discount = (item.lineDiscount || 0) / 100;
    return baseTotal * (1 - discount);
  };

  const calculateCategoryTotal = (category: string): number => {
    return items
      .filter((item) => item.category === category && !item.isSection)
      .reduce((sum, item) => sum + calculateLineTotal(item), 0);
  };

  const calculateSubtotalBeforeDiscount = (): number => {
    return items
      .filter((item) => !item.isSection)
      .reduce((sum, item) => sum + calculateLineTotal(item), 0);
  };

  const calculateGlobalDiscount = (): number => {
    const subtotal = calculateSubtotalBeforeDiscount();
    if (globalDiscountType === 'percentage') {
      return (subtotal * globalDiscountValue) / 100;
    }
    return globalDiscountValue;
  };

  const calculateSubtotal = (): number => {
    const beforeDiscount = calculateSubtotalBeforeDiscount();
    const discount = calculateGlobalDiscount();
    const afterDiscount = beforeDiscount - discount;
    const margin = (afterDiscount * profitMargin) / 100;
    return afterDiscount + margin;
  };

  const calculateVAT = (): number => {
    return (calculateSubtotal() * vatRate) / 100;
  };

  const calculateTotal = (): number => {
    return calculateSubtotal() + calculateVAT();
  };

  const formatCurrency = (value: number): string => {
    return new Intl.NumberFormat('it-IT', {
      style: 'currency',
      currency: 'EUR',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  };

  const handleSave = () => {
    const expiryDate = new Date(issueDate);
    expiryDate.setDate(expiryDate.getDate() + validityDays);

    onQuoteUpdate({
      installation_details: items,
      quote_number: quoteNumber,
      quote_status: quoteStatus,
      validity_days: validityDays,
      issue_date: issueDate,
      expiry_date: expiryDate.toISOString().split('T')[0],
      show_site_summary: showSiteSummary,
      global_discount_type: globalDiscountType,
      global_discount_value: globalDiscountValue,
      profit_margin_percentage: profitMargin,
      vat_rate: vatRate,
      subtotal: calculateSubtotal(),
      vat_amount: calculateVAT(),
      total_amount: calculateTotal(),
      site_summary: siteSummary,
      terms_and_conditions: terms,
      internal_notes: internalNotes,
      customer_notes: customerNotes,
      executive_summary: executiveSummary,
    });
  };

  // Auto-save removed - user must click "Save and Return to Dashboard" to save changes

  const groupedItems = items.reduce((acc, item) => {
    if (!acc[item.category]) acc[item.category] = [];
    acc[item.category].push(item);
    return acc;
  }, {} as Record<string, InstallationItem[]>);

  // Dati sistema dall'analisi
  const systemData = quote.input_data;

  const renderCategoryItems = (category: string) => {
    const categoryItems = groupedItems[category] || [];

    return (
      <div className="space-y-2">
        {categoryItems.map((item, idx) => (
          <div
            key={item.id}
            className={`border rounded-lg p-3 ${
              item.isSection ? 'bg-gray-100 border-gray-400' : 'bg-gray-50 border-gray-200'
            } ${item.locked ? 'border-l-4 border-l-yellow-500' : ''}`}
          >
            {item.isSection ? (
              <div className="flex items-center justify-between">
                <input
                  type="text"
                  value={item.description}
                  onChange={(e) => updateItem(item.id, { description: e.target.value })}
                  className="flex-1 px-2 py-1 font-semibold text-gray-800 bg-transparent border-none focus:outline-none"
                  placeholder="Titolo sezione..."
                />
                <div className="flex space-x-1">
                  {idx > 0 && (
                    <button
                      onClick={() => moveItem(item.id, 'up')}
                      className="p-1 text-gray-600 hover:text-gray-800 text-sm"
                    >
                      ↑
                    </button>
                  )}
                  {idx < categoryItems.length - 1 && (
                    <button
                      onClick={() => moveItem(item.id, 'down')}
                      className="p-1 text-gray-600 hover:text-gray-800 text-sm"
                    >
                      ↓
                    </button>
                  )}
                  <button
                    onClick={() => removeItem(item.id)}
                    className="p-1 text-red-600 hover:text-red-800"
                  >
                    ×
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="grid grid-cols-12 gap-2 items-center">
                  <div className="col-span-1">
                    <input
                      type="text"
                      value={item.sku || ''}
                      onChange={(e) => updateItem(item.id, { sku: e.target.value })}
                      placeholder="SKU"
                      className="w-full px-2 py-1 text-xs border border-gray-300 rounded"
                    />
                  </div>
                  <div className="col-span-4">
                    <input
                      type="text"
                      value={item.description}
                      onChange={(e) => updateItem(item.id, { description: e.target.value })}
                      placeholder="Descrizione"
                      className="w-full px-2 py-1 text-sm border border-gray-300 rounded"
                    />
                  </div>
                  <div className="col-span-1">
                    <input
                      type="number"
                      value={item.quantity}
                      onChange={(e) =>
                        updateItem(item.id, { quantity: parseFloat(e.target.value) || 0 })
                      }
                      className="w-full px-2 py-1 text-sm border border-gray-300 rounded"
                    />
                  </div>
                  <div className="col-span-1">
                    <select
                      value={item.unit}
                      onChange={(e) => updateItem(item.id, { unit: e.target.value as any })}
                      className="w-full px-1 py-1 text-xs border border-gray-300 rounded"
                    >
                      <option value="pz">pz</option>
                      <option value="kW">kW</option>
                      <option value="kWh">kWh</option>
                      <option value="h">h</option>
                      <option value="lotto">lotto</option>
                      <option value="m">m</option>
                    </select>
                  </div>
                  <div className="col-span-2">
                    <input
                      type="number"
                      value={item.unitPrice}
                      onChange={(e) =>
                        updateItem(item.id, { unitPrice: parseFloat(e.target.value) || 0 })
                      }
                      step="0.01"
                      placeholder="Prezzo"
                      className="w-full px-2 py-1 text-sm border border-gray-300 rounded"
                    />
                  </div>
                  <div className="col-span-1">
                    <input
                      type="number"
                      value={item.lineDiscount || 0}
                      onChange={(e) =>
                        updateItem(item.id, { lineDiscount: parseFloat(e.target.value) || 0 })
                      }
                      step="0.1"
                      placeholder="Sc %"
                      className="w-full px-2 py-1 text-xs border border-gray-300 rounded"
                    />
                  </div>
                  <div className="col-span-2 flex items-center justify-between text-sm">
                    <span className="font-semibold text-brand-blue">
                      {formatCurrency(calculateLineTotal(item))}
                    </span>
                    <div className="flex space-x-1">
                      <button
                        onClick={() => duplicateItem(item.id)}
                        className="p-1 text-gray-600 hover:text-gray-800 text-xs"
                        title="Duplica"
                      >
                        ⎘
                      </button>
                      {idx > 0 && (
                        <button
                          onClick={() => moveItem(item.id, 'up')}
                          className="p-1 text-gray-600 hover:text-gray-800 text-xs"
                        >
                          ↑
                        </button>
                      )}
                      {idx < categoryItems.length - 1 && (
                        <button
                          onClick={() => moveItem(item.id, 'down')}
                          className="p-1 text-gray-600 hover:text-gray-800 text-xs"
                        >
                          ↓
                        </button>
                      )}
                      <button
                        onClick={() => removeItem(item.id)}
                        className="p-1 text-red-600 hover:text-red-800"
                      >
                        ×
                      </button>
                    </div>
                  </div>
                </div>
                <div>
                  <input
                    type="text"
                    value={item.lineNotes || ''}
                    onChange={(e) => updateItem(item.id, { lineNotes: e.target.value })}
                    placeholder="Note riga (testo piccolo grigio sotto descrizione)"
                    className="w-full px-2 py-1 text-xs text-gray-600 italic border-0 border-t border-gray-200 bg-transparent"
                  />
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-40 overflow-auto p-2 md:p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-full md:max-w-[95vw] h-full md:h-[95vh] flex flex-col">
        {/* Header */}
        <div className="flex-shrink-0 bg-white border-b border-gray-200 p-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex-1 min-w-0">
              <h2 className="text-lg md:text-2xl font-bold text-gray-800 truncate">Configurazione Impianto Fotovoltaico</h2>
              <p className="text-xs md:text-sm text-gray-600 mt-1 truncate">
                {quote.customer_name} - {quote.title}
              </p>
            </div>
            <button
              onClick={onClose}
              className="px-3 md:px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors text-sm md:text-base flex-shrink-0"
            >
              Indietro
            </button>
          </div>

          {/* Tabs */}
          <div className="flex space-x-2 border-b border-gray-300 overflow-x-auto">
            <button
              onClick={() => setActiveTab('items')}
              className={`px-3 md:px-4 py-2 font-semibold transition-colors whitespace-nowrap text-xs md:text-base ${
                activeTab === 'items'
                  ? 'text-brand-blue border-b-2 border-brand-blue'
                  : 'text-gray-600 hover:text-gray-800'
              }`}
            >
              Righe e Calcoli
            </button>
            <button
              onClick={() => setActiveTab('terms')}
              className={`px-3 md:px-4 py-2 font-semibold transition-colors whitespace-nowrap text-xs md:text-base ${
                activeTab === 'terms'
                  ? 'text-brand-blue border-b-2 border-brand-blue'
                  : 'text-gray-600 hover:text-gray-800'
              }`}
            >
              Condizioni Generali
            </button>
            <button
              onClick={() => setActiveTab('preview')}
              className={`px-3 md:px-4 py-2 font-semibold transition-colors whitespace-nowrap text-xs md:text-base ${
                activeTab === 'preview'
                  ? 'text-brand-blue border-b-2 border-brand-blue'
                  : 'text-gray-600 hover:text-gray-800'
              }`}
            >
              Riepilogo e Note
            </button>
          </div>
        </div>

        {/* Content Area - Scrollable */}
        <div className="flex-1 overflow-auto">
          <div className="flex flex-col md:flex-row h-full">
            {/* Sidebar sinistra - Dati Sistema (solo nel tab Righe) */}
            {activeTab === 'items' && systemData && (
              <div className="w-full md:w-80 md:flex-shrink-0 bg-gray-50 md:border-r border-gray-300 p-4 overflow-auto">
                <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border-2 border-brand-blue rounded-lg p-5 shadow-lg">
                  <h3 className="text-base font-bold text-brand-blue mb-4 flex items-center border-b border-brand-blue pb-2">
                    <span className="mr-2">📋</span>
                    Dati Sistema dall'Analisi
                  </h3>
                  <div className="space-y-3">
                    <div className="bg-white rounded-lg p-3 shadow-sm">
                      <div className="text-xs text-gray-600 mb-1">Potenza Pannelli</div>
                      <div className="text-xl font-bold text-gray-800">
                        {systemData.pvSize ? `${systemData.pvSize.toFixed(2)} kWp` : 'N/D'}
                      </div>
                    </div>
                    <div className="bg-white rounded-lg p-3 shadow-sm">
                      <div className="text-xs text-gray-600 mb-1">Potenza Inverter</div>
                      <div className="text-xl font-bold text-gray-800">
                        {systemData.inverterSize ? `${systemData.inverterSize.toFixed(2)} kW` : 'N/D'}
                      </div>
                    </div>
                    <div className="bg-white rounded-lg p-3 shadow-sm">
                      <div className="text-xs text-gray-600 mb-1">Batterie</div>
                      <div className="text-xl font-bold text-gray-800">
                        {systemData.hasBattery && systemData.batterySize
                          ? `${systemData.batterySize.toFixed(2)} kWh`
                          : 'N/D'}
                      </div>
                    </div>
                    <div className="bg-white rounded-lg p-3 shadow-sm">
                      <div className="text-xs text-gray-600 mb-1">Ottimizzatori</div>
                      <div className="text-xl font-bold">
                        {systemData.hasOptimizers ? (
                          <span className="text-green-600">✓ Sì</span>
                        ) : (
                          <span className="text-gray-500">✗ No</span>
                        )}
                      </div>
                    </div>
                    <div className="bg-white rounded-lg p-3 shadow-sm">
                      <div className="text-xs text-gray-600 mb-1">Prezzo (Imponibile)</div>
                      <div className="text-xl font-bold text-gray-800">
                        {analysisPrice ? `${analysisPrice.toFixed(2)} €` : 'N/D'}
                      </div>
                    </div>
                    <div className="bg-white rounded-lg p-3 shadow-sm">
                      <div className="text-xs text-gray-600 mb-1">IVA</div>
                      <div className="text-xl font-bold text-gray-800">
                        {analysisPrice && analysisVatRate
                          ? `${((analysisPrice * analysisVatRate) / 100).toFixed(2)} € (${analysisVatRate}%)`
                          : 'N/D'}
                      </div>
                    </div>
                  </div>
                  <div className="mt-4 pt-3 text-xs text-gray-600 italic border-t border-blue-200">
                    💡 Usa questi dati come riferimento per il preventivo
                  </div>
                </div>
              </div>
            )}

            {/* Main Content */}
            <div className="flex-1 p-4 md:p-6 pb-24 md:pb-32 overflow-auto">
              {activeTab === 'items' && (
                <div className="space-y-6">
                  {/* Intestazione Preventivo */}
                  <div className="bg-white border border-gray-300 rounded-lg p-6">
                    <h3 className="text-lg font-bold text-gray-800 mb-4">Intestazione Preventivo</h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          N° Preventivo
                        </label>
                        <input
                          type="text"
                          value={quoteNumber}
                          onChange={(e) => setQuoteNumber(e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-blue"
                          placeholder="PP-2025-00001"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Stato</label>
                        <select
                          value={quoteStatus}
                          onChange={(e) => setQuoteStatus(e.target.value as any)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-blue"
                        >
                          <option value="draft">Bozza</option>
                          <option value="sent">Inviato</option>
                          <option value="accepted">Accettato</option>
                          <option value="expired">Scaduto</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Validità (giorni)
                        </label>
                        <input
                          type="number"
                          value={validityDays}
                          onChange={(e) => setValidityDays(parseInt(e.target.value) || 30)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-blue"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Data Emissione
                        </label>
                        <input
                          type="date"
                          value={issueDate}
                          onChange={(e) => setIssueDate(e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-blue"
                        />
                      </div>
                      <div className="flex items-center space-x-2 col-span-2">
                        <input
                          type="checkbox"
                          id="showSiteSummary"
                          checked={showSiteSummary}
                          onChange={(e) => setShowSiteSummary(e.target.checked)}
                          className="w-4 h-4 text-brand-blue focus:ring-brand-blue border-gray-300 rounded"
                        />
                        <label htmlFor="showSiteSummary" className="text-sm font-medium text-gray-700">
                          Mostra riepilogo impianto in PDF
                        </label>
                      </div>
                    </div>
                  </div>

                  {/* Righe per Categoria */}
                  {CATEGORIES.map((category) => {
                    const categoryItems = groupedItems[category] || [];
                    const categoryTotal = calculateCategoryTotal(category);

                    return (
                      <div key={category} className="bg-white border border-gray-300 rounded-lg p-6">
                        <div className="flex items-center justify-between mb-4 pb-2 border-b-2 border-brand-blue">
                          <h4 className="text-md font-bold text-brand-blue">{category}</h4>
                          <div className="flex space-x-2">
                            <button
                              onClick={() => addSectionTitle(category)}
                              className="px-3 py-1 text-xs bg-gray-200 text-gray-700 rounded hover:bg-gray-300"
                            >
                              + Sottotitolo
                            </button>
                            <button
                              onClick={() => addItem(category)}
                              className="px-3 py-1 text-xs bg-brand-blue text-white rounded hover:bg-blue-700"
                            >
                              + Aggiungi Riga
                            </button>
                          </div>
                        </div>

                        {categoryItems.length > 0 && (
                          <div className="grid grid-cols-12 gap-2 mb-2 px-3 py-2 bg-gray-100 rounded-lg border border-gray-300">
                            <div className="col-span-1 text-xs font-semibold text-gray-700">SKU</div>
                            <div className="col-span-4 text-xs font-semibold text-gray-700">Descrizione</div>
                            <div className="col-span-1 text-xs font-semibold text-gray-700">Qtà</div>
                            <div className="col-span-1 text-xs font-semibold text-gray-700">U.M.</div>
                            <div className="col-span-2 text-xs font-semibold text-gray-700">Prezzo Unit.</div>
                            <div className="col-span-1 text-xs font-semibold text-gray-700">Sconto%</div>
                            <div className="col-span-2 text-xs font-semibold text-gray-700 text-right">Totale</div>
                          </div>
                        )}

                        {renderCategoryItems(category)}

                        {categoryTotal > 0 && (
                          <div className="flex justify-end mt-3 pt-3 border-t border-gray-300">
                            <span className="text-sm text-gray-600">Subtotale {category}:</span>
                            <span className="ml-3 text-sm font-bold text-brand-blue">
                              {formatCurrency(categoryTotal)}
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })}

                  {/* Riepilogo Economico */}
                  <div className="bg-gradient-to-r from-blue-50 to-blue-100 border-2 border-brand-blue rounded-lg p-6">
                    <h3 className="text-lg font-bold text-gray-800 mb-4">Riepilogo Economico</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Sconto Globale
                          </label>
                          <div className="flex space-x-2">
                            <select
                              value={globalDiscountType}
                              onChange={(e) => setGlobalDiscountType(e.target.value as any)}
                              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-blue"
                            >
                              <option value="percentage">%</option>
                              <option value="fixed">€</option>
                            </select>
                            <input
                              type="number"
                              value={globalDiscountValue}
                              onChange={(e) => setGlobalDiscountValue(parseFloat(e.target.value) || 0)}
                              step="0.01"
                              className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-blue"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Margine Commerciale (%)
                          </label>
                          <input
                            type="number"
                            value={profitMargin}
                            onChange={(e) => setProfitMargin(parseFloat(e.target.value) || 0)}
                            step="0.1"
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-blue"
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">IVA (%)</label>
                          <select
                            value={vatRate}
                            onChange={(e) => setVatRate(parseFloat(e.target.value))}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-blue"
                          >
                            <option value="10">10% (agevolata)</option>
                            <option value="22">22% (ordinaria)</option>
                          </select>
                        </div>
                      </div>

                      <div className="bg-white rounded-lg p-4 border-2 border-brand-blue">
                        <div className="space-y-2">
                          <div className="flex justify-between text-sm">
                            <span className="text-gray-700">Totale Righe:</span>
                            <span className="font-semibold">
                              {formatCurrency(calculateSubtotalBeforeDiscount())}
                            </span>
                          </div>
                          {globalDiscountValue > 0 && (
                            <div className="flex justify-between text-sm text-orange-600">
                              <span>Sconto Globale:</span>
                              <span className="font-semibold">
                                - {formatCurrency(calculateGlobalDiscount())}
                              </span>
                            </div>
                          )}
                          {profitMargin > 0 && (
                            <div className="flex justify-between text-sm text-green-600">
                              <span>Margine ({profitMargin}%):</span>
                              <span className="font-semibold">
                                +{' '}
                                {formatCurrency(
                                  ((calculateSubtotalBeforeDiscount() - calculateGlobalDiscount()) *
                                    profitMargin) /
                                    100
                                )}
                              </span>
                            </div>
                          )}
                          <div className="flex justify-between text-base font-semibold pt-2 border-t border-gray-300">
                            <span>Imponibile:</span>
                            <span className="text-brand-blue">{formatCurrency(calculateSubtotal())}</span>
                          </div>
                          <div className="flex justify-between text-sm">
                            <span className="text-gray-700">IVA ({vatRate}%):</span>
                            <span className="font-semibold">{formatCurrency(calculateVAT())}</span>
                          </div>
                          <div className="flex justify-between text-lg font-bold pt-2 border-t-2 border-brand-blue">
                            <span>TOTALE:</span>
                            <span className="text-brand-blue">{formatCurrency(calculateTotal())}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'terms' && <TermsEditor terms={terms} onTermsChange={setTerms} />}

              {activeTab === 'preview' && (
                <div className="space-y-6">
                  <div className="bg-white border border-gray-300 rounded-lg p-6">
                    <h3 className="text-lg font-bold text-gray-800 mb-4">Proposta Commerciale</h3>
                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Proposta Commerciale (stampata nel PDF in prima pagina)
                        </label>
                        <textarea
                          value={executiveSummary}
                          onChange={(e) => setExecutiveSummary(e.target.value)}
                          rows={10}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-blue"
                          placeholder="La presente proposta commerciale è relativa alla fornitura e installazione chiavi in mano di un impianto fotovoltaico completo di sistema di accumulo..."
                        />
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
                          value={internalNotes}
                          onChange={(e) => setInternalNotes(e.target.value)}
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
                          value={customerNotes}
                          onChange={(e) => setCustomerNotes(e.target.value)}
                          rows={4}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-blue"
                          placeholder="Note visibili al cliente nel preventivo..."
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex-shrink-0 bg-gradient-to-r from-blue-50 to-blue-100 border-t-2 border-brand-blue p-4">
          <div className="flex items-center justify-between">
            <div className="text-lg font-bold text-gray-800">
              💰 TOTALE COMPLESSIVO:{' '}
              <span className="text-2xl text-brand-blue ml-2">{formatCurrency(calculateTotal())}</span>
            </div>
            <div className="flex space-x-3">
              <button
                onClick={onClose}
                className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
              >
                Annulla
              </button>
              <button
                onClick={() => {
                  // Check if quote price and/or VAT differ from analysis
                  if (
                    analysisPrice !== undefined &&
                    analysisVatRate !== undefined &&
                    onAnalysisPriceUpdate &&
                    onAnalysisVatRateUpdate
                  ) {
                    const currentSubtotal = calculateSubtotal();
                    const currentVatRate = vatRate;

                    const priceDifference = Math.abs(currentSubtotal - analysisPrice);
                    const pricePercentageDiff = (priceDifference / analysisPrice) * 100;

                    const vatDifference = Math.abs(currentVatRate - analysisVatRate);

                    const priceChanged = priceDifference > 1 && pricePercentageDiff > 0.1;
                    const vatChanged = vatDifference > 0.01;

                    if (priceChanged || vatChanged) {
                      let message = 'ATTENZIONE: Sono state rilevate differenze tra il preventivo e l\'analisi tecnico-economica:\n\n';

                      if (priceChanged) {
                        message += `• PREZZO: Preventivo ${currentSubtotal.toFixed(2)}€ vs Analisi ${analysisPrice.toFixed(2)}€\n`;
                      }

                      if (vatChanged) {
                        message += `• IVA: Preventivo ${currentVatRate}% vs Analisi ${analysisVatRate}%\n`;
                      }

                      message +=
                        '\nRICORDA di adeguare i prezzi nell\'analisi (Pagina 5) e rigenerare il report per riflettere le modifiche.';

                      alert(message);
                    }
                  }

                  handleSave();
                  onClose();
                }}
                className="px-6 py-2 bg-brand-blue text-white rounded-lg hover:bg-blue-700 shadow-md"
              >
                💾 Salva e Torna alla Dashboard
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UnifiedQuoteEditor;
