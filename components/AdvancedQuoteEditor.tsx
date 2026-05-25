import React, { useState, useEffect } from 'react';
import type { InstallationItem, SiteSummary, TermsClause } from '../types';
import { Quote } from '../services/quotesService';

interface AdvancedQuoteEditorProps {
  quote: Quote;
  onQuoteChange: (updates: Partial<Quote>) => void;
  onClose: () => void;
  onGeneratePDF: () => void;
}

const AdvancedQuoteEditor: React.FC<AdvancedQuoteEditorProps> = ({
  quote,
  onQuoteChange,
  onClose,
  onGeneratePDF,
}) => {
  const [items, setItems] = useState<InstallationItem[]>(quote.installation_details || []);
  const [quoteNumber, setQuoteNumber] = useState(quote.quote_number || '');
  const [quoteStatus, setQuoteStatus] = useState<'draft' | 'sent' | 'accepted' | 'expired'>(
    quote.quote_status || 'draft'
  );
  const [validityDays, setValidityDays] = useState(quote.validity_days || 30);
  const [issueDate, setIssueDate] = useState(
    quote.issue_date || new Date().toISOString().split('T')[0]
  );
  const [showSiteSummary, setShowSiteSummary] = useState(quote.show_site_summary ?? true);
  const [globalDiscountType, setGlobalDiscountType] = useState<'percentage' | 'fixed'>(
    quote.global_discount_type || 'percentage'
  );
  const [globalDiscountValue, setGlobalDiscountValue] = useState(quote.global_discount_value || 0);
  const [profitMargin, setProfitMargin] = useState(quote.profit_margin_percentage || 0);
  const [vatRate, setVatRate] = useState(quote.vat_rate || 22);
  const [showUnitPrices, setShowUnitPrices] = useState(true);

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

    onQuoteChange({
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
    });
  };

  useEffect(() => {
    handleSave();
  }, [
    items,
    quoteNumber,
    quoteStatus,
    validityDays,
    issueDate,
    showSiteSummary,
    globalDiscountType,
    globalDiscountValue,
    profitMargin,
    vatRate,
  ]);

  const categories = Array.from(new Set(items.map((item) => item.category)));

  return (
    <div className="space-y-6">
      <div className="bg-white border border-gray-300 rounded-lg p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-gray-800">Intestazione Preventivo</h3>
        </div>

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

          <div className="flex items-center space-x-2">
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

      <div className="bg-white border border-gray-300 rounded-lg p-6">
        <h3 className="text-lg font-bold text-gray-800 mb-4">Righe Preventivo</h3>

        {categories.map((category) => {
          const categoryItems = items.filter((item) => item.category === category);
          const categoryTotal = calculateCategoryTotal(category);

          return (
            <div key={category} className="mb-6">
              <div className="flex items-center justify-between mb-3 pb-2 border-b-2 border-brand-blue">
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
                              className="p-1 text-gray-600 hover:text-gray-800"
                              title="Sposta su"
                            >
                              ↑
                            </button>
                          )}
                          {idx < categoryItems.length - 1 && (
                            <button
                              onClick={() => moveItem(item.id, 'down')}
                              className="p-1 text-gray-600 hover:text-gray-800"
                              title="Sposta giù"
                            >
                              ↓
                            </button>
                          )}
                          <button
                            onClick={() => removeItem(item.id)}
                            className="p-1 text-red-600 hover:text-red-800"
                            title="Rimuovi"
                          >
                            ×
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <div className="grid grid-cols-12 gap-2">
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
                              className="w-full px-2 py-1 text-xs border border-gray-300 rounded"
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
                          <div className="col-span-2 flex items-center justify-between">
                            <span className="text-sm font-semibold text-brand-blue">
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
                                  className="p-1 text-gray-600 hover:text-gray-800"
                                  title="Sposta su"
                                >
                                  ↑
                                </button>
                              )}
                              {idx < categoryItems.length - 1 && (
                                <button
                                  onClick={() => moveItem(item.id, 'down')}
                                  className="p-1 text-gray-600 hover:text-gray-800"
                                  title="Sposta giù"
                                >
                                  ↓
                                </button>
                              )}
                              <button
                                onClick={() => removeItem(item.id)}
                                className="p-1 text-red-600 hover:text-red-800"
                                title="Rimuovi"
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

              {categoryTotal > 0 && (
                <div className="flex justify-end mt-2 pt-2 border-t border-gray-300">
                  <span className="text-sm text-gray-600">Subtotale {category}:</span>
                  <span className="ml-3 text-sm font-bold text-brand-blue">
                    {formatCurrency(categoryTotal)}
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>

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
                <span className="font-semibold">{formatCurrency(calculateSubtotalBeforeDiscount())}</span>
              </div>
              {globalDiscountValue > 0 && (
                <div className="flex justify-between text-sm text-orange-600">
                  <span>Sconto Globale:</span>
                  <span className="font-semibold">- {formatCurrency(calculateGlobalDiscount())}</span>
                </div>
              )}
              {profitMargin > 0 && (
                <div className="flex justify-between text-sm text-green-600">
                  <span>Margine ({profitMargin}%):</span>
                  <span className="font-semibold">
                    + {formatCurrency((calculateSubtotalBeforeDiscount() - calculateGlobalDiscount()) * profitMargin / 100)}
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

      <div className="flex justify-end space-x-3">
        <button
          onClick={onClose}
          className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
        >
          Chiudi
        </button>
        <button
          onClick={onGeneratePDF}
          className="px-6 py-2 bg-brand-green text-white rounded-lg hover:bg-green-700 shadow-md"
        >
          Genera PDF Preventivo
        </button>
      </div>
    </div>
  );
};

export default AdvancedQuoteEditor;
