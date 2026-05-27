
import React, { useState, useCallback, useEffect, lazy, Suspense } from 'react';
import Header from './components/Header';
import MobileHeader from './components/MobileHeader';
import MobileBottomNav from './components/MobileBottomNav';
import MobileDrawer from './components/MobileDrawer';
import FAB from './components/FAB';
import PageNavigation from './components/PageNavigation';
import LoadingSpinner from './components/LoadingSpinner';
import ProjectTypeSelector from './components/ProjectTypeSelector';
import { useDeviceLayout } from './hooks/useDeviceLayout';
import { usePDFGeneration } from './hooks/usePDFGeneration';
import { useAutosave, suspendAutosave } from './hooks/useAutosave';
import Page1CustomerData from './components/pages/Page1CustomerData';
import Page2ConsumptionTariff from './components/pages/Page2ConsumptionTariff';
import Page3ArraySystem from './components/pages/Page3ArraySystem';
import Page4Battery from './components/pages/Page4Battery';
import Page5Economics from './components/pages/Page5Economics';
import Page6Results from './components/pages/Page6Results';
import LoginForm from './components/auth/LoginForm';
import RegisterForm from './components/auth/RegisterForm';
import UpdatePassword from './components/auth/UpdatePassword';
import CustomerForm from './components/CustomerForm';
import MobileViewToggle from './components/MobileViewToggle';

const PrintableReport = lazy(() => import('./components/PrintableReport'));
const PrintableReportCessione = lazy(() => import('./components/PrintableReportCessione'));
const PrintableQuote = lazy(() => import('./components/PrintableQuote'));
const ProfessionalQuotePDF = lazy(() => import('./components/ProfessionalQuotePDF'));
const UnifiedQuoteEditor = lazy(() => import('./components/UnifiedQuoteEditor'));
const Dashboard = lazy(() => import('./components/Dashboard'));
const CustomersDashboard = lazy(() => import('./components/CustomersDashboard'));
const DesignAssistView = lazy(() => import('./design_assist/ui/DesignAssistView').then(module => ({ default: module.DesignAssistView })));
const CERHome = lazy(() => import('./src/cer/pages/CERHome').then(module => ({ default: module.CERHome })));
const CERWizard = lazy(() => import('./src/cer/pages/CERWizard').then(module => ({ default: module.CERWizard })));
const CERDashboard = lazy(() => import('./src/cer/pages/CERDashboard').then(module => ({ default: module.CERDashboard })));
import { customersService } from './services/customersService';
import { calculateROI } from './services/calculationService';
import { calculateSpecificProduction } from './services/pvProductionService';
import { BASE_PROFILES } from './services/consumptionProfileService';
import { authService, supabase } from './services/authService';
import { quotesService, Quote } from './services/quotesService';
import type { ScenarioInput, CalculationResult, InstallationItem } from './types';
import InstallationDetails from './components/InstallationDetails';

type AppView = 'login' | 'register' | 'updatePassword' | 'customers' | 'customerForm' | 'analysis' | 'installation' | 'oldDashboard' | 'designAssist' | 'cerHome' | 'cerWizard' | 'cerDashboard';

// Default input data for a new project
const DEFAULT_INPUT_DATA: ScenarioInput = {
  // Customer
  customer: {
    name: '',
    address: '',
    city: '',
    zipCode: '',
    vatNumber: '',
    email: '',
    phone: '',
  },

  // Consumption and Profile
  annualConsumption: 4500,
  consumptionProfile: {
    type: 'residenziale',
    residentialSubtype: 'serale',
    hasHeatPump: false,
    hasWaterHeater: false,
    evCharging: 'none',
    shopSubtype: 'continuato',
    shopSaturdayOpen: true,
    shopSundayOpen: false,
    restaurantSubtype: 'pranzo_cena',
    industryShifts: 1,
    agriSubtype: 'diurno',
    customPercentages: BASE_PROFILES['personalizzato_default'],
  },

  // Pricing Model
  pricingModel: 'tiers',
  energyCostFlat: 0.28,
  energyCostF1: 0.30,
  energyCostF2: 0.28,
  energyCostF3: 0.25,
  packageKwh: 2500,
  packageCost: 900,
  extraKwhCost: 0.35,

  // PV System
  useMultipleArrays: false,
  pvArrays: [],
  pvSize: 6,
  inverterSize: 6,
  pvDegradation: 0.5,
  location: 'RM',
  installationAddress: '',
  latitude: null,
  longitude: null,
  tilt: 30,
  azimuth: 0,
  installationType: 'standard',
  shadingLosses: 5,
  useAdvancedShading: false,
  shadingObstacles: [],
  systemLosses: 14,
  useDetailedLosses: false,
  detailedLosses: {
    inverterEfficiency: 2,
    cableResistance: 1.5,
    moduleMismatch: 2,
    soiling: 3,
    temperatureLosses: 4,
    otherLosses: 1.5,
    useNOCT: false,
    noct: 40,
    thermalCoefficient: -0.4,
    averageAmbientTemp: 15
  },
  pvProduction: 0,
  hasOptimizers: false,
  optimizerCostPerPanel: 60,
  panelWattage: 400,

  // Battery
  hasBattery: true,
  batterySize: 10,
  batteryEfficiency: 90,

  // Financials & Bonus
  plantCapex: 14000,
  useAdvancedCosting: false,
  advancedCostItems: [],
  energySellPrice: 0.10,
  vatRate: 10,
  opexPercentage: 1,
  bonusType: 'nessuno',
  taxDeductionPercentage: 50,
  taxDeductionYears: 10,
  grantAmount: 0,

  // Advanced Financial Params
  usefulLife: 25,
  energyPriceGrowth: 2,
  opexInflation: 2,
  residualValuePercentage: 0,
  discountRate: 2,
  inverterReplacementYear: 12,
  inverterReplacementCost: 1500,
  batteryReplacementYear: 15,
  batteryReplacementCost: 5000,

  // Taxation
  customerType: 'persona_fisica',
  irpefBracket: 35,

  // CER
  isCerMember: false,
  cerIncentive: 0.11,
  sharedEnergyPercentage: 70,

  // Taxation for Energy Sold (Cessione Diretta)
  taxationClientType: 'persona_fisica',
  plantUsageType: 'residenziale',
  isAgrivoltaico: false,
  isGroundMountedPost2026: false,
};

