import React, { useState, useRef } from 'react';
import type { ScenarioInput, CalculationResult } from '../types';

export interface InstallationItem {
  id: string;
  category: string;
  description: string;
  quantity: number;
  unit: 'pz' | 'm' | 'kW' | 'kWh' | 'tot';
  unitPrice: number;
  power?: number;
}

interface InstallationDetailsProps {
  items: InstallationItem[];
  onItemsChange: (items: InstallationItem[]) => void;
  onBack: () => void;
  onSaveTotal?: (total: number) => void;
  onSaveAndGoToQuote?: () => void;
  onSaveAndGoToDashboard?: () => void;
  systemData?: ScenarioInput;
  resultData?: CalculationResult | null;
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

const InstallationDetails: React.FC<InstallationDetailsProps> = ({
  items,
  onItemsChange,
  onBack,
  onSaveTotal,
  onSaveAndGoToQuote,
  onSaveAndGoToDashboard,
  systemData,
  resultData,
}) => {
  const [currentItems, setCurrentItems] = useState<InstallationItem[]>(items);
  const [activeSection, setActiveSection] = useState<string>('');
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set(['Moduli fotovoltaici']));
  const [showCostMismatchModal, setShowCostMismatchModal] = useState(false);
  const [pendingSaveDestination, setPendingSaveDestination] = useState<'quote' | 'dashboard' | null>(null);

  const moduliRef = useRef<HTMLDivElement>(null);
  const struttureRef = useRef<HTMLDivElement>(null);
  const inverterRef = useRef<HTMLDivElement>(null);
  const ottimizzatoriRef = useRef<HTMLDivElement>(null);
  const batterieRef = useRef<HTMLDivElement>(null);
  const quadriRef = useRef<HTMLDivElement>(null);
  const cablaggiRef = useRef<HTMLDivElement>(null);
  const monitoraggioRef = useRef<HTMLDivElement>(null);
  const manodoperaRef = useRef<HTMLDivElement>(null);
  const speseRef = useRef<HTMLDivElement>(null);

