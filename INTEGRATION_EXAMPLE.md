# Esempio di Integrazione - Sistema Preventivi Professionale

## Come Integrare i Nuovi Componenti

### 1. Importazione Componenti

```typescript
import QuoteEditorModal from './components/QuoteEditorModal';
import ProfessionalQuotePDF from './components/ProfessionalQuotePDF';
import AdvancedQuoteEditor from './components/AdvancedQuoteEditor';
import TermsEditor from './components/TermsEditor';
```

### 2. Nel Dashboard - Aprire Editor Preventivo

```typescript
// State
const [editingQuote, setEditingQuote] = useState<Quote | null>(null);
const [showQuoteEditor, setShowQuoteEditor] = useState(false);

// Handler per aprire editor
const handleOpenQuoteEditor = async (quoteId: string) => {
  const quote = await quotesService.getQuote(quoteId);
  if (quote) {
    setEditingQuote(quote);
    setShowQuoteEditor(true);
  }
};

// Handler per salvare modifiche
const handleQuoteUpdate = async (updates: Partial<Quote>) => {
  if (!editingQuote) return;

  try {
    await quotesService.updateQuote(editingQuote.id, updates);

    // Ricarica lista preventivi
    loadQuotes();
  } catch (error) {
    console.error('Error updating quote:', error);
    alert('Errore durante il salvataggio');
  }
};

// Nel render
{showQuoteEditor && editingQuote && (
  <QuoteEditorModal
    quote={editingQuote}
    onQuoteUpdate={handleQuoteUpdate}
    onClose={() => {
      setShowQuoteEditor(false);
      setEditingQuote(null);
    }}
  />
)}
```

### 3. Pulsante nella Lista Preventivi

```typescript
<button
  onClick={() => handleOpenQuoteEditor(quote.id)}
  className="px-3 py-1 bg-brand-blue text-white rounded hover:bg-blue-700"
>
  Modifica Preventivo
</button>
```

### 4. Generazione PDF Diretta

Se vuoi generare PDF senza passare per l'editor:

```typescript
const [showPDF, setShowPDF] = useState(false);
const [pdfQuote, setPdfQuote] = useState<Quote | null>(null);

const handleGeneratePDF = async (quoteId: string) => {
  const quote = await quotesService.getQuote(quoteId);
  if (quote) {
    setPdfQuote(quote);
    setShowPDF(true);
  }
};

// Nel render
{showPDF && pdfQuote && (
  <ProfessionalQuotePDF
    quote={pdfQuote}
    onClose={() => {
      setShowPDF(false);
      setPdfQuote(null);
    }}
  />
)}
```

### 5. Creare Nuovo Preventivo con Dati Iniziali

```typescript
const handleCreateQuoteWithDefaults = async () => {
  // Ottieni dati da analisi tecnica corrente
  const systemData = getCurrentSystemData();

  // Popola site_summary
  const siteSummary: SiteSummary = {
    pvSizeKwp: systemData.pvSize,
    inverterSizeKw: systemData.inverterSize,
    batteryKwh: systemData.batterySize,
    roofType: systemData.installationType === 'standard' ? 'Tetto a falde' : 'Integrato',
    address: systemData.installationAddress,
    city: systemData.location,
    province: extractProvince(systemData.location),
  };

  // Crea preventivo
  const newQuote = await quotesService.createQuote({
    title: 'Preventivo Impianto FV',
    customer_name: systemData.customer.name,
    input_data: systemData,
    result_data: calculationResults,
    quote_status: 'draft',
    validity_days: 30,
    issue_date: new Date().toISOString().split('T')[0],
    site_summary: siteSummary,
    show_site_summary: true,
    vat_rate: 22,
    global_discount_type: 'percentage',
    global_discount_value: 0,
    profit_margin_percentage: 0,
    installation_details: generateInstallationItems(systemData),
  });

  // Apri editor
  setEditingQuote(newQuote);
  setShowQuoteEditor(true);
};
```

### 6. Generare Righe Automaticamente dall'Analisi

