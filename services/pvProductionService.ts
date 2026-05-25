import type { ScenarioInput } from '../types';
import { SOLAR_GENERATION_PROFILE } from './consumptionProfileService';
import { calculateDetailedShading, combineArrayShadingLosses } from './shadingService';
import { getYearlyProduction } from './pvgisService';
import { getTemperatureForLocation, getTemperatureForCoordinates } from './temperatureData';


export interface ProvinceData {
  code: string;
  name: string;
  latitude: number;
  specificProduction: number;
  macroArea: 'Nord' | 'Centro' | 'Sud';
}

// % of annual production per month. Sum = 1.0
export const MONTHLY_PRODUCTION_DISTRIBUTION = [0.040, 0.055, 0.085, 0.105, 0.120, 0.125, 0.130, 0.115, 0.090, 0.065, 0.040, 0.030];
// Days in month for a non-leap year
export const DAYS_IN_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];


export const PROVINCES: ProvinceData[] = [
  { code: 'AG', name: 'Agrigento', latitude: 37.31, specificProduction: 1850, macroArea: 'Sud' },
  { code: 'AL', name: 'Alessandria', latitude: 44.91, specificProduction: 1500, macroArea: 'Nord' },
  { code: 'AN', name: 'Ancona', latitude: 43.61, specificProduction: 1650, macroArea: 'Centro' },
  { code: 'AO', name: 'Aosta', latitude: 45.73, specificProduction: 1550, macroArea: 'Nord' },
  { code: 'AR', name: 'Arezzo', latitude: 43.46, specificProduction: 1650, macroArea: 'Centro' },
  { code: 'AP', name: 'Ascoli Piceno', latitude: 42.85, specificProduction: 1680, macroArea: 'Centro' },
  { code: 'AT', name: 'Asti', latitude: 44.90, specificProduction: 1500, macroArea: 'Nord' },
  { code: 'AV', name: 'Avellino', latitude: 40.91, specificProduction: 1750, macroArea: 'Sud' },
  { code: 'BA', name: 'Bari', latitude: 41.12, specificProduction: 1800, macroArea: 'Sud' },
  { code: 'BT', name: 'Barletta-Andria-Trani', latitude: 41.22, specificProduction: 1800, macroArea: 'Sud' },
  { code: 'BL', name: 'Belluno', latitude: 46.14, specificProduction: 1450, macroArea: 'Nord' },
  { code: 'BN', name: 'Benevento', latitude: 41.13, specificProduction: 1750, macroArea: 'Sud' },
  { code: 'BG', name: 'Bergamo', latitude: 45.69, specificProduction: 1520, macroArea: 'Nord' },
  { code: 'BI', name: 'Biella', latitude: 45.56, specificProduction: 1500, macroArea: 'Nord' },
  { code: 'BO', name: 'Bologna', latitude: 44.49, specificProduction: 1580, macroArea: 'Nord' },
  { code: 'BZ', name: 'Bolzano', latitude: 46.49, specificProduction: 1500, macroArea: 'Nord' },
  { code: 'BS', name: 'Brescia', latitude: 45.54, specificProduction: 1520, macroArea: 'Nord' },
  { code: 'BR', name: 'Brindisi', latitude: 40.63, specificProduction: 1820, macroArea: 'Sud' },
  { code: 'CA', name: 'Cagliari', latitude: 39.22, specificProduction: 1850, macroArea: 'Sud' },
  { code: 'CL', name: 'Caltanissetta', latitude: 37.49, specificProduction: 1850, macroArea: 'Sud' },
  { code: 'CB', name: 'Campobasso', latitude: 41.56, specificProduction: 1700, macroArea: 'Sud' },
  { code: 'CI', name: 'Carbonia-Iglesias', latitude: 39.16, specificProduction: 1850, macroArea: 'Sud' },
  { code: 'CE', name: 'Caserta', latitude: 41.07, specificProduction: 1780, macroArea: 'Sud' },
  { code: 'CT', name: 'Catania', latitude: 37.50, specificProduction: 1850, macroArea: 'Sud' },
  { code: 'CZ', name: 'Catanzaro', latitude: 38.90, specificProduction: 1800, macroArea: 'Sud' },
  { code: 'CH', name: 'Chieti', latitude: 42.35, specificProduction: 1680, macroArea: 'Centro' },
  { code: 'CO', name: 'Como', latitude: 45.81, specificProduction: 1500, macroArea: 'Nord' },
  { code: 'CS', name: 'Cosenza', latitude: 39.30, specificProduction: 1800, macroArea: 'Sud' },
  { code: 'CR', name: 'Cremona', latitude: 45.13, specificProduction: 1520, macroArea: 'Nord' },
  { code: 'KR', name: 'Crotone', latitude: 39.08, specificProduction: 1820, macroArea: 'Sud' },
  { code: 'CN', name: 'Cuneo', latitude: 44.39, specificProduction: 1530, macroArea: 'Nord' },
  { code: 'EN', name: 'Enna', latitude: 37.56, specificProduction: 1850, macroArea: 'Sud' },
  { code: 'FM', name: 'Fermo', latitude: 43.16, specificProduction: 1680, macroArea: 'Centro' },
  { code: 'FE', name: 'Ferrara', latitude: 44.83, specificProduction: 1550, macroArea: 'Nord' },
  { code: 'FI', name: 'Firenze', latitude: 43.77, specificProduction: 1650, macroArea: 'Centro' },
  { code: 'FG', name: 'Foggia', latitude: 41.46, specificProduction: 1800, macroArea: 'Sud' },
  { code: 'FC', name: 'Forlì-Cesena', latitude: 44.22, specificProduction: 1600, macroArea: 'Centro' },
  { code: 'FR', name: 'Frosinone', latitude: 41.63, specificProduction: 1720, macroArea: 'Centro' },
  { code: 'GE', name: 'Genova', latitude: 44.40, specificProduction: 1550, macroArea: 'Nord' },
  { code: 'GO', name: 'Gorizia', latitude: 45.94, specificProduction: 1500, macroArea: 'Nord' },
  { code: 'GR', name: 'Grosseto', latitude: 42.76, specificProduction: 1700, macroArea: 'Centro' },
  { code: 'IM', name: 'Imperia', latitude: 43.88, specificProduction: 1600, macroArea: 'Nord' },
  { code: 'IS', name: 'Isernia', latitude: 41.60, specificProduction: 1700, macroArea: 'Sud' },
  { code: 'SP', name: 'La Spezia', latitude: 44.10, specificProduction: 1580, macroArea: 'Nord' },
  { code: 'AQ', name: "L'Aquila", latitude: 42.35, specificProduction: 1700, macroArea: 'Centro' },
  { code: 'LT', name: 'Latina', latitude: 41.46, specificProduction: 1750, macroArea: 'Centro' },
  { code: 'LE', name: 'Lecce', latitude: 40.35, specificProduction: 1830, macroArea: 'Sud' },
  { code: 'LC', name: 'Lecco', latitude: 45.85, specificProduction: 1500, macroArea: 'Nord' },
  { code: 'LI', name: 'Livorno', latitude: 43.55, specificProduction: 1680, macroArea: 'Centro' },
  { code: 'LO', name: 'Lodi', latitude: 45.31, specificProduction: 1520, macroArea: 'Nord' },
  { code: 'LU', name: 'Lucca', latitude: 43.84, specificProduction: 1650, macroArea: 'Centro' },
  { code: 'MC', name: 'Macerata', latitude: 43.30, specificProduction: 1680, macroArea: 'Centro' },
  { code: 'MN', name: 'Mantova', latitude: 45.15, specificProduction: 1530, macroArea: 'Nord' },
  { code: 'MS', name: 'Massa-Carrara', latitude: 44.03, specificProduction: 1620, macroArea: 'Centro' },
  { code: 'MT', name: 'Matera', latitude: 40.66, specificProduction: 1780, macroArea: 'Sud' },
  { code: 'VS', name: 'Medio Campidano', latitude: 39.52, specificProduction: 1850, macroArea: 'Sud' },
  { code: 'ME', name: 'Messina', latitude: 38.18, specificProduction: 1840, macroArea: 'Sud' },
  { code: 'MI', name: 'Milano', latitude: 45.46, specificProduction: 1520, macroArea: 'Nord' },
  { code: 'MO', name: 'Modena', latitude: 44.64, specificProduction: 1560, macroArea: 'Nord' },
  { code: 'MB', name: 'Monza e Brianza', latitude: 45.58, specificProduction: 1520, macroArea: 'Nord' },
  { code: 'NA', name: 'Napoli', latitude: 40.85, specificProduction: 1780, macroArea: 'Sud' },
  { code: 'NO', name: 'Novara', latitude: 45.45, specificProduction: 1500, macroArea: 'Nord' },
  { code: 'NU', name: 'Nuoro', latitude: 40.32, specificProduction: 1820, macroArea: 'Sud' },
  { code: 'OG', name: 'Ogliastra', latitude: 39.87, specificProduction: 1830, macroArea: 'Sud' },
  { code: 'OT', name: 'Olbia-Tempio', latitude: 40.92, specificProduction: 1830, macroArea: 'Sud' },
  { code: 'OR', name: 'Oristano', latitude: 39.90, specificProduction: 1840, macroArea: 'Sud' },
  { code: 'PD', name: 'Padova', latitude: 45.40, specificProduction: 1530, macroArea: 'Nord' },
  { code: 'PA', name: 'Palermo', latitude: 38.11, specificProduction: 1840, macroArea: 'Sud' },
  { code: 'PR', name: 'Parma', latitude: 44.80, specificProduction: 1550, macroArea: 'Nord' },
  { code: 'PV', name: 'Pavia', latitude: 45.18, specificProduction: 1520, macroArea: 'Nord' },
  { code: 'PG', name: 'Perugia', latitude: 43.11, specificProduction: 1680, macroArea: 'Centro' },
  { code: 'PU', name: 'Pesaro e Urbino', latitude: 43.90, specificProduction: 1650, macroArea: 'Centro' },
  { code: 'PE', name: 'Pescara', latitude: 42.46, specificProduction: 1690, macroArea: 'Centro' },
  { code: 'PC', name: 'Piacenza', latitude: 45.05, specificProduction: 1540, macroArea: 'Nord' },
  { code: 'PI', name: 'Pisa', latitude: 43.72, specificProduction: 1670, macroArea: 'Centro' },
  { code: 'PT', name: 'Pistoia', latitude: 43.93, specificProduction: 1640, macroArea: 'Centro' },
  { code: 'PN', name: 'Pordenone', latitude: 45.96, specificProduction: 1500, macroArea: 'Nord' },
  { code: 'PZ', name: 'Potenza', latitude: 40.64, specificProduction: 1780, macroArea: 'Sud' },
  { code: 'PO', name: 'Prato', latitude: 43.88, specificProduction: 1650, macroArea: 'Centro' },
  { code: 'RG', name: 'Ragusa', latitude: 36.92, specificProduction: 1860, macroArea: 'Sud' },
  { code: 'RA', name: 'Ravenna', latitude: 44.41, specificProduction: 1580, macroArea: 'Centro' },
  { code: 'RC', name: 'Reggio Calabria', latitude: 38.11, specificProduction: 1840, macroArea: 'Sud' },
  { code: 'RE', name: 'Reggio Emilia', latitude: 44.70, specificProduction: 1560, macroArea: 'Nord' },
  { code: 'RI', name: 'Rieti', latitude: 42.40, specificProduction: 1700, macroArea: 'Centro' },
  { code: 'RN', name: 'Rimini', latitude: 44.05, specificProduction: 1620, macroArea: 'Centro' },
  { code: 'RM', name: 'Roma', latitude: 41.90, specificProduction: 1750, macroArea: 'Centro' },
  { code: 'RO', name: 'Rovigo', latitude: 45.07, specificProduction: 1540, macroArea: 'Nord' },
  { code: 'SA', name: 'Salerno', latitude: 40.68, specificProduction: 1770, macroArea: 'Sud' },
  { code: 'SS', name: 'Sassari', latitude: 40.72, specificProduction: 1830, macroArea: 'Sud' },
  { code: 'SV', name: 'Savona', latitude: 44.30, specificProduction: 1580, macroArea: 'Nord' },
  { code: 'SI', name: 'Siena', latitude: 43.31, specificProduction: 1680, macroArea: 'Centro' },
  { code: 'SR', name: 'Siracusa', latitude: 37.06, specificProduction: 1860, macroArea: 'Sud' },
  { code: 'SO', name: 'Sondrio', latitude: 46.17, specificProduction: 1480, macroArea: 'Nord' },
  { code: 'TA', name: 'Taranto', latitude: 40.47, specificProduction: 1810, macroArea: 'Sud' },
  { code: 'TE', name: 'Teramo', latitude: 42.66, specificProduction: 1690, macroArea: 'Centro' },
  { code: 'TR', name: 'Terni', latitude: 42.56, specificProduction: 1700, macroArea: 'Centro' },
  { code: 'TO', name: 'Torino', latitude: 45.07, specificProduction: 1520, macroArea: 'Nord' },
  { code: 'TP', name: 'Trapani', latitude: 38.01, specificProduction: 1850, macroArea: 'Sud' },
  { code: 'TN', name: 'Trento', latitude: 46.06, specificProduction: 1480, macroArea: 'Nord' },
  { code: 'TV', name: 'Treviso', latitude: 45.66, specificProduction: 1520, macroArea: 'Nord' },
  { code: 'TS', name: 'Trieste', latitude: 45.65, specificProduction: 1500, macroArea: 'Nord' },
  { code: 'UD', name: 'Udine', latitude: 46.06, specificProduction: 1500, macroArea: 'Nord' },
  { code: 'VA', name: 'Varese', latitude: 45.82, specificProduction: 1500, macroArea: 'Nord' },
  { code: 'VE', name: 'Venezia', latitude: 45.44, specificProduction: 1520, macroArea: 'Nord' },
  { code: 'VB', name: 'Verbano-Cusio-Ossola', latitude: 45.92, specificProduction: 1500, macroArea: 'Nord' },
  { code: 'VC', name: 'Vercelli', latitude: 45.32, specificProduction: 1500, macroArea: 'Nord' },
  { code: 'VR', name: 'Verona', latitude: 45.43, specificProduction: 1530, macroArea: 'Nord' },
  { code: 'VV', name: 'Vibo Valentia', latitude: 38.67, specificProduction: 1820, macroArea: 'Sud' },
  { code: 'VI', name: 'Vicenza', latitude: 45.54, specificProduction: 1530, macroArea: 'Nord' },
  { code: 'VT', name: 'Viterbo', latitude: 42.42, specificProduction: 1720, macroArea: 'Centro' },
];