  const scrollToSection = (category: string) => {
    setActiveSection(category);
    setExpandedSections(prev => new Set([...prev, category]));

    const refs: Record<string, React.RefObject<HTMLDivElement>> = {
      'Moduli fotovoltaici': moduliRef,
      'Strutture di montaggio': struttureRef,
      'Inverter': inverterRef,
      'Ottimizzatori': ottimizzatoriRef,
      'Batterie': batterieRef,
      'Quadri e protezioni': quadriRef,
      'Cablaggi e accessori': cablaggiRef,
      'Monitoraggio': monitoraggioRef,
      'Manodopera e servizi': manodoperaRef,
      'Spese accessorie': speseRef,
    };

    setTimeout(() => {
      refs[category]?.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 100);
  };

  const toggleSection = (category: string) => {
    setExpandedSections(prev => {
      const newSet = new Set(prev);
      if (newSet.has(category)) {
        newSet.delete(category);
      } else {
        newSet.add(category);
      }
      return newSet;
    });
  };

  const addItem = (category: string, defaultUnit: 'pz' | 'm' | 'kW' | 'kWh' | 'tot' = 'pz') => {
    const newItem: InstallationItem = {
      id: `item-${Date.now()}`,
      category,
      description: '',
      quantity: 1,
      unit: defaultUnit,
      unitPrice: 0,
    };
    setCurrentItems([...currentItems, newItem]);
  };

  const removeItem = (id: string) => {
    setCurrentItems(currentItems.filter((item) => item.id !== id));
  };

  const updateItem = (id: string, updates: Partial<InstallationItem>) => {
    setCurrentItems(
      currentItems.map((item) =>
        item.id === id ? { ...item, ...updates } : item
      )
    );
  };

  const handleSave = (destination: 'quote' | 'dashboard') => {
    const total = calculateTotal();
    const analysisCost = systemData?.plantCapex || 0;

    // Check if cost is different from analysis cost (with 1 euro tolerance)
    if (systemData && analysisCost > 0 && Math.abs(total - analysisCost) > 1) {
      setPendingSaveDestination(destination);
      setShowCostMismatchModal(true);
      return;
    }

    // Proceed with normal save
    proceedWithSave(destination, total);
  };

  const proceedWithSave = (destination: 'quote' | 'dashboard', total?: number) => {
    const finalTotal = total !== undefined ? total : calculateTotal();
    onItemsChange(currentItems);
    if (onSaveTotal) {
      onSaveTotal(finalTotal);
    }
    if (destination === 'quote' && onSaveAndGoToQuote) {
      onSaveAndGoToQuote();
    } else if (destination === 'dashboard' && onSaveAndGoToDashboard) {
      onSaveAndGoToDashboard();
    }
  };

  const handleUpdateAnalysisCost = () => {
    const total = calculateTotal();
    onItemsChange(currentItems);
    if (onSaveTotal) {
      onSaveTotal(total);
    }
    setShowCostMismatchModal(false);
    // Redirect back to analysis to regenerate report
    if (onSaveAndGoToQuote) {
      onSaveAndGoToQuote();
    }
  };

  const handleContinueWithoutUpdate = () => {
    setShowCostMismatchModal(false);
    if (pendingSaveDestination) {
      proceedWithSave(pendingSaveDestination);
    }
  };

  const calculateCategoryTotal = (category: string) => {
    return currentItems
      .filter(item => item.category === category)
      .reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
  };

  const calculateTotal = () => {
    return currentItems.reduce(
      (sum, item) => sum + item.quantity * item.unitPrice,
      0
    );
  };

  const formatCurrency = (value: number) =>
    new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(value);

  const groupedItems = currentItems.reduce((acc, item) => {
    if (!acc[item.category]) acc[item.category] = [];
    acc[item.category].push(item);
    return acc;
  }, {} as Record<string, InstallationItem[]>);

  const isCategoryComplete = (category: string) => {
    const categoryItems = groupedItems[category] || [];
    return categoryItems.length > 0 && categoryItems.every(item =>
      item.description && item.description.trim() !== '' && item.unitPrice > 0
    );
  };

  const renderCategoryContent = (category: string) => {
    const categoryItems = groupedItems[category] || [];

    switch (category) {
      case 'Moduli fotovoltaici':
        return (
          <div className="space-y-3">
            {categoryItems.map((item) => (
              <div key={item.id} className="border border-gray-200 rounded-lg p-4 bg-gray-50">
                <div className="grid grid-cols-12 gap-3 items-end">
                  <div className="col-span-4">
                    <label className="text-xs font-medium text-gray-700 block mb-1">Marca e modello</label>
                    <input
                      type="text"
                      value={item.description}
                      onChange={(e) => updateItem(item.id, { description: e.target.value })}
                      placeholder="Es. Canadian Solar 500W"
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-brand-blue"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="text-xs font-medium text-gray-700 block mb-1">Potenza (W)</label>
                    <input
                      type="number"
                      value={item.power || ''}
                      onChange={(e) => updateItem(item.id, { power: parseFloat(e.target.value) || 0 })}
                      placeholder="500"
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-brand-blue"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="text-xs font-medium text-gray-700 block mb-1">Quantità</label>
                    <input
                      type="number"
                      value={item.quantity}
                      onChange={(e) => updateItem(item.id, { quantity: parseFloat(e.target.value) || 0 })}
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-brand-blue"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="text-xs font-medium text-gray-700 block mb-1">Prezzo €/pz</label>
                    <input
                      type="number"
                      value={item.unitPrice}
                      onChange={(e) => updateItem(item.id, { unitPrice: parseFloat(e.target.value) || 0 })}
                      step="0.01"
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-brand-blue"
                    />
                  </div>
                  <div className="col-span-2 flex items-center justify-between">
                    <div>
                      <span className="text-xs text-gray-600 block">Subtotale</span>
                      <span className="font-bold text-brand-blue">{formatCurrency(item.quantity * item.unitPrice)}</span>
                    </div>
                    <button
                      onClick={() => removeItem(item.id)}
                      className="text-red-500 hover:text-red-700 text-xl ml-2"
                      title="Rimuovi"
                    >
                      ×
                    </button>
                  </div>
                </div>
              </div>
            ))}
            <button
              onClick={() => addItem(category, 'pz')}
              className="w-full py-2 border-2 border-dashed border-gray-300 rounded-lg text-gray-600 hover:border-brand-blue hover:text-brand-blue transition-colors"
            >
              + Aggiungi modulo
            </button>
          </div>
        );

      case 'Strutture di montaggio':
        return (
          <div className="space-y-3">
            {categoryItems.map((item) => (
              <div key={item.id} className="border border-gray-200 rounded-lg p-4 bg-gray-50">
                <div className="grid grid-cols-12 gap-3 items-end">
                  <div className="col-span-4">
                    <label className="text-xs font-medium text-gray-700 block mb-1">Tipologia</label>
                    <select
                      value={item.description}
                      onChange={(e) => updateItem(item.id, { description: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-brand-blue"
                    >
                      <option value="">Seleziona...</option>
                      <option value="Tetto piano">Tetto piano</option>
                      <option value="Tetto inclinato">Tetto inclinato</option>
                      <option value="Suolo">Suolo</option>
                      <option value="Zavorrata">Zavorrata</option>
                      <option value="Facciata">Facciata</option>
                    </select>
                  </div>
                  <div className="col-span-3">
                    <label className="text-xs font-medium text-gray-700 block mb-1">Materiale</label>
                    <select
                      value={item.power || 'alluminio'}
                      onChange={(e) => updateItem(item.id, { power: e.target.value as any })}
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-brand-blue"
                    >
                      <option value="alluminio">Alluminio</option>
                      <option value="acciaio">Acciaio</option>
                      <option value="cemento">Cemento</option>
                      <option value="altro">Altro</option>
                    </select>
                  </div>
                  <div className="col-span-3">
                    <label className="text-xs font-medium text-gray-700 block mb-1">Prezzo totale €</label>
                    <input
                      type="number"
                      value={item.unitPrice}
                      onChange={(e) => updateItem(item.id, { unitPrice: parseFloat(e.target.value) || 0, quantity: 1 })}
                      step="0.01"
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-brand-blue"
                    />
                  </div>
                  <div className="col-span-2 flex items-center justify-end">
                    <button
                      onClick={() => removeItem(item.id)}
                      className="text-red-500 hover:text-red-700 text-xl"
                      title="Rimuovi"
                    >
                      ×
                    </button>
                  </div>
                </div>
              </div>
            ))}
            <button
              onClick={() => addItem(category, 'tot')}
              className="w-full py-2 border-2 border-dashed border-gray-300 rounded-lg text-gray-600 hover:border-brand-blue hover:text-brand-blue transition-colors"
            >
              + Aggiungi struttura
            </button>
          </div>
        );

      case 'Inverter':
        return (
          <div className="space-y-3">
            {categoryItems.map((item) => (
              <div key={item.id} className="border border-gray-200 rounded-lg p-4 bg-gray-50">
                <div className="grid grid-cols-12 gap-3 items-end">
                  <div className="col-span-4">
                    <label className="text-xs font-medium text-gray-700 block mb-1">Marca e modello</label>
                    <input
                      type="text"
                      value={item.description}
                      onChange={(e) => updateItem(item.id, { description: e.target.value })}
                      placeholder="Es. SolarEdge SE10K"
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-brand-blue"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="text-xs font-medium text-gray-700 block mb-1">Potenza (kW)</label>
                    <input
                      type="number"
                      value={item.power || ''}
                      onChange={(e) => updateItem(item.id, { power: parseFloat(e.target.value) || 0 })}
                      placeholder="10"
                      step="0.1"
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-brand-blue"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="text-xs font-medium text-gray-700 block mb-1">Quantità</label>
                    <input
                      type="number"
                      value={item.quantity}
                      onChange={(e) => updateItem(item.id, { quantity: parseFloat(e.target.value) || 0 })}
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-brand-blue"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="text-xs font-medium text-gray-700 block mb-1">Prezzo €/pz</label>
                    <input
                      type="number"
                      value={item.unitPrice}
                      onChange={(e) => updateItem(item.id, { unitPrice: parseFloat(e.target.value) || 0 })}
                      step="0.01"
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-brand-blue"
                    />
                  </div>
                  <div className="col-span-2 flex items-center justify-between">
                    <div>
                      <span className="text-xs text-gray-600 block">Subtotale</span>
                      <span className="font-bold text-brand-blue">{formatCurrency(item.quantity * item.unitPrice)}</span>
                    </div>
                    <button
                      onClick={() => removeItem(item.id)}
                      className="text-red-500 hover:text-red-700 text-xl ml-2"
                      title="Rimuovi"
                    >
                      ×
                    </button>
                  </div>
                </div>
              </div>
            ))}
            <button
              onClick={() => addItem(category, 'pz')}
              className="w-full py-2 border-2 border-dashed border-gray-300 rounded-lg text-gray-600 hover:border-brand-blue hover:text-brand-blue transition-colors"
            >
              + Aggiungi inverter
            </button>
          </div>
        );

      case 'Ottimizzatori':
        return (
          <div className="space-y-3">
            <div className="text-xs text-gray-600 italic mb-2">Opzionale - per sistemi con ottimizzazione MLPE</div>
            {categoryItems.map((item) => (
              <div key={item.id} className="border border-gray-200 rounded-lg p-4 bg-gray-50">
                <div className="grid grid-cols-12 gap-3 items-end">
                  <div className="col-span-5">
                    <label className="text-xs font-medium text-gray-700 block mb-1">Marca e modello</label>
                    <input
                      type="text"
                      value={item.description}
                      onChange={(e) => updateItem(item.id, { description: e.target.value })}
                      placeholder="Es. SolarEdge P370"
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-brand-blue"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="text-xs font-medium text-gray-700 block mb-1">Numero</label>
                    <input
                      type="number"
                      value={item.quantity}
                      onChange={(e) => updateItem(item.id, { quantity: parseFloat(e.target.value) || 0 })}
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-brand-blue"
                    />
                  </div>
                  <div className="col-span-3">
                    <label className="text-xs font-medium text-gray-700 block mb-1">Prezzo €/pz</label>
                    <input
                      type="number"
                      value={item.unitPrice}
                      onChange={(e) => updateItem(item.id, { unitPrice: parseFloat(e.target.value) || 0 })}
                      step="0.01"
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-brand-blue"
                    />
                  </div>
                  <div className="col-span-2 flex items-center justify-between">
                    <div>
                      <span className="text-xs text-gray-600 block">Subtotale</span>
                      <span className="font-bold text-brand-blue">{formatCurrency(item.quantity * item.unitPrice)}</span>
                    </div>
                    <button
                      onClick={() => removeItem(item.id)}
                      className="text-red-500 hover:text-red-700 text-xl ml-2"
                      title="Rimuovi"
                    >
                      ×
                    </button>
                  </div>
                </div>
              </div>
            ))}
            <button
              onClick={() => addItem(category, 'pz')}
              className="w-full py-2 border-2 border-dashed border-gray-300 rounded-lg text-gray-600 hover:border-brand-blue hover:text-brand-blue transition-colors"
            >
              + Aggiungi ottimizzatore
            </button>
          </div>
        );

      case 'Batterie':
        return (
          <div className="space-y-3">
            <div className="text-xs text-gray-600 italic mb-2">Opzionale - per sistemi con accumulo</div>
            {categoryItems.map((item) => (
              <div key={item.id} className="border border-gray-200 rounded-lg p-4 bg-gray-50">
                <div className="grid grid-cols-12 gap-3 items-end">
                  <div className="col-span-4">
                    <label className="text-xs font-medium text-gray-700 block mb-1">Marca e modello</label>
                    <input
                      type="text"
                      value={item.description}
                      onChange={(e) => updateItem(item.id, { description: e.target.value })}
                      placeholder="Es. Tesla Powerwall"
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-brand-blue"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="text-xs font-medium text-gray-700 block mb-1">Capacità (kWh)</label>
                    <input
                      type="number"
                      value={item.power || ''}
                      onChange={(e) => updateItem(item.id, { power: parseFloat(e.target.value) || 0 })}
                      placeholder="13.5"
                      step="0.1"
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-brand-blue"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="text-xs font-medium text-gray-700 block mb-1">Quantità</label>
                    <input
                      type="number"
                      value={item.quantity}
                      onChange={(e) => updateItem(item.id, { quantity: parseFloat(e.target.value) || 0 })}
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-brand-blue"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="text-xs font-medium text-gray-700 block mb-1">Prezzo €/pz</label>
                    <input
                      type="number"
                      value={item.unitPrice}
                      onChange={(e) => updateItem(item.id, { unitPrice: parseFloat(e.target.value) || 0 })}
                      step="0.01"
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-brand-blue"
                    />
                  </div>
                  <div className="col-span-2 flex items-center justify-between">
                    <div>
                      <span className="text-xs text-gray-600 block">Subtotale</span>
                      <span className="font-bold text-brand-blue">{formatCurrency(item.quantity * item.unitPrice)}</span>
                    </div>
                    <button
                      onClick={() => removeItem(item.id)}
                      className="text-red-500 hover:text-red-700 text-xl ml-2"
                      title="Rimuovi"
                    >
                      ×
                    </button>
                  </div>
                </div>
              </div>
            ))}
            <button
              onClick={() => addItem(category, 'pz')}
              className="w-full py-2 border-2 border-dashed border-gray-300 rounded-lg text-gray-600 hover:border-brand-blue hover:text-brand-blue transition-colors"
            >
              + Aggiungi batteria
            </button>
          </div>
        );

      case 'Quadri e protezioni':
        return (
          <div className="space-y-3">
            {categoryItems.map((item) => (
              <div key={item.id} className="border border-gray-200 rounded-lg p-4 bg-gray-50">
                <div className="grid grid-cols-12 gap-3 items-end">
                  <div className="col-span-6">
                    <label className="text-xs font-medium text-gray-700 block mb-1">Componente</label>
                    <select
                      value={item.description}
                      onChange={(e) => updateItem(item.id, { description: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-brand-blue"
                    >
                      <option value="">Seleziona...</option>
                      <option value="Quadro DC completo">Quadro DC completo</option>
                      <option value="Quadro AC completo">Quadro AC completo</option>
                      <option value="Dispositivo SPI">Dispositivo SPI</option>
                      <option value="Interfaccia protezione">Interfaccia protezione</option>
                      <option value="Fusibili DC">Fusibili DC</option>
                      <option value="Interruttori magnetotermici">Interruttori magnetotermici</option>
                      <option value="Scaricatori di sovratensione">Scaricatori di sovratensione</option>
                      <option value="Sezionatore DC">Sezionatore DC</option>
                    </select>
                  </div>
                  <div className="col-span-4">
                    <label className="text-xs font-medium text-gray-700 block mb-1">Prezzo €</label>
                    <input
                      type="number"
                      value={item.unitPrice}
                      onChange={(e) => updateItem(item.id, { unitPrice: parseFloat(e.target.value) || 0, quantity: 1 })}
                      step="0.01"
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-brand-blue"
                    />
                  </div>
                  <div className="col-span-2 flex items-center justify-end">
                    <button
                      onClick={() => removeItem(item.id)}
                      className="text-red-500 hover:text-red-700 text-xl"
                      title="Rimuovi"
                    >
                      ×
                    </button>
                  </div>
                </div>
              </div>
            ))}
            <button
              onClick={() => addItem(category, 'tot')}
              className="w-full py-2 border-2 border-dashed border-gray-300 rounded-lg text-gray-600 hover:border-brand-blue hover:text-brand-blue transition-colors"
            >
              + Aggiungi componente
            </button>
          </div>
        );

      case 'Cablaggi e accessori':
        return (
          <div className="space-y-3">
            {categoryItems.map((item) => (
              <div key={item.id} className="border border-gray-200 rounded-lg p-4 bg-gray-50">
                <div className="grid grid-cols-12 gap-3 items-end">
                  <div className="col-span-6">
                    <label className="text-xs font-medium text-gray-700 block mb-1">Descrizione</label>
                    <select
                      value={item.description}
                      onChange={(e) => updateItem(item.id, { description: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-brand-blue"
                    >
                      <option value="">Seleziona...</option>
                      <option value="Cavi DC">Cavi DC</option>
                      <option value="Cavi AC">Cavi AC</option>
                      <option value="Connettori MC4">Connettori MC4</option>
                      <option value="Canaline">Canaline</option>
                      <option value="Tubazioni">Tubazioni</option>
                      <option value="Etichette">Etichette</option>
                      <option value="Morsettiere">Morsettiere</option>
                      <option value="Accessori vari">Accessori vari</option>
                    </select>
                  </div>
                  <div className="col-span-4">
                    <label className="text-xs font-medium text-gray-700 block mb-1">Prezzo complessivo €</label>
                    <input
                      type="number"
                      value={item.unitPrice}
                      onChange={(e) => updateItem(item.id, { unitPrice: parseFloat(e.target.value) || 0, quantity: 1 })}
                      step="0.01"
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-brand-blue"
                    />
                  </div>
                  <div className="col-span-2 flex items-center justify-end">
                    <button
                      onClick={() => removeItem(item.id)}
                      className="text-red-500 hover:text-red-700 text-xl"
                      title="Rimuovi"
                    >
                      ×
                    </button>
                  </div>
                </div>
              </div>
            ))}
            <button
              onClick={() => addItem(category, 'tot')}
              className="w-full py-2 border-2 border-dashed border-gray-300 rounded-lg text-gray-600 hover:border-brand-blue hover:text-brand-blue transition-colors"
            >
              + Aggiungi cablaggio/accessorio
            </button>
          </div>
        );

      case 'Monitoraggio':
        return (
          <div className="space-y-3">
            {categoryItems.map((item) => (
              <div key={item.id} className="border border-gray-200 rounded-lg p-4 bg-gray-50">
                <div className="grid grid-cols-12 gap-3 items-end">
                  <div className="col-span-6">
                    <label className="text-xs font-medium text-gray-700 block mb-1">Componente</label>
                    <select
                      value={item.description}
                      onChange={(e) => updateItem(item.id, { description: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-brand-blue"
                    >
                      <option value="">Seleziona...</option>
                      <option value="Datalogger">Datalogger</option>
                      <option value="Gateway">Gateway</option>
                      <option value="Misuratore di energia">Misuratore di energia</option>
                      <option value="Sensori">Sensori</option>
                      <option value="Sistema di monitoraggio completo">Sistema di monitoraggio completo</option>
                    </select>
                  </div>
                  <div className="col-span-4">
                    <label className="text-xs font-medium text-gray-700 block mb-1">Prezzo complessivo €</label>
                    <input
                      type="number"
                      value={item.unitPrice}
                      onChange={(e) => updateItem(item.id, { unitPrice: parseFloat(e.target.value) || 0, quantity: 1 })}
                      step="0.01"
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-brand-blue"
                    />
                  </div>
                  <div className="col-span-2 flex items-center justify-end">
                    <button
                      onClick={() => removeItem(item.id)}
                      className="text-red-500 hover:text-red-700 text-xl"
                      title="Rimuovi"
                    >
                      ×
                    </button>
                  </div>
                </div>
              </div>
            ))}
            <button
              onClick={() => addItem(category, 'tot')}
              className="w-full py-2 border-2 border-dashed border-gray-300 rounded-lg text-gray-600 hover:border-brand-blue hover:text-brand-blue transition-colors"
            >
              + Aggiungi sistema di monitoraggio
            </button>
          </div>
        );

      case 'Manodopera e servizi':
        return (
          <div className="space-y-3">
            {categoryItems.map((item) => (
              <div key={item.id} className="border border-gray-200 rounded-lg p-4 bg-gray-50">
                <div className="grid grid-cols-12 gap-3 items-end">
                  <div className="col-span-6">
                    <label className="text-xs font-medium text-gray-700 block mb-1">Servizio</label>
                    <select
                      value={item.description}
                      onChange={(e) => updateItem(item.id, { description: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-brand-blue"
                    >
                      <option value="">Seleziona...</option>
                      <option value="Installazione impianto">Installazione impianto</option>
                      <option value="Configurazione e collaudo">Configurazione e collaudo</option>
                      <option value="Pratiche GSE">Pratiche GSE</option>
                      <option value="Pratiche Enel">Pratiche Enel</option>
                      <option value="Pratiche Terna">Pratiche Terna</option>
                      <option value="Progettazione">Progettazione</option>
                      <option value="Documentazione tecnica">Documentazione tecnica</option>
                      <option value="Certificazioni">Certificazioni</option>
                    </select>
                  </div>
                  <div className="col-span-4">
                    <label className="text-xs font-medium text-gray-700 block mb-1">Prezzo €</label>
                    <input
                      type="number"
                      value={item.unitPrice}
                      onChange={(e) => updateItem(item.id, { unitPrice: parseFloat(e.target.value) || 0, quantity: 1 })}
                      step="0.01"
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-brand-blue"
                    />
                  </div>
                  <div className="col-span-2 flex items-center justify-end">
                    <button
                      onClick={() => removeItem(item.id)}
                      className="text-red-500 hover:text-red-700 text-xl"
                      title="Rimuovi"
                    >
                      ×
                    </button>
                  </div>
                </div>
              </div>
            ))}
            <button
              onClick={() => addItem(category, 'tot')}
              className="w-full py-2 border-2 border-dashed border-gray-300 rounded-lg text-gray-600 hover:border-brand-blue hover:text-brand-blue transition-colors"
            >
              + Aggiungi servizio
            </button>
          </div>
        );

      case 'Spese accessorie':
        return (
          <div className="space-y-3">
            {categoryItems.map((item) => (
              <div key={item.id} className="border border-gray-200 rounded-lg p-4 bg-gray-50">
                <div className="grid grid-cols-12 gap-3 items-end">
                  <div className="col-span-6">
                    <label className="text-xs font-medium text-gray-700 block mb-1">Descrizione</label>
                    <input
                      type="text"
                      value={item.description}
                      onChange={(e) => updateItem(item.id, { description: e.target.value })}
                      placeholder="Es. Trasporto, noleggio ponteggi, smaltimento..."
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-brand-blue"
                    />
                  </div>
                  <div className="col-span-4">
                    <label className="text-xs font-medium text-gray-700 block mb-1">Prezzo €</label>
                    <input
                      type="number"
                      value={item.unitPrice}
                      onChange={(e) => updateItem(item.id, { unitPrice: parseFloat(e.target.value) || 0, quantity: 1 })}
                      step="0.01"
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-brand-blue"
                    />
                  </div>
                  <div className="col-span-2 flex items-center justify-end">
                    <button
                      onClick={() => removeItem(item.id)}
                      className="text-red-500 hover:text-red-700 text-xl"
                      title="Rimuovi"
                    >
                      ×
                    </button>
                  </div>
                </div>
              </div>
            ))}
            <button
              onClick={() => addItem(category, 'tot')}
              className="w-full py-2 border-2 border-dashed border-gray-300 rounded-lg text-gray-600 hover:border-brand-blue hover:text-brand-blue transition-colors"
            >
              + Aggiungi spesa accessoria
            </button>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 shadow-sm sticky top-0 z-20">
        <div className="max-w-full px-6 py-4">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-gray-800">
              Configurazione Impianto Fotovoltaico
            </h2>
            <button
              onClick={onBack}
              className="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors"
            >
              ← Indietro
            </button>
          </div>
        </div>
      </div>

      {/* Main Layout: Sidebar + Content */}
      <div className="flex">
        {/* Left Sidebar - System Summary (Sticky) */}
        {(systemData || resultData) && (
          <div className="w-80 flex-shrink-0">
            <div className="sticky top-20 p-4">
              <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border-2 border-brand-blue rounded-lg p-5 shadow-lg">
                <h3 className="text-base font-bold text-brand-blue mb-4 flex items-center border-b border-brand-blue pb-2">
                  <span className="mr-2">📋</span>
                  Dati Sistema dall'Analisi
                </h3>
                <div className="space-y-3">
                  {systemData && (
                    <>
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
                          {systemData.hasOptimizers
                            ? <span className="text-green-600">✓ Sì</span>
                            : <span className="text-gray-500">✗ No</span>}
                        </div>
                      </div>
                    </>
                  )}
                </div>
                <div className="mt-4 pt-3 text-xs text-gray-600 italic border-t border-blue-200">
                  💡 Usa questi dati come riferimento per il preventivo
                </div>
                {systemData && systemData.plantCapex > 0 && Math.abs(calculateTotal() - systemData.plantCapex) > 1 && (
                  <div className="mt-3 p-2 bg-orange-50 border-l-4 border-orange-400 rounded">
                    <div className="flex items-start">
                      <span className="text-orange-600 font-semibold text-xs mr-1">⚠️</span>
                      <p className="text-xs text-orange-800">
                        <span className="font-semibold">Attenzione:</span> Costo diverso dall'analisi. Verrà richiesto aggiornamento al salvataggio.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Right Content Area */}
        <div className="flex-1 p-6">
          <div className="space-y-4">
          {CATEGORIES.map((category) => {
            const categoryTotal = calculateCategoryTotal(category);
            const isExpanded = expandedSections.has(category);

            const refMap: Record<string, React.RefObject<HTMLDivElement>> = {
              'Moduli fotovoltaici': moduliRef,
              'Strutture di montaggio': struttureRef,
              'Inverter': inverterRef,
              'Ottimizzatori': ottimizzatoriRef,
              'Batterie': batterieRef,
              'Quadri e protezioni': quadriRef,
              'Cablaggi e accessori': cablaggiRef,
              'Monitoraggio': monitoraggioRef,
              'Manodopera e servizi': manodoperaRef,
              'Spese accessorie': speseRef,
            };

            return (
              <div
                key={category}
                ref={refMap[category]}
                className={`bg-white border-2 rounded-lg transition-all ${
                  isCategoryComplete(category) ? 'border-green-500' :
                  activeSection === category ? 'border-yellow-400 shadow-lg' : 'border-gray-300'
                }`}
              >
                <div
                  className="flex items-center justify-between p-4 cursor-pointer hover:bg-gray-50"
                  onClick={() => toggleSection(category)}
                >
                  <div className="flex items-center space-x-3">
                    <span className="text-xl">{isExpanded ? '▼' : '▶'}</span>
                    <h3 className="text-lg font-semibold text-brand-blue">{category}</h3>
                    {isCategoryComplete(category) && (
                      <span className="text-green-600 text-lg">✓</span>
                    )}
                    {categoryTotal > 0 && (
                      <span className="text-sm font-bold text-green-600">
                        {formatCurrency(categoryTotal)}
                      </span>
                    )}
                  </div>
                </div>

                {isExpanded && (
                  <div className="p-4 pt-0 border-t border-gray-200">
                    {renderCategoryContent(category)}
                  </div>
                )}
              </div>
            );
          })}
        </div>

      <div className="bg-gradient-to-r from-blue-50 to-blue-100 border-2 border-brand-blue rounded-lg p-4 sticky bottom-0">
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-3">
          {CATEGORIES.map((category) => {
            const total = calculateCategoryTotal(category);
            if (total === 0) return null;
            return (
              <div key={category} className="flex justify-between items-center text-xs">
                <span className="text-gray-700">{category}:</span>
                <span className="font-semibold text-brand-blue">{formatCurrency(total)}</span>
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between mb-3 pt-3 border-t-2 border-brand-blue">
          <span className="text-lg font-bold text-gray-800">
            💰 TOTALE COMPLESSIVO:
          </span>
          <span className="text-2xl font-bold text-brand-blue">
            {formatCurrency(calculateTotal())}
          </span>
        </div>
        <div className="flex justify-end space-x-2">
          <button
            onClick={onBack}
            className="px-4 py-2 text-sm border border-gray-300 rounded-lg text-gray-700 bg-white hover:bg-gray-50 transition-colors"
          >
            ❌ Annulla modifiche
          </button>
          <button
            onClick={() => handleSave('quote')}
            className="px-4 py-2 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors shadow-md"
          >
            💾 Salva e Torna al Preventivo
          </button>
          <button
            onClick={() => handleSave('dashboard')}
            className="px-4 py-2 text-sm bg-brand-blue text-white rounded-lg hover:bg-blue-700 transition-colors shadow-md"
          >
            💾 Salva e Torna alla Dashboard
          </button>
        </div>
      </div>
        </div>
      </div>

      {/* Cost Mismatch Modal */}
      {showCostMismatchModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
            <div className="flex items-start mb-4">
              <div className="flex-shrink-0 w-12 h-12 rounded-full bg-orange-100 flex items-center justify-center mr-4">
                <span className="text-2xl">⚠️</span>
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-bold text-gray-900 mb-2">
                  Differenza di Costo Rilevata
                </h3>
                <div className="space-y-2 text-sm text-gray-700">
                  <p>
                    Il costo totale del preventivo ({formatCurrency(calculateTotal())}) è diverso dal costo nell'analisi tecnico-economica ({formatCurrency(systemData?.plantCapex || 0)}).
                  </p>
                  <p className="font-medium text-orange-700">
                    Vuoi aggiornare il costo nell'analisi tecnica con il nuovo importo?
                  </p>
                  <p className="text-xs text-gray-500 italic">
                    Se scegli "Sì", verrai riportato all'analisi dove dovrai rigenerare il report con i nuovi dati economici.
                  </p>
                </div>
              </div>
            </div>
            <div className="flex justify-end space-x-3 mt-6">
              <button
                onClick={handleContinueWithoutUpdate}
                className="px-4 py-2 text-sm border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
              >
                No, continua senza aggiornare
              </button>
              <button
                onClick={handleUpdateAnalysisCost}
                className="px-4 py-2 text-sm bg-brand-blue text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Sì, aggiorna l'analisi
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default InstallationDetails;