```typescript
const generateInstallationItems = (systemData: ScenarioInput): InstallationItem[] => {
  const items: InstallationItem[] = [];
  let sortOrder = 0;

  // Moduli fotovoltaici
  if (systemData.pvSize > 0 && systemData.panelWattage > 0) {
    const numPanels = Math.ceil((systemData.pvSize * 1000) / systemData.panelWattage);
    items.push({
      id: `item-${Date.now()}-1`,
      category: 'Moduli fotovoltaici',
      description: `Modulo fotovoltaico ${systemData.panelWattage}W`,
      quantity: numPanels,
      unit: 'pz',
      unitPrice: 0, // Da compilare
      power: systemData.panelWattage,
      sortOrder: sortOrder++,
    });
  }

  // Inverter
  if (systemData.inverterSize > 0) {
    items.push({
      id: `item-${Date.now()}-2`,
      category: 'Inverter',
      description: `Inverter ${systemData.inverterSize}kW`,
      quantity: 1,
      unit: 'pz',
      unitPrice: 0, // Da compilare
      power: systemData.inverterSize,
      sortOrder: sortOrder++,
    });
  }

  // Ottimizzatori
  if (systemData.hasOptimizers && systemData.panelWattage > 0) {
    const numPanels = Math.ceil((systemData.pvSize * 1000) / systemData.panelWattage);
    items.push({
      id: `item-${Date.now()}-3`,
      category: 'Ottimizzatori',
      description: 'Ottimizzatore di potenza',
      quantity: numPanels,
      unit: 'pz',
      unitPrice: systemData.optimizerCostPerPanel || 0,
      sortOrder: sortOrder++,
    });
  }

  // Batterie
  if (systemData.hasBattery && systemData.batterySize > 0) {
    items.push({
      id: `item-${Date.now()}-4`,
      category: 'Batterie',
      description: `Sistema di accumulo ${systemData.batterySize}kWh`,
      quantity: 1,
      unit: 'pz',
      unitPrice: 0, // Da compilare
      power: systemData.batterySize,
      sortOrder: sortOrder++,
    });
  }

  // Strutture di montaggio
  items.push({
    id: `item-${Date.now()}-5`,
    category: 'Strutture di montaggio',
    description: systemData.installationType === 'standard' ? 'Struttura per tetto a falde' : 'Struttura integrata',
    quantity: 1,
    unit: 'lotto',
    unitPrice: 0, // Da compilare
    power: 'alluminio' as any,
    sortOrder: sortOrder++,
  });

  // Manodopera
  items.push({
    id: `item-${Date.now()}-6`,
    category: 'Manodopera e servizi',
    description: 'Installazione impianto completo',
    quantity: 1,
    unit: 'lotto',
    unitPrice: 0, // Da compilare
    sortOrder: sortOrder++,
  });

  items.push({
    id: `item-${Date.now()}-7`,
    category: 'Manodopera e servizi',
    description: 'Pratiche GSE e connessione rete',
    quantity: 1,
    unit: 'lotto',
    unitPrice: 0, // Da compilare
    sortOrder: sortOrder++,
  });

  return items;
};
```

### 7. Inizializzare Clausole Default

```typescript
import { DEFAULT_TERMS } from './components/TermsEditor';

// Nel createQuote
const newQuote = await quotesService.createQuote({
  // ... altri campi
  terms_and_conditions: DEFAULT_TERMS,
});
```

### 8. Aggiornare Preventivo quando Cambia Analisi