type ProductionFactors = Pick<ScenarioInput, 'location' | 'latitude' | 'longitude' | 'tilt' | 'azimuth' | 'installationType' | 'shadingLosses' | 'systemLosses' | 'hasOptimizers' | 'useAdvancedShading' | 'shadingObstacles' | 'useDetailedLosses' | 'detailedLosses'>;

export interface ProductionResult {
  production: number;
  avgTemp: number;
}

export async function calculateSpecificProduction(factors: ProductionFactors): Promise<number | ProductionResult> {
  const { location, latitude: customLat, longitude: customLon, tilt, azimuth, installationType, shadingLosses, systemLosses, hasOptimizers, useAdvancedShading, shadingObstacles, useDetailedLosses, detailedLosses } = factors;

  const province = PROVINCES.find(p => p.code === location);

  if (!province) {
    return 1500;
  }

  const latitude = customLat ?? province.latitude;
  const longitude = customLon ?? getProvinceLongitude(location);

  console.log(`📍 Calculating production for ${province.name} (${latitude}, ${longitude}) - Tilt: ${tilt}°, Azimuth: ${azimuth}°`);

  let production: number;
  let avgTemp: number | undefined;

  try {
    const pvgisResult = await getYearlyProduction({
      latitude,
      longitude,
      tilt,
      azimuth,
      peakPower: 1
      // loss is always 0 - we calculate losses separately
    });
    production = pvgisResult.yearlyProduction;
    avgTemp = pvgisResult.avgTemp;
    console.log(`✅ PVGIS returned: ${production} kWh/kWp/year, avgTemp: ${avgTemp ? avgTemp.toFixed(1) : 'N/A'}°C`);
  } catch (error) {
    console.warn('⚠️ Failed to fetch PVGIS data, using fallback calculation:', error);
    production = province.specificProduction;

    const optimalTilt = Math.round(latitude);
    const tiltRad = tilt * (Math.PI / 180);
    const azimuthRad = azimuth * (Math.PI / 180);
    const latRad = latitude * (Math.PI / 180);

    if (tilt === 0) {
      const horizontalFactor = 0.895 - (Math.abs(latitude - 37) * 0.003);
      production *= Math.max(0.85, Math.min(0.90, horizontalFactor));
    } else {
      const optimalTiltRad = optimalTilt * (Math.PI / 180);
      const optimalFactor = Math.cos(latRad - optimalTiltRad);
      const actualFactor = Math.cos(latRad - tiltRad) * Math.cos(azimuthRad);
      let tiltAzimuthFactor = actualFactor / optimalFactor;
      const diffuseCorrection = 0.15;
      tiltAzimuthFactor = tiltAzimuthFactor * (1 - diffuseCorrection) + diffuseCorrection;
      tiltAzimuthFactor = Math.max(0.60, Math.min(1.0, tiltAzimuthFactor));
      production *= tiltAzimuthFactor;
    }
  }

  if (installationType === 'integrato') {
    production *= 0.95;
  }

  const effectiveSystemLosses = useDetailedLosses
    ? detailedLosses.inverterEfficiency +
      detailedLosses.cableResistance +
      detailedLosses.moduleMismatch +
      detailedLosses.soiling +
      detailedLosses.temperatureLosses +
      detailedLosses.otherLosses
    : systemLosses;

  production *= (1 - (effectiveSystemLosses / 100));

  let effectiveShadingLosses = shadingLosses;

  if (useAdvancedShading && shadingObstacles.length > 0) {
    const shadingAnalysis = calculateDetailedShading(
      shadingObstacles,
      province.latitude,
      azimuth,
      hasOptimizers
    );
    effectiveShadingLosses = shadingAnalysis.effectiveWithOptimizers;
  } else {
    const OPTIMIZER_MITIGATION_FACTOR = 0.70;
    effectiveShadingLosses = hasOptimizers
        ? shadingLosses * (1 - OPTIMIZER_MITIGATION_FACTOR)
        : shadingLosses;
  }

  production *= (1 - (effectiveShadingLosses / 100));

  const finalProduction = Math.round(production);

  if (avgTemp === undefined) {
    if (customLat !== null && customLat !== undefined) {
      avgTemp = getTemperatureForCoordinates(latitude, longitude);
    } else {
      avgTemp = getTemperatureForLocation(location);
    }
  }

  return {
    production: finalProduction,
    avgTemp
  };
}

