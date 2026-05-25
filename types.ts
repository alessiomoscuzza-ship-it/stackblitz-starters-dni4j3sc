export type PricingModel = 'flat' | 'tiers' | 'package';
export type ConsumptionProfileType = 'residenziale' | 'ufficio' | 'negozi' | 'ristorazione' | 'industria' | 'agricolo' | 'personalizzato';
export type BonusType = 'detrazione' | 'fondo_perduto' | 'nessuno';
export type CustomerType = 'persona_fisica' | 'persona_giuridica';
export type IrpefBracket = 23 | 35 | 43;
export type TaxationClientType = 'persona_fisica' | 'persona_giuridica' | 'impresa_agricola';
export type PlantUsageType = 'residenziale' | 'commerciale' | 'agricolo' | 'agrivoltaico' | 'comunita_energetica' | 'industriale';

export interface PVArray {
  id: string;
  name: string;
  pvSize: number;
  tilt: number;
  azimuth: number;
  installationType: 'standard' | 'integrato';
  pvProduction: number;
}

export interface DetailedSystemLosses {
  inverterEfficiency: number;
  cableResistance: number;
  moduleMismatch: number;
  soiling: number;
  temperatureLosses: number;
  otherLosses: number;
  useNOCT: boolean;
  noct: number;
  thermalCoefficient: number;
  averageAmbientTemp: number;
}

export interface CustomerData {
  name: string;
  address: string;
  city: string;
  zipCode: string;
  vatNumber: string;
  email: string;
  phone: string;
}

export interface InstallationItem {
  id: string;
  category: string;
  description: string;
  quantity: number;
  unit: 'pz' | 'm' | 'h' | 'kW' | 'kWh' | 'lotto';
  unitPrice: number;
  sku?: string;
  lineDiscount?: number;
  lineNotes?: string;
  locked?: boolean;
  power?: number;
  sortOrder?: number;
  isSection?: boolean;
}

export interface ConsumptionProfileDetails {
  type: ConsumptionProfileType;

  // Residenziale
  residentialSubtype: 'serale' | 'diurno' | 'distribuito';
  hasHeatPump: boolean;
  hasWaterHeater: boolean;
  evCharging: 'none' | 'day' | 'night';

  // Negozi
  shopSubtype: 'continuato' | 'spezzato';
  shopSaturdayOpen: boolean;
  shopSundayOpen: boolean;

  // Ristorazione
  restaurantSubtype: 'colazione' | 'pranzo' | 'cena' | 'colazione_pranzo' | 'pranzo_cena' | 'tutti';

  // Industria
  industryShifts: 1 | 2 | 3;

  // Agricolo
  agriSubtype: 'diurno' | 'continuo';

  // Personalizzato
  customPercentages: number[];
}


export interface ScenarioInput {
  // Customer
  customer: CustomerData;

  // Consumption
  annualConsumption: number;
  consumptionProfile: ConsumptionProfileDetails;

  // Pricing Model
  pricingModel: PricingModel;
  // -- Flat
  energyCostFlat: number; // €/kWh
  // -- Tiers (fasce)
  energyCostF1: number; // €/kWh
  energyCostF2: number; // €/kWh
  energyCostF3: number; // €/kWh
  // -- Package
  packageKwh: number; // kWh/anno
  packageCost: number; // €/anno
  extraKwhCost: number; // €/kWh

  // PV System
  useMultipleArrays: boolean;
  pvArrays: PVArray[];
  pvSize: number;
  inverterSize: number; // Potenza nominale inverter in kW
  pvProduction: number; // kWh/kWp/year - Now calculated
  pvDegradation: number; // % per year
  location: string; // Province code, e.g., 'RM'
  installationAddress: string;
  latitude: number | null;
  longitude: number | null;
  tilt: number;
  azimuth: number;
  installationType: 'standard' | 'integrato';
  shadingLosses: number;
  useAdvancedShading: boolean;
  shadingObstacles: import('./services/shadingService').ShadingObstacle[];
  shadingMapData?: {
    drawnObstacles: Array<{
      id: string;
      latlngs: [number, number][];
      obstacleHeight: number;
      name: string;
    }>;
    pvSystem: {
      latlngs: [number, number][];
      center: [number, number];
    } | null;
    pvSystems?: Array<{
      id: string;
      latlngs: [number, number][];
      center: [number, number];
    }>;
  };
  systemLosses: number; // % - inverter, cables, dirt, mismatching etc.
  useDetailedLosses: boolean;
  detailedLosses: DetailedSystemLosses;
  hasOptimizers: boolean;
  optimizerCostPerPanel: number;
  panelWattage: number;


