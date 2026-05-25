import { BASE_PROFILES, normalizeProfile, addLoad } from '../../../services/consumptionProfileService';

export interface LoadProfileConfig {
  type: string;
  annualConsumptionKwh: number;
  subprofile?: {
    // Residenziale
    residentialSubtype?: 'serale' | 'diurno' | 'distribuito';
    hasHeatPump?: boolean;
    hasWaterHeater?: boolean;
    evCharging?: 'none' | 'day' | 'night';

    // Negozi
    shopSubtype?: 'continuato' | 'spezzato';
    shopSaturdayOpen?: boolean;
    shopSundayOpen?: boolean;

    // Ristorazione
    restaurantSubtype?: 'colazione' | 'pranzo' | 'cena' | 'colazione_pranzo' | 'pranzo_cena' | 'tutti';

    // Industria
    industryShifts?: 1 | 2 | 3;

    // Agricolo
    agriSubtype?: 'diurno' | 'continuo';
  };
}

// Helper to normalize a profile array to sum to 100
const normalizeArray = (profile: number[]): number[] => {
  const total = profile.reduce((sum, value) => sum + value, 0);
  if (total === 0) return profile;
  return profile.map(value => (value / total) * 100);
};

// Helper to add a load profile to a base profile
const addLoadProfile = (base: number[], load: number[], additionalLoadFactor: number): number[] => {
  const totalBase = base.reduce((s, v) => s + v, 0);
  const totalLoad = load.reduce((s, v) => s + v, 0);
  return base.map((val, i) => val + (load[i] / totalLoad) * totalBase * additionalLoadFactor);
};

/**
 * Generate an 8760-hour annual load profile based on profile type and subprofile details
 */
export function generateLoadProfile(config: LoadProfileConfig): number[] {
  const { type, annualConsumptionKwh, subprofile } = config;

  let hourlyProfile: number[];

  // Select base profile based on type
  switch (type) {
    case 'residenziale':
      hourlyProfile = generateResidentialProfile(subprofile);
      break;
    case 'condominio':
      hourlyProfile = [...BASE_PROFILES.residenziale_distribuito];
      break;
    case 'ufficio':
      hourlyProfile = [...BASE_PROFILES.ufficio_default];
      break;
    case 'scuola':
      hourlyProfile = [...BASE_PROFILES.ufficio_default];
      break;
    case 'commerciale':
      hourlyProfile = generateCommercialProfile(subprofile);
      break;
    case 'industriale':
      hourlyProfile = generateIndustrialProfile(subprofile);
      break;
    case 'agricolo':
      hourlyProfile = generateAgricolProfile(subprofile);
      break;
    default:
      hourlyProfile = [...BASE_PROFILES.residenziale_serale];
  }

  // Normalize to 100%
  hourlyProfile = normalizeArray(hourlyProfile);

  // Create 8760-hour profile
  const hourlyProfile8760 = expandDailyToYearly(hourlyProfile);

  // Scale to annual consumption
  const scaledProfile = scaleToAnnualConsumption(hourlyProfile8760, annualConsumptionKwh);

  return scaledProfile;
}

function generateResidentialProfile(subprofile?: any): number[] {
  const subtype = subprofile?.residentialSubtype || 'serale';
  let profile = [...BASE_PROFILES[`residenziale_${subtype}`]];

  // Add heat pump load if enabled
  if (subprofile?.hasHeatPump) {
    const heatPumpProfile = [
      5, 5, 5, 5, 6, 7, 8, 7, 5, 4, 3, 3, 3, 3, 3, 4, 5, 6, 7, 8, 8, 7, 6, 5
    ];
    profile = addLoadProfile(profile, heatPumpProfile, 0.30);
  }

  // Add water heater load
  if (subprofile?.hasWaterHeater) {
    const waterHeaterProfile = [
      2, 2, 2, 2, 3, 6, 8, 7, 4, 3, 2, 2, 2, 2, 2, 3, 4, 6, 8, 9, 7, 5, 3, 2
    ];
    profile = addLoadProfile(profile, waterHeaterProfile, 0.15);
  }

  // Add EV charging
  if (subprofile?.evCharging === 'night') {
    const evNightProfile = [
      8, 8, 8, 8, 8, 8, 5, 2, 0, 0, 0, 0, 0, 0, 0, 0, 1, 2, 3, 4, 6, 7, 8, 8
    ];
    profile = addLoadProfile(profile, evNightProfile, 0.25);
  } else if (subprofile?.evCharging === 'day') {
    const evDayProfile = [
      0, 0, 0, 0, 0, 1, 2, 3, 5, 7, 8, 8, 8, 8, 8, 7, 5, 3, 2, 1, 0, 0, 0, 0
    ];
    profile = addLoadProfile(profile, evDayProfile, 0.25);
  }

  return profile;
}

function generateCommercialProfile(subprofile?: any): number[] {
  const subtype = subprofile?.shopSubtype || 'continuato';

  if (subtype === 'spezzato') {
    return [...BASE_PROFILES.negozi_spezzato];
  } else {
    return [...BASE_PROFILES.negozi_continuato];
  }
}

function generateIndustrialProfile(subprofile?: any): number[] {
  const shifts = subprofile?.industryShifts || 1;
  return [...BASE_PROFILES[`industria_${shifts}`]];
}

function generateAgricolProfile(subprofile?: any): number[] {
  const subtype = subprofile?.agriSubtype || 'diurno';
  return [...BASE_PROFILES[`agricolo_${subtype}`]];
}

/**
 * Expand a 24-hour daily profile to 8760 hours (365 days)
 */
function expandDailyToYearly(dailyProfile: number[]): number[] {
  const yearlyProfile: number[] = [];

  // Seasonal factors (winter, spring, summer, autumn)
  const seasonalFactors = [1.1, 1.0, 0.95, 1.05];

  for (let day = 0; day < 365; day++) {
    // Determine season (simplified: 90 days per season)
    const season = Math.floor(day / 91);
    const seasonFactor = seasonalFactors[Math.min(season, 3)];

    // Weekend factor (reduce consumption on weekends)
    const dayOfWeek = day % 7;
    const isWeekend = dayOfWeek === 5 || dayOfWeek === 6;
    const weekendFactor = isWeekend ? 0.85 : 1.0;

    for (let hour = 0; hour < 24; hour++) {
      yearlyProfile.push(dailyProfile[hour] * seasonFactor * weekendFactor);
    }
  }

  return yearlyProfile;
}

/**
 * Scale a yearly profile to match target annual consumption
 */
function scaleToAnnualConsumption(profile: number[], targetKwh: number): number[] {
  const currentTotal = profile.reduce((sum, val) => sum + val, 0);
  if (currentTotal === 0) return profile;

  const scaleFactor = targetKwh / currentTotal;
  return profile.map(val => val * scaleFactor);
}

/**
 * Generate a flat consumption profile (for testing or simple cases)
 */
export function generateFlatProfile(annualConsumptionKwh: number): number[] {
  const hourlyConsumption = annualConsumptionKwh / 8760;
  return Array(8760).fill(hourlyConsumption);
}