function getProvinceLongitude(provinceCode: string): number {
  const longitudeMap: Record<string, number> = {
    'AG': 13.58, 'AL': 8.61, 'AN': 13.51, 'AO': 7.32, 'AR': 11.88, 'AP': 13.58, 'AT': 8.21, 'AV': 14.79,
    'BA': 16.87, 'BT': 16.28, 'BL': 12.22, 'BN': 14.78, 'BG': 9.67, 'BI': 8.06, 'BO': 11.34, 'BZ': 11.35,
    'BS': 10.22, 'BR': 17.94, 'CA': 9.12, 'CL': 14.06, 'CB': 14.66, 'CI': 8.56, 'CE': 14.33, 'CT': 15.09,
    'CZ': 16.59, 'CH': 14.17, 'CO': 9.09, 'CS': 16.25, 'CR': 10.02, 'KR': 17.13, 'CN': 7.55, 'EN': 14.28,
    'FM': 13.72, 'FE': 11.62, 'FI': 11.25, 'FG': 15.54, 'FC': 12.04, 'FR': 13.35, 'GE': 8.93, 'GO': 13.62,
    'GR': 11.11, 'IM': 8.03, 'IS': 14.23, 'SP': 9.82, 'AQ': 13.40, 'LT': 12.90, 'LE': 18.17, 'LC': 9.39,
    'LI': 10.32, 'LO': 9.50, 'LU': 10.50, 'MC': 13.45, 'MN': 10.79, 'MS': 10.14, 'MT': 16.60, 'VS': 8.70,
    'ME': 15.55, 'MI': 9.19, 'MO': 10.93, 'MB': 9.27, 'NA': 14.25, 'NO': 8.62, 'NU': 9.33, 'OG': 9.69,
    'OT': 9.50, 'OR': 8.59, 'PD': 11.88, 'PA': 13.36, 'PR': 10.33, 'PV': 9.16, 'PG': 12.39, 'PU': 12.91,
    'PE': 14.21, 'PC': 9.69, 'PI': 10.40, 'PT': 10.91, 'PN': 12.66, 'PZ': 15.81, 'PO': 11.10, 'RG': 14.73,
    'RA': 12.20, 'RC': 15.65, 'RE': 10.63, 'RI': 12.86, 'RN': 12.57, 'RM': 12.50, 'RO': 11.79, 'SA': 14.77,
    'SS': 8.56, 'SV': 8.48, 'SI': 11.33, 'SR': 15.29, 'SO': 9.88, 'TA': 17.23, 'TE': 13.70, 'TR': 12.65,
    'TO': 7.69, 'TP': 12.51, 'TN': 11.12, 'TV': 12.24, 'TS': 13.78, 'UD': 13.24, 'VA': 8.82, 'VE': 12.33,
    'VB': 8.55, 'VC': 8.42, 'VR': 10.99, 'VV': 16.10, 'VI': 11.55, 'VT': 12.11
  };
  return longitudeMap[provinceCode] || 12.50;
}