```typescript
const handleRecalculate = async () => {
  // Ricalcola risultati
  const newResults = calculateResults(inputData);

  // Se esiste preventivo collegato
  if (currentQuote) {
    const newTotal = calculateTotalFromItems(currentQuote.installation_details);
    const analysisTotal = inputData.plantCapex;

    // Mostra banner se differenza
    if (Math.abs(newTotal - analysisTotal) > 1) {
      setShowAlignmentBanner(true);
      setAnalysisChanges({
        oldTotal: newTotal,
        newTotal: analysisTotal,
      });
    }
  }
};

// Banner di allineamento
{showAlignmentBanner && (
  <div className="bg-orange-50 border-l-4 border-orange-400 p-4">
    <div className="flex items-center justify-between">
      <div>
        <p className="font-semibold text-orange-800">
          Sono cambiati i dati di configurazione
        </p>
        <p className="text-sm text-orange-700">
          Il costo dell'analisi è diverso dal preventivo
        </p>
      </div>
      <div className="flex space-x-2">
        <button
          onClick={handleAlignQuote}
          className="px-4 py-2 bg-orange-600 text-white rounded hover:bg-orange-700"
        >
          Allinea
        </button>
        <button
          onClick={() => setShowAlignmentBanner(false)}
          className="px-4 py-2 border border-gray-300 rounded hover:bg-gray-50"
        >
          Ignora
        </button>
      </div>
    </div>
  </div>
)}
```

### 9. Esportare Preventivo per Invio Email

```typescript
const exportQuoteForEmail = (quote: Quote) => {
  return {
    subject: `Preventivo ${quote.quote_number} - ${quote.customer_name}`,
    to: quote.input_data.customer.email,
    body: `
      Gentile ${quote.customer_name},

      In allegato il preventivo per l'impianto fotovoltaico richiesto.

      Numero preventivo: ${quote.quote_number}
      Importo totale: ${formatCurrency(quote.total_amount || 0)}
      Validità offerta: fino al ${formatDate(quote.expiry_date)}

      Resto a disposizione per chiarimenti.

      Cordiali saluti,
      ${userProfile.company_name || userProfile.full_name}
    `,
    attachmentUrl: generatePDFUrl(quote), // Implementare
  };
};
```

### 10. Hook Personalizzato per Gestione Preventivi

```typescript
import { useState, useCallback } from 'react';
import { Quote, quotesService } from '../services/quotesService';

export const useQuoteEditor = () => {
  const [editingQuote, setEditingQuote] = useState<Quote | null>(null);
  const [showEditor, setShowEditor] = useState(false);
  const [showPDF, setShowPDF] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const openEditor = useCallback(async (quoteId: string) => {
    try {
      setLoading(true);
      setError(null);
      const quote = await quotesService.getQuote(quoteId);
      if (quote) {
        setEditingQuote(quote);
        setShowEditor(true);
      }
    } catch (err) {
      setError('Errore nel caricamento del preventivo');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  const updateQuote = useCallback(async (updates: Partial<Quote>) => {
    if (!editingQuote) return;

    try {
      setLoading(true);
      setError(null);
      await quotesService.updateQuote(editingQuote.id, updates);
      setEditingQuote({ ...editingQuote, ...updates });
    } catch (err) {
      setError('Errore nel salvataggio del preventivo');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [editingQuote]);

  const closeEditor = useCallback(() => {
    setShowEditor(false);
    setEditingQuote(null);
  }, []);

  const openPDF = useCallback(() => {
    setShowPDF(true);
  }, []);

  const closePDF = useCallback(() => {
    setShowPDF(false);
  }, []);

  return {
    editingQuote,
    showEditor,
    showPDF,
    loading,
    error,
    openEditor,
    updateQuote,
    closeEditor,
    openPDF,
    closePDF,
  };
};

// Uso nell'App
const {
  editingQuote,
  showEditor,
  showPDF,
  openEditor,
  updateQuote,
  closeEditor,
  openPDF,
  closePDF
} = useQuoteEditor();
```

## Note Importanti

### Prestazioni
- I componenti sono ottimizzati per evitare re-render inutili
- I calcoli sono eseguiti solo quando necessario
- Il PDF è generato client-side per non sovraccaricare il server

### Sicurezza
- Tutti i dati sono validati lato client
- Le policy RLS di Supabase proteggono i dati lato server
- I preventivi sono visibili solo al proprietario

### UX
- Auto-save ogni modifica (opzionale, implementare debounce)
- Feedback visivo per ogni azione
- Validazione in tempo reale

### Compatibilità
- Funziona con tutti i browser moderni
- PDF compatibile con tutti i lettori standard
- Mobile-responsive (da testare su mobile)