const App: React.FC = () => {
  const { isMobile, isTablet, isDesktop } = useDeviceLayout();
  const [isInitializing, setIsInitializing] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [view, setView] = useState<AppView>(() => {
    const hash = window.location.hash;

    // Check if it's a password recovery link (hash contains recovery token)
    if (hash && (hash.includes('type=recovery') || hash.includes('access_token'))) {
      console.log('Recovery hash detected in URL');
      return 'updatePassword';
    }

    const saved = localStorage.getItem('appView');

    // If saved view is 'cer' or 'designAssist', redirect to 'customers'
    // (these views require additional state that isn't persisted)
    if (saved === 'cer' || saved === 'designAssist') {
      return 'customers';
    }

    return (saved as AppView) || 'login';
  });
  const [user, setUser] = useState<any>(null);
  const [currentQuoteId, setCurrentQuoteId] = useState<string | null>(() => {
    return localStorage.getItem('currentQuoteId') || null;
  });
  const [currentCustomerId, setCurrentCustomerId] = useState<string | null>(() => {
    return localStorage.getItem('currentCustomerId') || null;
  });
  const [showQuoteReport, setShowQuoteReport] = useState(false);
  const [currentQuoteForPrint, setCurrentQuoteForPrint] = useState<Quote | null>(null);
  const [showQuoteEditor, setShowQuoteEditor] = useState(false);
  const [editingQuote, setEditingQuote] = useState<Quote | null>(null);
  const [dashboardRefresh, setDashboardRefresh] = useState(0);
  const [designAssistQuote, setDesignAssistQuote] = useState<Quote | null>(null);
  const [currentCERProjectId, setCurrentCERProjectId] = useState<string | null>(null);
  const [editCERProjectId, setEditCERProjectId] = useState<string | null>(null);
  const [showProjectTypeSelector, setShowProjectTypeSelector] = useState(false);
  const [inputData, setInputData] = useState<ScenarioInput>(DEFAULT_INPUT_DATA);

  const [result, setResult] = useState<CalculationResult | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [showReport, setShowReport] = useState<boolean>(false);
  const [reportQuoteId, setReportQuoteId] = useState<string | null>(null);
  const [reportCustomerId, setReportCustomerId] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState<number>(() => {
    const saved = localStorage.getItem('currentPage');
    return saved ? parseInt(saved, 10) : 1;
  });
  const [installationDetails, setInstallationDetails] = useState<InstallationItem[]>([]);

  // Hook per gestione PDF
  const { checkPDF, handlePrint: handlePDFPrint } = usePDFGeneration();

  // Auto-save input data AND results when modified
  useAutosave({ inputData, result }, {
    delay: 3000,
    enabled: !!currentQuoteId && view === 'quote',
    onSave: async () => {
      if (currentQuoteId) {
        console.log('🔄 useAutosave attivato:', {
          quoteId: currentQuoteId,
          hasResult: !!result,
          resultKeys: result ? Object.keys(result) : [],
        });

        // Build smart payload: only include result_data if not null
        const payload: any = {
          input_data: inputData,
        };

        if (result) {
          payload.result_data = result;
          payload.status = 'completed' as const;
        }

        const savedQuote = await quotesService.updateQuote(currentQuoteId, payload);
        console.log('💾 useAutosave completato:', {
          quoteId: savedQuote.id,
          hasResultData: !!savedQuote.result_data,
          status: savedQuote.status,
          payloadIncludedResult: !!payload.result_data,
        });
      }
    },
  });

  const pageLabels = [
    'Dati Cliente',
    'Consumi e Tariffe',
    'Configurazione Impianto',
    'Sistema di Accumulo',
    'Parametri Economici',
    'Calcolo e Report',
  ];

  useEffect(() => {
    console.log('🔍 Origin:', window.location.origin);

    const hash = window.location.hash;

    // Check for password recovery hash
    if (hash && (hash.includes('type=recovery') || hash.includes('access_token'))) {
      console.log('Password recovery hash detected');
      setView('updatePassword');
      return;
    }

    // Background session check (non-blocking)
    supabase.auth.getSession()
      .then(({ data, error }) => {
        if (error) {
          console.warn('⚠️ Session check error:', error);
          return;
        }

        console.log('✅ Session:', data.session ? 'logged in' : 'no session');

        if (data.session) {
          setUser(data.session.user);
          authService.trackUserAccess().catch(() => {});

          const savedView = localStorage.getItem('appView') as AppView;
          if (savedView && savedView !== 'login' && savedView !== 'register') {
            setView(savedView);
          } else {
            setView('customers');
          }
        }
      })
      .catch(error => {
        console.warn('⚠️ Session check failed:', error);
      });

    const { data: authListener } = authService.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN') {
        setUser(session?.user || null);
        authService.trackUserAccess();
        const savedView = localStorage.getItem('appView') as AppView;
        if (!savedView || savedView === 'login' || savedView === 'register') {
          setView('customers');
        }
      } else if (event === 'SIGNED_OUT') {
        setUser(null);
        setView('login');
        localStorage.removeItem('appView');
        localStorage.removeItem('currentPage');
        localStorage.removeItem('currentQuoteId');
        localStorage.removeItem('currentCustomerId');
      } else if (event === 'PASSWORD_RECOVERY') {
        console.log('PASSWORD_RECOVERY event detected');
        setView('updatePassword');
      }
    });

    return () => {
      authListener?.subscription?.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (result && view === 'analysis') {
      setResult(null);
      setShowReport(false);
    }
  }, [inputData]);

  // Save view to localStorage
  useEffect(() => {
    localStorage.setItem('appView', view);
  }, [view]);

  // Save currentPage to localStorage
  useEffect(() => {
    localStorage.setItem('currentPage', currentPage.toString());
  }, [currentPage]);

  // Save currentQuoteId to localStorage
  useEffect(() => {
    if (currentQuoteId) {
      localStorage.setItem('currentQuoteId', currentQuoteId);
    } else {
      localStorage.removeItem('currentQuoteId');
    }
  }, [currentQuoteId]);

  // Save currentCustomerId to localStorage
  useEffect(() => {
    if (currentCustomerId) {
      localStorage.setItem('currentCustomerId', currentCustomerId);
    } else {
      localStorage.removeItem('currentCustomerId');
    }
  }, [currentCustomerId]);

  // Auto-save when navigating between pages in analysis view
  useEffect(() => {
    if (view === 'analysis' && currentCustomerId && inputData.customer.name) {
      const autoSave = async () => {
        try {
          const quoteData: any = {
            title: `Preventivo ${inputData.customer.name}`,
            customer_name: inputData.customer.name,
            customer_id: currentCustomerId,
            input_data: inputData,
            result_data: result,
            status: result ? 'completed' as const : 'draft' as const,
            installation_details: installationDetails,
          };

          if (currentQuoteId) {
            await quotesService.updateQuote(currentQuoteId, quoteData);
          } else {
            const newQuote = await quotesService.createQuote(quoteData);
            setCurrentQuoteId(newQuote.id);
          }
        } catch (error) {
          console.error('Auto-save failed:', error);
        }
      };

      const timeoutId = setTimeout(autoSave, 2000);
      return () => clearTimeout(timeoutId);
    }
  }, [view, currentPage, inputData, result, installationDetails, currentCustomerId, currentQuoteId]);

  const checkAuth = async () => {
    console.log('🔐 Checking authentication...');
    try {
      // Add timeout to prevent infinite loading
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Auth timeout')), 10000)
      );

      const currentUser = await Promise.race([
        authService.getCurrentUser(),
        timeoutPromise
      ]);

      console.log('✅ Auth check result:', currentUser ? 'User found' : 'No user');

      if (currentUser) {
        setUser(currentUser);

        // Track user access (non-blocking)
        authService.trackUserAccess().catch(err =>
          console.warn('Track access failed:', err)
        );

        const savedView = localStorage.getItem('appView') as AppView;

        if (!savedView || savedView === 'login' || savedView === 'register') {
          setView('customers');
        } else {
          setView(savedView);

          // Se è salvata una view 'analysis' e c'è un quoteId, ricarica i dati
          if (savedView === 'analysis' && currentQuoteId) {
            try {
              const quote = await quotesService.getById(currentQuoteId);
              if (quote) {
                setInputData(quote.input_data);
                setResult(quote.result_data);
                setInstallationDetails(quote.installation_details || []);
              }
            } catch (error) {
              console.error('Error loading saved quote:', error);
            }
          }
        }
      } else {
        console.log('📝 No user, showing login');
        localStorage.removeItem('appView');
        localStorage.removeItem('currentPage');
        localStorage.removeItem('currentQuoteId');
        localStorage.removeItem('currentCustomerId');
        setView('login');
      }
    } catch (error) {
      console.error('❌ Auth check failed:', error);
      // Fallback to login view
      setView('login');
      setUser(null);
    }
  };

  const handleCreateNew = () => {
    if (isMobile) {
      alert('📱 Funzione non disponibile su smartphone.\n\nPer creare analisi, utilizza un tablet o computer.');
      return;
    }
    setShowProjectTypeSelector(true);
  };

  const handleProjectTypeSelected = (projectType: 'ritiro' | 'cessione' | 'cer') => {
    if (projectType === 'cer') {
      setShowProjectTypeSelector(false);
      setEditCERProjectId(null); // Nuovo progetto, non modifica
      setView('cerWizard');
      return;
    }

    // Save project type temporarily to localStorage
    localStorage.setItem('pendingProjectType', projectType);

    // Clear old data
    localStorage.removeItem('currentQuoteId');
    localStorage.removeItem('currentCustomerId');
    localStorage.removeItem('currentPage');

    setCurrentQuoteId(null);
    setResult(null);
    setInstallationDetails([]);

    // Go to customer form first
    setView('customerForm');
  };

  const handleLoadQuote = (quote: Quote) => {
    console.log('🔵 handleLoadQuote CHIAMATO!', {
      isMobile,
      quoteId: quote.id,
      hasResultData: !!quote.result_data,
    });

    if (isMobile) {
      alert('📱 Funzione non disponibile su smartphone.\n\nPer modificare analisi, utilizza un tablet o computer.');
      return;
    }
    console.log('📂 Caricamento progetto dal database:', {
      quoteId: quote.id,
      customerId: quote.customer_id,
      hasInputData: !!quote.input_data,
      hasResultData: !!quote.result_data,
      resultDataKeys: quote.result_data ? Object.keys(quote.result_data) : [],
      status: quote.status,
    });
    setCurrentQuoteId(quote.id);
    setCurrentCustomerId(quote.customer_id);
    setInputData(quote.input_data);
    setResult(quote.result_data);
    setInstallationDetails(quote.installation_details || []);
    setCurrentPage(1);
    setView('quote');
    console.log('✅ Progetto caricato in memoria React state:', {
      hasResult: !!quote.result_data,
      resultKeys: quote.result_data ? Object.keys(quote.result_data).slice(0, 5) : [],
    });
  };

  const handleOpenDesignAssist = (quote: Quote) => {
    setDesignAssistQuote(quote);
    setView('designAssist');
  };

  const handleCloseDesignAssist = () => {
    setDesignAssistQuote(null);
    setView('customers');
  };

  const handleSaveQuote = async () => {
    try {
      if (!inputData.customer.name) {
        alert('Inserisci almeno il nome del cliente prima di salvare');
        return;
      }

      // For updates, we don't need to check currentCustomerId
      // For new quotes, we need it
      if (!currentQuoteId && !currentCustomerId) {
        alert('Errore: cliente non selezionato');
        return;
      }

      const quoteData: any = {
        title: `Preventivo ${inputData.customer.name}`,
        customer_name: inputData.customer.name,
        input_data: inputData,
        installation_details: installationDetails,
      };

      // CRITICAL: Only include result_data if it's not null
      // Smart update will handle the rest (preserving DB value if null)
      if (result) {
        quoteData.result_data = result;
        quoteData.status = 'completed' as const;
      }

      // Only include customer_id if we're creating a new quote or if it's explicitly set
      if (currentCustomerId) {
        quoteData.customer_id = currentCustomerId;
      }

      console.log('💾 Salvataggio manuale in corso...', {
        quoteId: currentQuoteId,
        customerId: currentCustomerId,
        hasResult: !!result,
        includesResultData: !!quoteData.result_data,
        status: quoteData.status,
      });

      // Suspend autosave during manual save to prevent race conditions
      suspendAutosave(3000);

      if (currentQuoteId) {
        const savedQuote = await quotesService.updateQuote(currentQuoteId, quoteData);
        console.log('✅ Analisi aggiornata con successo!', {
          quoteId: savedQuote.id,
          hasResultData: !!savedQuote.result_data,
        });
        alert('Analisi aggiornata con successo!');
      } else {
        const newQuote = await quotesService.createQuote(quoteData);
        setCurrentQuoteId(newQuote.id);
        console.log('✅ Nuova analisi creata!', {
          quoteId: newQuote.id,
          hasResultData: !!newQuote.result_data,
        });
        alert('Analisi salvata con successo!');
      }
    } catch (error) {
      console.error('❌ Errore durante il salvataggio:', error);
      alert('Errore durante il salvataggio dell\'analisi');
    }
  };

  const handleBackToDashboard = () => {
    // Clear localStorage when going back to dashboard
    localStorage.removeItem('currentQuoteId');
    localStorage.removeItem('currentCustomerId');
    localStorage.removeItem('currentPage');

    // Reset all state
    setView('customers');
    setCurrentQuoteId(null);
    setCurrentCustomerId(null);
    setResult(null);
    setInputData({
      customer: { name: '', address: '', phone: '', email: '' },
      location: '',
      latitude: 0,
      longitude: 0,
      annualConsumption: 3500,
      monthlyConsumption: [292, 292, 292, 292, 292, 292, 292, 292, 292, 292, 292, 292],
      hourlyProfile: Array(24).fill(0),
      useCustomProfile: false,
      tariffType: 'single',
      singleRate: 0.25,
      peakRate: 0.28,
      offPeakRate: 0.18,
      f1Hours: 0,
      f2Hours: 0,
      f3Hours: 0,
      gasConsumption: 1000,
      gasPricePerSmc: 1.00,
      pvSize: 6,
      panelWattage: 450,
      tilt: 30,
      azimuth: 0,
      installationType: 'optimal',
      shadingLosses: 0,
      systemLosses: 14,
      hasOptimizers: false,
      optimizerCostPerPanel: 80,
      useAdvancedShading: false,
      shadingObstacles: [],
      useDetailedLosses: false,
      detailedLosses: {
        dcWiring: 1.5,
        inverterEfficiency: 2.0,
        acWiring: 0.5,
        transformerLosses: 0,
        soiling: 2.0,
        moduleMismatch: 1.0,
        temperatureLosses: 5.0,
        ageingLosses: 0.5,
        otherLosses: 1.5,
        lightInducedDegradation: 1.5,
        useNOCT: false,
        noct: 45,
        thermalCoefficient: -0.35,
        averageAmbientTemp: 15,
      },
      pvArrays: [],
      batteryCapacity: 0,
      batteryEfficiency: 90,
      plantCapex: 7500,
      batteryCostPerKWh: 800,
      opexPercentage: 1.5,
      annualOpex: 0,
      utilizzoSSP: false,
      includeIncentives: true,
      ritiroAlIntero: false,
      discountRate: 3,
      analysisYears: 25,
      electricityPriceIncrease: 2,
      incentiveDuration: 20,
      degradationRate: 0.5,
      batteryReplacementYear: 15,
      batteryReplacementCost: 5000,
      customerType: 'persona_fisica',
      irpefBracket: 35,
      isCerMember: false,
      cerIncentive: 0.11,
      sharedEnergyPercentage: 70,
      pvProduction: 0,
    });
    setInstallationDetails([]);
    setCurrentPage(1);
  };


  const handleCalculate = useCallback(async () => {
    // Validate that location data is present
    if (!inputData.latitude || !inputData.longitude) {
      alert('⚠️ Posizione mancante!\n\nPer calcolare l\'analisi è necessario specificare la posizione geografica del cliente.\n\nVai alla Pagina 1 (Dati Cliente) e seleziona l\'indirizzo sulla mappa o inserisci manualmente le coordinate.');
      return;
    }

    setIsLoading(true);

    try {
      let production: number;
      let avgTemp: number;

      // Check if using multiple arrays configuration
      if (inputData.pvArrays.length > 0) {
        // Calculate weighted average production from arrays (already calculated with losses=0)
        const totalPower = inputData.pvArrays.reduce((sum, arr) => sum + arr.pvSize, 0);
        const weightedProduction = inputData.pvArrays.reduce((sum, arr) =>
          sum + (arr.pvProduction * arr.pvSize), 0) / totalPower;

        // Get average temperature from first array calculation
        // For simplicity, use the location-based temperature
        avgTemp = inputData.latitude
          ? (await calculateSpecificProduction({
              location: inputData.location,
              latitude: inputData.latitude,
              longitude: inputData.longitude,
              tilt: inputData.pvArrays[0].tilt,
              azimuth: inputData.pvArrays[0].azimuth,
              installationType: inputData.pvArrays[0].installationType,
              shadingLosses: 0,
              systemLosses: 0,
              hasOptimizers: false,
              useAdvancedShading: false,
              shadingObstacles: [],
              useDetailedLosses: false,
              detailedLosses: inputData.detailedLosses,
            }) as any).avgTemp || 15
          : 15;

        // Apply global losses to the weighted average production
        const effectiveSystemLosses = inputData.useDetailedLosses
          ? inputData.detailedLosses.inverterEfficiency +
            inputData.detailedLosses.cableResistance +
            inputData.detailedLosses.moduleMismatch +
            inputData.detailedLosses.soiling +
            inputData.detailedLosses.temperatureLosses +
            inputData.detailedLosses.otherLosses
          : inputData.systemLosses;

        let effectiveShadingLosses = inputData.shadingLosses;

        if (inputData.hasOptimizers) {
          const OPTIMIZER_MITIGATION_FACTOR = 0.70;
          effectiveShadingLosses = inputData.shadingLosses * (1 - OPTIMIZER_MITIGATION_FACTOR);
        }

        production = weightedProduction * (1 - (effectiveSystemLosses / 100)) * (1 - (effectiveShadingLosses / 100));
      } else {
        // Single array configuration - use original logic
        const productionResult = await calculateSpecificProduction({
          location: inputData.location,
          latitude: inputData.latitude,
          longitude: inputData.longitude,
          tilt: inputData.tilt,
          azimuth: inputData.azimuth,
          installationType: inputData.installationType,
          shadingLosses: inputData.shadingLosses,
          systemLosses: inputData.systemLosses,
          hasOptimizers: inputData.hasOptimizers,
          useAdvancedShading: inputData.useAdvancedShading,
          shadingObstacles: inputData.shadingObstacles,
          useDetailedLosses: inputData.useDetailedLosses,
          detailedLosses: inputData.detailedLosses,
        });

        production = typeof productionResult === 'number' ? productionResult : productionResult.production;
        avgTemp = typeof productionResult === 'number' ? 15 : productionResult.avgTemp;
      }

      const baseCapex = inputData.plantCapex;
      let optimizerCapex = 0;

      const updatedDetailedLosses = { ...inputData.detailedLosses, averageAmbientTemp: avgTemp };

      if (inputData.detailedLosses.useNOCT) {
        const irradiance = 800;
        const cellTemp = avgTemp + ((inputData.detailedLosses.noct - 20) * (irradiance / 800));
        const tempDiff = cellTemp - 25;
        updatedDetailedLosses.temperatureLosses = Math.abs(tempDiff * (inputData.detailedLosses.thermalCoefficient / 100));
      }

      const inputsForCalc = { ...inputData, pvProduction: production, detailedLosses: updatedDetailedLosses };

      if (inputsForCalc.hasOptimizers && inputsForCalc.panelWattage > 0) {
          const numberOfPanels = Math.ceil((inputsForCalc.pvSize * 1000) / inputsForCalc.panelWattage);
          optimizerCapex = numberOfPanels * inputsForCalc.optimizerCostPerPanel;
          inputsForCalc.plantCapex = baseCapex + optimizerCapex;
      }

      const calculationResult = calculateROI(inputsForCalc);

      // Add detailed capex to the result for reporting
      calculationResult.financials.baseCapex = baseCapex;
      calculationResult.financials.optimizerCapex = optimizerCapex;

      // CRITICAL: Suspend autosave BEFORE updating state and database
      // This prevents race condition where autosave might save with old result
      suspendAutosave(4000);

      // Auto-save results to database if we have a current quote
      if (currentQuoteId) {
        try {
          console.log('💾 Salvataggio atomico calcolo in corso...', {
            quoteId: currentQuoteId,
            hasInputData: !!inputData,
            hasResultData: !!calculationResult,
          });

          // ATOMIC UPDATE: Save input_data + result_data + status together
          const savedQuote = await quotesService.updateQuote(currentQuoteId, {
            input_data: inputData,
            result_data: calculationResult,
            status: 'completed',
          });

          console.log('✅ Calcolo salvato atomicamente nel database', {
            quoteId: savedQuote.id,
            hasResultData: !!savedQuote.result_data,
          });

          // Update React state AFTER successful DB save
          setResult(calculationResult);

        } catch (saveError) {
          console.error('❌ Errore nel salvataggio calcolo:', saveError);
          alert('Errore nel salvataggio dei risultati. Riprova.');
        }
      } else {
        console.warn('⚠️ Nessun currentQuoteId presente, salvataggio saltato');
        setResult(calculationResult);
      }
    } catch (error) {
      console.error("Calculation failed:", error);
      alert('Errore durante il calcolo. Verifica i parametri inseriti.');
    } finally {
      setIsLoading(false);
    }
  }, [inputData, currentQuoteId]);
  
  const handleGenerateReport = () => {
      if (result) {
          setShowReport(true);
      }
  };

  const handleInputChange = (updates: Partial<ScenarioInput>) => {
    setInputData(prev => ({ ...prev, ...updates }));
  };

  const handleNextPage = () => {
    if (currentPage < pageLabels.length) {
      setCurrentPage(prev => prev + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handlePreviousPage = () => {
    if (currentPage > 1) {
      setCurrentPage(prev => prev - 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const canProceedFromPage = (page: number): boolean => {
    switch (page) {
      case 1:
        return inputData.customer.name.trim().length > 0;
      case 2:
        return inputData.annualConsumption > 0;
      case 3:
        return inputData.pvSize > 0;
      default:
        return true;
    }
  };

  const renderPage = () => {
    switch (currentPage) {
      case 1:
        return <Page1CustomerData inputData={inputData} onChange={handleInputChange} />;
      case 2:
        return <Page2ConsumptionTariff inputData={inputData} onChange={handleInputChange} />;
      case 3:
        return <Page3ArraySystem inputData={inputData} onChange={handleInputChange} />;
      case 4:
        return <Page4Battery inputData={inputData} onChange={handleInputChange} />;
      case 5:
        return <Page5Economics inputData={inputData} onChange={handleInputChange} />;
      case 6:
        return (
          <Page6Results
            inputs={inputData}
            result={result}
            isLoading={isLoading}
            onCalculate={handleCalculate}
            onGenerateReport={handleGenerateReport}
          />
        );
      default:
        return null;
    }
  };

  console.log('🔍 Current view:', view);
  console.log('🔍 Current CER Project ID:', currentCERProjectId);

  if (view === 'login') {
    console.log('🔐 Rendering login view');
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-blue-100 flex items-center justify-center p-4">
        <LoginForm
          onSuccess={() => setView('customers')}
          onSwitchToRegister={() => setView('register')}
        />
      </div>
    );
  }

  if (view === 'register') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-blue-100 flex items-center justify-center p-4">
        <RegisterForm
          onSuccess={() => setView('login')}
          onSwitchToLogin={() => setView('login')}
        />
      </div>
    );
  }

  if (view === 'updatePassword') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-blue-100 flex items-center justify-center p-4">
        <UpdatePassword
          onSuccess={() => setView('login')}
          onCancel={() => setView('login')}
        />
      </div>
    );
  }

  if (view === 'customers') {
    return (
      <>
        <CustomersDashboard
          refreshTrigger={dashboardRefresh}
          onCreateNew={handleCreateNew}
          onOpenCER={(projectId) => {
            setCurrentCERProjectId(projectId);
            setView('cerDashboard');
          }}
          onEditCER={(projectId) => {
            setEditCERProjectId(projectId);
            setView('cerWizard');
          }}
          onOpenDesignAssist={handleOpenDesignAssist}
          onOpenAnalysis={async (customerId) => {
            if (isMobile) {
              alert('📱 Funzione non disponibile su smartphone.\n\nPer creare o modificare analisi e preventivi, utilizza un tablet o computer.');
              return;
            }

            setCurrentCustomerId(customerId);
            const customer = await customersService.getById(customerId);
            if (customer) {
              const quotes = await customersService.getCustomerQuotes(customerId);

              // Se esiste già un'analisi (draft o completed), caricala
              const existingQuote = quotes.find(q => q.status === 'draft' || q.status === 'completed');

              if (existingQuote) {
                setCurrentQuoteId(existingQuote.id);
                setInputData(existingQuote.input_data);
                setResult(existingQuote.result_data);
                setInstallationDetails(existingQuote.installation_details || []);
                setCurrentPage(1);
              } else {
                // Altrimenti crea una nuova analisi con valori di default
                setInputData({
                  ...DEFAULT_INPUT_DATA,
                  customer: {
                    name: customer.name,
                    email: customer.email || '',
                    phone: customer.phone || '',
                    vatNumber: customer.vat_number || '',
                    address: customer.address || '',
                    city: customer.city || '',
                    zipCode: customer.postal_code || '',
                  },
                });
                setCurrentQuoteId(null);
                setResult(null);
                setInstallationDetails([]);
                setCurrentPage(1);
              }
            }
            setView('analysis');
          }}
          onOpenQuote={async (customerId) => {
            if (isMobile) {
              alert('📱 Funzione non disponibile su smartphone.\n\nPer gestire preventivi, utilizza un tablet o computer.');
              return;
            }
            setCurrentCustomerId(customerId);
            const customer = await customersService.getById(customerId);
            if (customer) {
              const quotes = await customersService.getCustomerQuotes(customerId);
              if (quotes.length > 0) {
                setEditingQuote(quotes[0]);
                setShowQuoteEditor(true);
              } else {
                alert('Nessun preventivo trovato per questo cliente. Crea prima un\'analisi tecnico-economica.');
              }
            }
          }}
          onPrintAnalysis={async (quote) => {
            if (!quote.result_data) {
              alert('Questo preventivo non ha ancora un report generato.');
              return;
            }

            // Su mobile, controlla se esiste un PDF pre-generato
            if (isMobile) {
              const pdfCheck = await checkPDF(quote.id, 'analysis');

              if (!pdfCheck.exists) {
                alert('PDF non disponibile. Genera prima l\'analisi da desktop.');
                return;
              }

              // Scarica il PDF
              await handlePDFPrint({
                type: 'analysis',
                customerId: quote.customer_id,
                quoteId: quote.id,
              });
            } else {
              // Desktop: mostra il report per la stampa e genera PDF
              setResult(quote.result_data);
              setReportQuoteId(quote.id);
              setReportCustomerId(quote.customer_id);
              setShowReport(true);
            }
          }}
          onPrintQuote={async (quote) => {
            // Su mobile, controlla se esiste un PDF pre-generato
            if (isMobile) {
              const pdfCheck = await checkPDF(quote.id, 'quote');

              if (!pdfCheck.exists) {
                alert('PDF non disponibile. Genera prima il preventivo da desktop.');
                return;
              }

              // Scarica il PDF
              await handlePDFPrint({
                type: 'quote',
                customerId: quote.customer_id,
                quoteId: quote.id,
              });
            } else {
              // Desktop: mostra il preventivo per la stampa
              setCurrentQuoteForPrint(quote);
              setShowQuoteReport(true);
            }
          }}
          onEditQuote={(quote) => {
            setEditingQuote(quote);
            setShowQuoteEditor(true);
          }}
        />
        {showReport && result && (
          inputData.projectType === 'cessione' ? (
            <PrintableReportCessione
              result={result}
              quoteId={reportQuoteId || undefined}
              customerId={reportCustomerId || undefined}
              onClose={() => {
                setShowReport(false);
                setReportQuoteId(null);
                setReportCustomerId(null);
              }}
            />
          ) : (
            <PrintableReport
              result={result}
              quoteId={reportQuoteId || undefined}
              customerId={reportCustomerId || undefined}
              onClose={() => {
                setShowReport(false);
                setReportQuoteId(null);
                setReportCustomerId(null);
              }}
            />
          )
        )}
        {showQuoteReport && currentQuoteForPrint && (
          <ProfessionalQuotePDF
            quote={currentQuoteForPrint}
            onClose={() => {
              setShowQuoteReport(false);
              setCurrentQuoteForPrint(null);
            }}
          />
        )}
        {showQuoteEditor && editingQuote && (
          <UnifiedQuoteEditor
            quote={editingQuote}
            onQuoteUpdate={async (updates) => {
              if (editingQuote) {
                await quotesService.updateQuote(editingQuote.id, updates);
                setEditingQuote({ ...editingQuote, ...updates });
              }
            }}
            onClose={() => {
              setShowQuoteEditor(false);
              setEditingQuote(null);
              setDashboardRefresh(prev => prev + 1);
            }}
            onGeneratePDF={() => {
              setShowQuoteEditor(false);
              setCurrentQuoteForPrint(editingQuote);
              setShowQuoteReport(true);
            }}
            analysisPrice={editingQuote.input_data?.plantCapex}
            analysisVatRate={editingQuote.input_data?.vatRate || 22}
            onAnalysisPriceUpdate={(newPrice) => {
              if (editingQuote.input_data) {
                const updatedInputData = { ...editingQuote.input_data, plantCapex: newPrice };
                quotesService.updateQuote(editingQuote.id, { input_data: updatedInputData });
                setEditingQuote({ ...editingQuote, input_data: updatedInputData });
              }
            }}
            onAnalysisVatRateUpdate={(newVatRate) => {
              if (editingQuote.input_data) {
                const updatedInputData = { ...editingQuote.input_data, vatRate: newVatRate };
                quotesService.updateQuote(editingQuote.id, { input_data: updatedInputData });
                setEditingQuote({ ...editingQuote, input_data: updatedInputData });
              }
            }}
          />
        )}

        <ProjectTypeSelector
          isOpen={showProjectTypeSelector}
          onClose={() => setShowProjectTypeSelector(false)}
          onSelect={handleProjectTypeSelected}
          showCER={import.meta.env.VITE_CER_ENABLED === 'true'}
        />
      </>
    );
  }

  if (view === 'customerForm') {
    return (
      <CustomerForm
        onSave={async (customerId) => {
          setCurrentCustomerId(customerId);

          // Check if there's a pending project type
          const pendingProjectType = localStorage.getItem('pendingProjectType') as 'ritiro' | 'cessione' | null;

          if (pendingProjectType) {
            // Load customer data
            const customer = await customersService.getById(customerId);
            if (customer) {
              // Create initial input data with project type
              const initialInputData = {
                ...DEFAULT_INPUT_DATA,
                customer: {
                  name: customer.name,
                  email: customer.email || '',
                  phone: customer.phone || '',
                  vatNumber: customer.vat_number || '',
                  address: customer.address || '',
                  city: customer.city || '',
                  zipCode: customer.postal_code || '',
                },
                projectType: pendingProjectType,
                salePricePerKwh: pendingProjectType === 'cessione' ? 0.10 : undefined,
                incentivePerKwh: pendingProjectType === 'cessione' ? 0 : undefined,
              };

              // Create a new quote with the project type
              const quoteData = {
                title: `Preventivo ${customer.name}`,
                customer_name: customer.name,
                customer_id: customerId,
                input_data: initialInputData,
                status: 'draft' as const,
              };
              const newQuote = await quotesService.createQuote(quoteData);
              console.log('Created quote with project type:', pendingProjectType, newQuote.id);
            }

            // Clear pending project type
            localStorage.removeItem('pendingProjectType');
          }

          // Always return to customers dashboard
          setView('customers');
        }}
        onCancel={() => {
          localStorage.removeItem('pendingProjectType');
          setView('customers');
        }}
      />
    );
  }

  if (view === 'oldDashboard') {
    return (
      <>
        <Dashboard
          refreshTrigger={dashboardRefresh}
          onCreateNew={handleCreateNew}
          onLoadQuote={handleLoadQuote}
          onOpenInstallation={(quote) => {
            if (isMobile) {
              alert('📱 Funzione non disponibile su smartphone.\n\nPer modificare preventivi, utilizza un tablet o computer.');
              return;
            }
            setEditingQuote(quote);
            setShowQuoteEditor(true);
          }}
          onOpenReport={(quote) => {
            console.log('onOpenReport chiamato', quote);
            console.log('result_data:', quote.result_data);
            if (quote.result_data) {
              setResult(quote.result_data);
              setShowReport(true);
            } else {
              alert('Questo preventivo non ha ancora un report generato. Apri il preventivo e completa il calcolo prima di generare il report.');
            }
          }}
          onPrintQuote={(quote) => {
            console.log('onPrintQuote chiamato', quote);
            setCurrentQuoteForPrint(quote);
            setShowQuoteReport(true);
          }}
          onEditQuote={(quote) => {
            setEditingQuote(quote);
            setShowQuoteEditor(true);
          }}
          onOpenDesignAssist={handleOpenDesignAssist}
        />
        {showReport && result && (
          inputData.projectType === 'cessione' ? (
            <PrintableReportCessione
              result={result}
              quoteId={reportQuoteId || undefined}
              customerId={reportCustomerId || undefined}
              onClose={() => {
                setShowReport(false);
                setReportQuoteId(null);
                setReportCustomerId(null);
              }}
            />
          ) : (
            <PrintableReport
              result={result}
              quoteId={reportQuoteId || undefined}
              customerId={reportCustomerId || undefined}
              onClose={() => {
                setShowReport(false);
                setReportQuoteId(null);
                setReportCustomerId(null);
              }}
            />
          )
        )}
        {showQuoteReport && currentQuoteForPrint && (
          <ProfessionalQuotePDF
            quote={currentQuoteForPrint}
            onClose={() => {
              setShowQuoteReport(false);
              setCurrentQuoteForPrint(null);
            }}
          />
        )}
        {showQuoteEditor && editingQuote && (
          <UnifiedQuoteEditor
            quote={editingQuote}
            onQuoteUpdate={async (updates) => {
              if (editingQuote) {
                await quotesService.updateQuote(editingQuote.id, updates);
                setEditingQuote({ ...editingQuote, ...updates });
              }
            }}
            onClose={() => {
              setShowQuoteEditor(false);
              setEditingQuote(null);
              setDashboardRefresh(prev => prev + 1);
            }}
            onGeneratePDF={() => {
              setShowQuoteEditor(false);
              setCurrentQuoteForPrint(editingQuote);
              setShowQuoteReport(true);
            }}
            analysisPrice={editingQuote.input_data?.plantCapex}
            analysisVatRate={editingQuote.input_data?.vatRate || 22}
            onAnalysisPriceUpdate={(newPrice) => {
              if (editingQuote.input_data) {
                const updatedInputData = { ...editingQuote.input_data, plantCapex: newPrice };
                quotesService.updateQuote(editingQuote.id, { input_data: updatedInputData });
                setEditingQuote({ ...editingQuote, input_data: updatedInputData });
              }
            }}
            onAnalysisVatRateUpdate={(newVatRate) => {
              if (editingQuote.input_data) {
                const updatedInputData = { ...editingQuote.input_data, vatRate: newVatRate };
                quotesService.updateQuote(editingQuote.id, { input_data: updatedInputData });
                setEditingQuote({ ...editingQuote, input_data: updatedInputData });
              }
            }}
          />
        )}
      </>
    );
  }

  if (view === 'installation') {
    if (isMobile) {
      setView('customers');
      alert('📱 Funzione non disponibile su smartphone.\n\nPer gestire preventivi, utilizza un tablet o computer.');
      return null;
    }
    return (
      <>
        <div className="min-h-screen bg-light-gray font-sans">
          <Header user={user} />
          <InstallationDetails
            items={installationDetails}
            onItemsChange={async (items) => {
              setInstallationDetails(items);
              if (currentQuoteId) {
                await quotesService.updateQuote(currentQuoteId, {
                  installation_details: items,
                });
              }
            }}
            onSaveTotal={async (total) => {
              setInputData(prev => ({ ...prev, plantCapex: total }));
              if (currentQuoteId) {
                await quotesService.updateQuote(currentQuoteId, {
                  installation_details: installationDetails,
                  scenario_input: { ...inputData, plantCapex: total },
                });
              }
            }}
            onBack={() => setView('customers')}
            onSaveAndGoToQuote={() => setView('analysis')}
            onSaveAndGoToDashboard={() => setView('customers')}
            systemData={inputData}
            resultData={result}
          />
        </div>
        {showReport && result && (
          inputData.projectType === 'cessione' ? (
            <PrintableReportCessione
              result={result}
              quoteId={reportQuoteId || undefined}
              customerId={reportCustomerId || undefined}
              onClose={() => {
                setShowReport(false);
                setReportQuoteId(null);
                setReportCustomerId(null);
              }}
            />
          ) : (
            <PrintableReport
              result={result}
              quoteId={reportQuoteId || undefined}
              customerId={reportCustomerId || undefined}
              onClose={() => {
                setShowReport(false);
                setReportQuoteId(null);
                setReportCustomerId(null);
              }}
            />
          )
        )}
      </>
    );
  }

  if (view === 'analysis') {
    if (isMobile) {
      setView('customers');
      alert('📱 Funzione non disponibile su smartphone.\n\nPer creare o modificare analisi, utilizza un tablet o computer.');
      return null;
    }
    const navItems = [
      {
        id: '1',
        label: 'Cliente',
        icon: <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>,
      },
      {
        id: '2',
        label: 'Consumi',
        icon: <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>,
      },
      {
        id: '3',
        label: 'Impianto',
        icon: <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" /></svg>,
      },
      {
        id: '4',
        label: 'Batteria',
        icon: <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" /></svg>,
      },
      {
        id: '5',
        label: 'Economia',
        icon: <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>,
      },
      {
        id: '6',
        label: 'Risultati',
        icon: <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 00 2-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>,
      },
    ];

    return (
      <>
        <div className="min-h-screen bg-light-gray font-sans">
          {isMobile ? (
            <>
              <MobileHeader
                user={user}
                title={pageLabels[currentPage - 1]}
                onMenuClick={() => setShowMobileMenu(true)}
              />
              <div className="mobile-content">
                {renderPage()}
              </div>
              <MobileBottomNav
                currentView={currentPage.toString()}
                onNavigate={(page) => handlePageChange(parseInt(page))}
                items={navItems}
              />
              <MobileDrawer
                isOpen={showMobileMenu}
                onClose={() => setShowMobileMenu(false)}
                position="left"
              >
                <div className="mt-12">
                  <button
                    onClick={handleBackToDashboard}
                    className="w-full text-left px-4 py-3 hover:bg-gray-100 rounded-lg flex items-center gap-3"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
                    <span>Torna ai Progetti</span>
                  </button>
                  <button
                    onClick={() => {
                      handleSaveQuote();
                      setShowMobileMenu(false);
                    }}
                    className="w-full text-left px-4 py-3 mt-2 bg-brand-green text-white rounded-lg flex items-center gap-3"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" /></svg>
                    <span>{currentQuoteId ? 'Salva Modifiche' : 'Salva Analisi'}</span>
                  </button>
                </div>
              </MobileDrawer>
              {currentPage < pageLabels.length && (
                <FAB
                  icon={<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>}
                  label="Pagina Successiva"
                  onClick={handleNextPage}
                  disabled={!canProceedFromPage(currentPage)}
                />
              )}
            </>
          ) : (
            <>
              <div className="bg-white border-b border-gray-200 shadow-sm">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
                  <div className="flex items-center justify-between">
                    <button
                      onClick={handleBackToDashboard}
                      className="text-gray-600 hover:text-gray-800 flex items-center space-x-2"
                    >
                      <span>←</span>
                      <span>Torna ai Progetti</span>
                    </button>
                    <button
                      onClick={handleSaveQuote}
                      className="bg-brand-green text-white px-6 py-2 rounded-lg font-medium hover:bg-green-700 transition-colors"
                    >
                      {currentQuoteId ? 'Salva Modifiche' : 'Salva Analisi'}
                    </button>
                  </div>
                </div>
              </div>
              <Header user={user} />
              <main className="container mx-auto py-8">
                <div className="bg-white rounded-lg shadow-md">
                  {renderPage()}
                  <PageNavigation
                    currentPage={currentPage}
                    totalPages={pageLabels.length}
                    onNext={handleNextPage}
                    onPrevious={handlePreviousPage}
                    onPageChange={handlePageChange}
                    pageLabels={pageLabels}
                    canProceed={canProceedFromPage(currentPage)}
                  />
                </div>
              </main>
            </>
          )}
          {showReport && result && (
          inputData.projectType === 'cessione' ? (
            <PrintableReportCessione
              result={result}
              quoteId={reportQuoteId || undefined}
              customerId={reportCustomerId || undefined}
              onClose={() => {
                setShowReport(false);
                setReportQuoteId(null);
                setReportCustomerId(null);
              }}
            />
          ) : (
            <PrintableReport
              result={result}
              quoteId={reportQuoteId || undefined}
              customerId={reportCustomerId || undefined}
              onClose={() => {
                setShowReport(false);
                setReportQuoteId(null);
                setReportCustomerId(null);
              }}
            />
          )
        )}
        </div>
      {showQuoteEditor && editingQuote && (
        <UnifiedQuoteEditor
          quote={editingQuote}
          onQuoteUpdate={async (updates) => {
            if (editingQuote) {
              await quotesService.updateQuote(editingQuote.id, updates);
              setEditingQuote({ ...editingQuote, ...updates });
            }
          }}
          onClose={() => {
            setShowQuoteEditor(false);
            setEditingQuote(null);
            setDashboardRefresh(prev => prev + 1);
          }}
          onGeneratePDF={() => {
            setShowQuoteEditor(false);
            setCurrentQuoteForPrint(editingQuote);
            setShowQuoteReport(true);
          }}
          analysisPrice={inputData.plantCapex}
          analysisVatRate={inputData.vatRate || 22}
          onAnalysisPriceUpdate={(newPrice) => {
            setInputData({ ...inputData, plantCapex: newPrice });
          }}
          onAnalysisVatRateUpdate={(newVatRate) => {
            setInputData({ ...inputData, vatRate: newVatRate });
          }}
        />
      )}
      {showQuoteReport && currentQuoteForPrint && (
        <ProfessionalQuotePDF
          quote={currentQuoteForPrint}
          onClose={() => {
            setShowQuoteReport(false);
            setCurrentQuoteForPrint(null);
          }}
        />
      )}
      </>
    );
  }

  if (view === 'designAssist' && designAssistQuote) {
    return (
      <Suspense fallback={<LoadingSpinner />}>
        <DesignAssistView
          quote={designAssistQuote}
          onClose={handleCloseDesignAssist}
        />
      </Suspense>
    );
  }

  if (view === 'cerHome') {
    return (
      <div className="min-h-screen bg-light-gray font-sans">
        <Header user={user} />
        <Suspense fallback={<LoadingSpinner />}>
          <CERHome
            onNavigateToWizard={(editProjectId) => {
              setEditCERProjectId(editProjectId || null);
              setView('cerWizard');
            }}
            onNavigateToDashboard={(projectId) => {
              setCurrentCERProjectId(projectId);
              setView('cerDashboard');
            }}
            onNavigateBack={() => setView('customers')}
          />
        </Suspense>
      </div>
    );
  }

  if (view === 'cerWizard') {
    return (
      <div className="min-h-screen bg-light-gray font-sans">
        <Header user={user} />
        <Suspense fallback={<LoadingSpinner />}>
          <CERWizard
            editProjectId={editCERProjectId || undefined}
            onNavigateToDashboard={(projectId) => {
              setEditCERProjectId(null);
              setCurrentCERProjectId(projectId);
              setDashboardRefresh(Date.now());
              setView('cerDashboard');
            }}
            onNavigateToHome={() => {
              setEditCERProjectId(null);
              setDashboardRefresh(Date.now());
              setView('customers');
            }}
          />
        </Suspense>
      </div>
    );
  }

  if (view === 'cerDashboard') {
    // If no project ID is set, redirect to customers
    if (!currentCERProjectId) {
      setView('customers');
      return null;
    }

    return (
      <>
        <div className="min-h-screen bg-light-gray font-sans">
          <Header user={user} />
          <Suspense fallback={<LoadingSpinner />}>
            <CERDashboard
              projectId={currentCERProjectId}
              onNavigateToHome={() => setView('cerHome')}
              onNavigateToEdit={(projectId) => {
                setEditCERProjectId(projectId);
                setView('cerWizard');
              }}
            />
          </Suspense>
        </div>

        <ProjectTypeSelector
          isOpen={showProjectTypeSelector}
          onClose={() => setShowProjectTypeSelector(false)}
          onSelect={handleProjectTypeSelected}
          showCER={import.meta.env.VITE_CER_ENABLED === 'true'}
        />
      </>
    );
  }

  return (
    <>
      <MobileViewToggle />
      <ProjectTypeSelector
        isOpen={showProjectTypeSelector}
        onClose={() => setShowProjectTypeSelector(false)}
        onSelect={handleProjectTypeSelected}
      />
    </>
  );
};

export default App;