export function calculateHourlyProductionWithClipping(inputs: Pick<ScenarioInput, 'pvSize' | 'pvProduction' | 'inverterSize' | 'location'>): { totalProduction: number; unclippedProduction: number } {
  const { pvSize, pvProduction, inverterSize, location } = inputs;

  const annualPvProductionPotential = pvSize * pvProduction;
  if (annualPvProductionPotential === 0 || pvSize === 0 || inverterSize === 0) {
      return { totalProduction: 0, unclippedProduction: annualPvProductionPotential };
  }

  let totalActualPvGeneration = 0;
  
  const province = PROVINCES.find(p => p.code === location);
  const macroArea = province ? province.macroArea : 'Centro';
  const generationProfile = SOLAR_GENERATION_PROFILE[macroArea];

  for (let month = 0; month < 12; month++) {
    const monthlyProduction = annualPvProductionPotential * MONTHLY_PRODUCTION_DISTRIBUTION[month];
    const dailyPvGenerationPotential = monthlyProduction / DAYS_IN_MONTH[month];

    let dailyClippedGeneration = 0;
    for (let h = 0; h < 24; h++) {
        const generationFromPanels = dailyPvGenerationPotential * (generationProfile[h] / 100);
        const generation = Math.min(generationFromPanels, inverterSize);
        dailyClippedGeneration += generation;
    }
    totalActualPvGeneration += dailyClippedGeneration * DAYS_IN_MONTH[month];
  }

  return {
      totalProduction: totalActualPvGeneration,
      unclippedProduction: annualPvProductionPotential
  };
}