  // Battery System
  hasBattery: boolean;
  batterySize: number; // kWh
  batteryEfficiency: number; // %

  // Financial
  projectType?: 'ritiro' | 'cessione'; // Tipo progetto (default: 'ritiro' per retrocompatibilità)
  plantCapex: number; // € - Costo totale impianto, IVA esclusa
  useAdvancedCosting: boolean;
  advancedCostItems: Array<{
    id: string;
    category: string;
    description: string;
    quantity: number;
    unit: 'pz' | 'm' | 'h';
    unitPrice: number;
  }>;
  energySellPrice: number; // €/kWh (prezzo ritiro dedicato)
  salePricePerKwh?: number; // €/kWh (prezzo vendita per cessione diretta)
  incentivePerKwh?: number; // €/kWh (incentivo per cessione diretta)
  vatRate: number; // %
  opexPercentage: number; // % of plantCapex per year
  
  // Bonus
  bonusType: BonusType;
  taxDeductionPercentage: number; // %
  taxDeductionYears: number;
  grantAmount: number; // €

  // Advanced Financial Params
  usefulLife: number; // years
  energyPriceGrowth: number; // % per year
  opexInflation: number; // % per year
  residualValuePercentage: number; // % of initial CAPEX
  discountRate: number; // % for NPV
  inverterReplacementYear: number;
  inverterReplacementCost: number;
  batteryReplacementYear: number;
  batteryReplacementCost: number;

  // Taxation
  customerType: CustomerType; // Persona fisica o giuridica
  irpefBracket: IrpefBracket; // Scaglione IRPEF (solo per persone fisiche)


  // CER
  isCerMember: boolean;
  cerIncentive: number; // €/kWh
  sharedEnergyPercentage: number; // % of injected energy

  // Taxation for Energy Sold (Cessione Diretta)
  taxationClientType?: TaxationClientType; // Tipologia cliente per tassazione
  plantUsageType?: PlantUsageType; // Uso dell'impianto
  isAgrivoltaico?: boolean; // Impianto agrivoltaico
  isGroundMountedPost2026?: boolean; // Impianto a terra dopo 2026
}

export interface EnergyFlows {
  pvGeneration: number;
  totalPvGeneration: number; // Alias for pvGeneration (total annual generation)
  directSelfConsumption: number;
  fromBatteryToLoad: number;
  gridInjection: number;
  gridWithdrawal: number;
  totalLoad: number;
}

export interface KPIs {
  selfSufficiency: number; // Quota fabbisno coperta da FV+batteria
  selfConsumption: number; // Quota produzione autoconsumata
}

export interface TaxationResult {
  regimeFiscale: string; // Es: "Reddito Agrario", "IRES 24%", "Forfettario 25%"
  baseImponibile: number; // Base imponibile annua (€)
  aliquota: number; // Aliquota applicata (%)
  imposteAnnue: number; // Totale imposte stimate (€/anno)
  quotaNonTassata?: number; // Quota non tassata per agrivoltaico (kWh)
  quotaTassata?: number; // Quota tassata (kWh)
  note?: string; // Note aggiuntive
}

export interface Financials {
  totalCapex: number;
  capexWithVat: number;
  netInvestment: number; // L'esborso iniziale effettivo
  annualSavings: number; // Risparmio primo anno
  annualRevenue: number; // Ricavi primo anno (già al netto delle tasse)
  annualOpex: number; // Opex primo anno
  annualProfit: number; // Utile primo anno
  paybackPeriod: number | null;
  annualCashFlow: number[];
  npv: number;
  irr: number | null;
  totalProfit: number;
  baseCapex?: number;
  optimizerCapex?: number;
  grossRevenueFromSale?: number; // Ricavo lordo da vendita energia
  taxOnEnergySold?: number; // Tasse pagate sull'energia venduta
  netRevenueFromSale?: number; // Ricavo netto da vendita energia
  taxationDetails?: TaxationResult; // Dettagli tassazione energia venduta
  incentiveRevenue?: number; // Incentivi aggiuntivi (cessione diretta)
}

export interface SiteSummary {
  pvSizeKwp: number;
  inverterSizeKw: number;
  batteryKwh: number;
  roofType: string;
  address: string;
  city: string;
  province: string;
  altitude?: number;
  coordinates?: { lat: number; lng: number };
}

export interface TermsClause {
  id: string;
  title: string;
  content: string;
  enabled: boolean;
  sortOrder: number;
}

export interface QuoteAttachment {
  id: string;
  name: string;
  url: string;
  type: string;
}

export interface CalculationResult {
  inputs: ScenarioInput;
  energyFlows: EnergyFlows;
  kpis: KPIs;
  financials: Financials;
}