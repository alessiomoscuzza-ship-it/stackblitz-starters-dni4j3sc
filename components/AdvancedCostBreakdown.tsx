import React, { useState, useMemo } from 'react';

export interface CostItem {
  id: string;
  category: string;
  description: string;
  quantity: number;
  unit: 'pz' | 'm' | 'h';
  unitPrice: number;
}

interface AdvancedCostBreakdownProps {
  onTotalChange: (total: number) => void;
  onItemsChange: (items: CostItem[]) => void;
  initialTotal?: number;
  initialItems?: CostItem[];
}

const DEFAULT_CATEGORIES = [
  'Moduli Fotovoltaici',
  'Inverter',
  'Sistema di Accumulo',
  'Ottimizzatori',
  'Strutture di Montaggio',
  'Cavi Elettrici',
  'Quadri e Protezioni',
  'Manodopera',
  'Altro'
];

const UNIT_LABELS = {
  pz: 'pz',
  m: 'm',
  h: 'ore'
};

const AdvancedCostBreakdown: React.FC<AdvancedCostBreakdownProps> = ({ onTotalChange, onItemsChange, initialTotal = 0, initialItems = [] }) => {
  const [items, setItems] = useState<CostItem[]>(initialItems);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newItem, setNewItem] = useState<Partial<CostItem>>({
    category: DEFAULT_CATEGORIES[0],
    description: '',
    quantity: 1,
    unit: 'pz',
    unitPrice: 0
  });

  const totalCost = useMemo(() => {
    return items.reduce((acc, item) => acc + (item.quantity * item.unitPrice), 0);
  }, [items]);

  React.useEffect(() => {
    onTotalChange(totalCost);
  }, [totalCost, onTotalChange]);

  React.useEffect(() => {
    onItemsChange(items);
  }, [items, onItemsChange]);

  const handleAddItem = () => {
    if (!newItem.description || !newItem.quantity || !newItem.unitPrice) return;

    const item: CostItem = {
      id: Date.now().toString(),
      category: newItem.category || DEFAULT_CATEGORIES[0],
      description: newItem.description,
      quantity: newItem.quantity,
      unit: newItem.unit || 'pz',
      unitPrice: newItem.unitPrice
    };

    setItems([...items, item]);
    setNewItem({
      category: newItem.category,
      description: '',
      quantity: 1,
      unit: newItem.unit,
      unitPrice: 0
    });
    setShowAddForm(false);
  };

  const handleRemoveItem = (id: string) => {
    setItems(items.filter(item => item.id !== id));
  };

  const handleUpdateItem = (id: string, updates: Partial<CostItem>) => {
    setItems(items.map(item => item.id === id ? { ...item, ...updates } : item));
  };

  const formatCurrency = (value: number) =>
    new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(value);

  const groupedItems = useMemo(() => {
    const grouped: Record<string, CostItem[]> = {};
    items.forEach(item => {
      if (!grouped[item.category]) {
        grouped[item.category] = [];
      }
      grouped[item.category].push(item);
    });
    return grouped;
  }, [items]);

  return (
    <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border-2 border-blue-200 rounded-lg p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h4 className="text-lg font-bold text-gray-800">Calcolo Costi Avanzato</h4>
          <p className="text-sm text-gray-600">Configura i componenti dell'impianto nel dettaglio</p>
        </div>
        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="px-4 py-2 bg-brand-green text-white rounded-lg hover:bg-opacity-90 transition-all font-medium"
        >
          + Aggiungi Voce
        </button>
      </div>

      {showAddForm && (
        <div className="bg-white border border-gray-300 rounded-lg p-4 space-y-3">
          <h5 className="font-semibold text-gray-800">Nuova Voce di Costo</h5>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Categoria</label>
              <select
                value={newItem.category}
                onChange={(e) => setNewItem({ ...newItem, category: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-brand-blue focus:border-transparent"
              >
                {DEFAULT_CATEGORIES.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Descrizione *</label>
              <input
                type="text"
                value={newItem.description}
                onChange={(e) => setNewItem({ ...newItem, description: e.target.value })}
                placeholder="Es: Pannelli 550W, Cavo 6mm², etc."
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-brand-blue focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Quantità *</label>
              <div className="flex gap-2">
                <input
                  type="number"
                  value={newItem.quantity}
                  onChange={(e) => setNewItem({ ...newItem, quantity: parseFloat(e.target.value) || 0 })}
                  step="0.1"
                  min="0"
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-brand-blue focus:border-transparent"
                />
                <select
                  value={newItem.unit}
                  onChange={(e) => setNewItem({ ...newItem, unit: e.target.value as 'pz' | 'm' | 'h' })}
                  className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-brand-blue focus:border-transparent"
                >
                  <option value="pz">pz</option>
                  <option value="m">m</option>
                  <option value="h">ore</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Prezzo Unitario (€) *</label>
              <input
                type="number"
                value={newItem.unitPrice}
                onChange={(e) => setNewItem({ ...newItem, unitPrice: parseFloat(e.target.value) || 0 })}
                step="0.01"
                min="0"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-brand-blue focus:border-transparent"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              onClick={() => setShowAddForm(false)}
              className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-all"
            >
              Annulla
            </button>
            <button
              onClick={handleAddItem}
              disabled={!newItem.description || !newItem.quantity || !newItem.unitPrice}
              className="px-4 py-2 bg-brand-blue text-white rounded-lg hover:bg-opacity-90 disabled:bg-gray-300 disabled:cursor-not-allowed transition-all"
            >
              Aggiungi
            </button>
          </div>
        </div>
      )}

      {items.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          <p className="mb-2">Nessuna voce di costo inserita</p>
          <p className="text-sm">Clicca su "Aggiungi Voce" per iniziare</p>
        </div>
      ) : (
        <div className="space-y-4">
          {Object.entries(groupedItems).map(([category, categoryItems]) => (
            <div key={category} className="bg-white border border-gray-200 rounded-lg p-4">
              <h5 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                <span className="w-2 h-2 bg-brand-blue rounded-full"></span>
                {category}
                <span className="ml-auto text-sm font-normal text-gray-600">
                  {formatCurrency(categoryItems.reduce((acc, item) => acc + (item.quantity * item.unitPrice), 0))}
                </span>
              </h5>

              <div className="space-y-2">
                {categoryItems.map(item => (
                  <div key={item.id} className="flex items-center gap-3 text-sm bg-gray-50 p-3 rounded-md hover:bg-gray-100 transition-colors">
                    <div className="flex-1">
                      <p className="font-medium text-gray-800">{item.description}</p>
                    </div>
                    <div className="flex items-center gap-2 text-gray-600">
                      <input
                        type="number"
                        value={item.quantity}
                        onChange={(e) => handleUpdateItem(item.id, { quantity: parseFloat(e.target.value) || 0 })}
                        className="w-20 px-2 py-1 border border-gray-300 rounded text-right"
                        step="0.1"
                      />
                      <span className="w-8">{UNIT_LABELS[item.unit]}</span>
                      <span className="mx-1">×</span>
                      <input
                        type="number"
                        value={item.unitPrice}
                        onChange={(e) => handleUpdateItem(item.id, { unitPrice: parseFloat(e.target.value) || 0 })}
                        className="w-24 px-2 py-1 border border-gray-300 rounded text-right"
                        step="0.01"
                      />
                      <span className="w-8">€</span>
                      <span className="mx-1">=</span>
                      <span className="font-semibold text-gray-800 w-24 text-right">
                        {formatCurrency(item.quantity * item.unitPrice)}
                      </span>
                    </div>
                    <button
                      onClick={() => handleRemoveItem(item.id)}
                      className="text-red-500 hover:text-red-700 p-1"
                      title="Rimuovi"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="bg-white border-2 border-brand-blue rounded-lg p-4">
        <div className="flex justify-between items-center">
          <span className="text-lg font-bold text-gray-800">Totale Impianto</span>
          <span className="text-2xl font-bold text-brand-blue">{formatCurrency(totalCost)}</span>
        </div>
      </div>
    </div>
  );
};

export default AdvancedCostBreakdown;