// Calcola le perdite da ombreggiamento per un sistema multi-falda
export function calculateMultiArrayShadingLosses(
  input: ScenarioInput
): { effectiveShadingLoss: number; perArrayLosses?: Map<string, { loss: number; lossWithOptimizers: number }> } {
  // Se non usa ombreggiamento avanzato, usa il calcolo semplice
  if (!input.useAdvancedShading || input.shadingObstacles.length === 0) {
    const OPTIMIZER_MITIGATION_SIMPLE = 0.50;
    const effectiveLoss = input.hasOptimizers
      ? input.shadingLosses * (1 - OPTIMIZER_MITIGATION_SIMPLE)
      : input.shadingLosses;
    return { effectiveShadingLoss: effectiveLoss };
  }

  // Ombreggiamento avanzato con falde multiple
  if (input.useMultipleArrays && input.pvArrays.length > 1) {
    // Verifica se ci sono ostacoli con arrayId
    const hasArraySpecificObstacles = input.shadingObstacles.some(obs => obs.arrayId);

    if (hasArraySpecificObstacles) {
      // Calcola le perdite per falda usando gli azimuth specifici
      const shadingAnalysis = calculateDetailedShading(
        input.shadingObstacles,
        input.latitude || 45,
        0, // Non importa qui, verrà usato l'azimuth specifico per falda
        input.hasOptimizers
      );

      if (shadingAnalysis.perArrayLosses && shadingAnalysis.perArrayLosses.size > 0) {
        // Crea una mappa delle produzioni per falda
        const arrayProductions = new Map<string, number>();
        for (const array of input.pvArrays) {
          arrayProductions.set(array.id, array.pvSize * array.pvProduction);
        }

        // Combina le perdite pesate
        const combined = combineArrayShadingLosses(shadingAnalysis.perArrayLosses, arrayProductions);
        return {
          effectiveShadingLoss: combined.totalLossWithOptimizers,
          perArrayLosses: shadingAnalysis.perArrayLosses
        };
      }
    }
  }

  // Ombreggiamento avanzato singola falda o senza specificazione
  const shadingAnalysis = calculateDetailedShading(
    input.shadingObstacles,
    input.latitude || 45,
    input.useMultipleArrays ? input.pvArrays[0].azimuth : input.azimuth,
    input.hasOptimizers
  );

  return {
    effectiveShadingLoss: shadingAnalysis.effectiveWithOptimizers,
    perArrayLosses: shadingAnalysis.perArrayLosses
  };
}