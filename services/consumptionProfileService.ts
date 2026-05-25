import type { ConsumptionProfileDetails } from '../types';

// Helper to normalize a profile array to sum to 100
const normalizeProfile = (profile: number[]): number[] => {
    const total = profile.reduce((sum, value) => sum + value, 0);
    if (total === 0) return profile; // Avoid division by zero
    return profile.map(value => (value / total) * 100);
};

// Helper to add a load profile to a base profile
// additionalLoadFactor represents the percentage increase in total consumption (e.g., 0.15 for 15%)
const addLoad = (base: number[], load: number[], additionalLoadFactor: number): number[] => {
    const totalBase = base.reduce((s, v) => s + v, 0);
    const totalLoad = load.reduce((s, v) => s + v, 0);
    const result = base.map((val, i) => val + (load[i] / totalLoad) * totalBase * additionalLoadFactor);
    return result; // Not normalized yet, will be done at the end
};


// Base profiles are % of daily energy used per hour.
export const BASE_PROFILES: { [key: string]: number[] } = {
    // Residenziale
    residenziale_serale: [2.5, 2.0, 1.8, 1.5, 2.0, 3.5, 5.5, 6.5, 5.0, 4.0, 3.5, 3.5, 3.8, 3.7, 3.5, 3.7, 4.5, 6.0, 8.0, 9.0, 7.5, 5.5, 4.0, 2.5],
    residenziale_diurno: [3, 2, 2, 2, 3, 4, 5, 6, 7, 7, 6, 6, 6, 6, 6, 5, 4, 4, 5, 5, 4, 3, 3, 3],
    residenziale_distribuito: [4.1, 4.1, 4.1, 4.1, 4.1, 4.1, 4.1, 4.1, 4.1, 4.1, 4.1, 4.1, 4.1, 4.1, 4.1, 4.1, 4.1, 4.1, 4.1, 4.1, 4.1, 4.1, 4.1, 4.3],
    
    // Ufficio (default)
    ufficio_default: [0.5, 0.5, 0.5, 0.5, 1.0, 2.5, 5.0, 7.5, 9.0, 9.0, 8.5, 8.0, 8.0, 8.5, 9.0, 9.0, 7.0, 4.0, 1.5, 1.0, 0.5, 0.5, 0.5, 0.5],
    
    // Negozi
    negozi_continuato: [0.5, 0.5, 0.5, 0.5, 1.0, 2.0, 4.0, 7.0, 8.5, 9.0, 9.0, 8.5, 8.5, 8.5, 9.0, 9.0, 8.5, 7.0, 2.5, 1.0, 0.5, 0.5, 0.5, 0.5],
    negozi_spezzato:   [0.5, 0.5, 0.5, 0.5, 1.0, 2.0, 4.0, 7.0, 9.0, 9.0, 8.0, 5.0, 2.0, 2.0, 5.0, 8.0, 9.0, 8.0, 4.0, 1.0, 0.5, 0.5, 0.5, 0.5],
    negozi_chiuso:     [0.2, 0.2, 0.2, 0.2, 0.2, 0.2, 0.2, 0.2, 0.2, 0.2, 0.2, 0.2, 0.2, 0.2, 0.2, 0.2, 0.2, 0.2, 0.2, 0.2, 0.2, 0.2, 0.2, 0.2],

    // Ristorazione
    ristorazione_colazione: [1, 1, 1, 1, 2, 5, 8, 10, 10, 9, 8, 6, 4, 3, 2, 2, 1, 1, 1, 1, 1, 1, 1, 1],
    ristorazione_pranzo:    [1, 1, 1, 1, 1, 2, 3, 4, 6, 8, 10, 12, 12, 10, 8, 4, 2, 1, 1, 1, 1, 1, 1, 1],
    ristorazione_cena:      [1, 1, 1, 1, 1, 1, 1, 1, 2, 3, 4, 5, 5, 4, 3, 2, 4, 7, 10, 12, 10, 8, 3, 1],
    ristorazione_colazione_pranzo: [1, 1, 1, 1, 2, 4, 7, 9, 9, 9, 9, 9, 8, 7, 6, 4, 2, 1, 1, 1, 1, 1, 1, 1],
    ristorazione_pranzo_cena:      [1, 1, 1, 1, 1, 1.5, 2.5, 3.5, 5.0, 7.0, 9.0, 10.0, 10.0, 9.0, 6.0, 4.0, 3.0, 4.0, 6.0, 8.0, 7.0, 4.0, 2.0, 1.5],
    ristorazione_tutti:            [1, 1, 1, 1, 1, 3, 5, 7, 8, 8, 8, 8, 8, 8, 6, 4, 3, 4, 6, 7, 6, 4, 2, 1],

    // Industria
    industria_1: [2, 2, 2, 2, 3, 6, 8, 8, 8, 8, 7, 7, 7, 7, 8, 8, 8, 6, 4, 3, 2, 2, 2, 2],
    industria_2: [3, 3, 3, 3, 4, 6, 8, 8, 8, 8, 7, 7, 7, 7, 8, 8, 8, 8, 8, 6, 4, 4, 3, 3],
    industria_3: [4.1, 4.1, 4.1, 4.1, 4.1, 4.1, 4.1, 4.1, 4.1, 4.1, 4.1, 4.1, 4.1, 4.1, 4.1, 4.1, 4.1, 4.1, 4.1, 4.1, 4.1, 4.1, 4.1, 4.3], // Almost flat
    
    // Agricolo
    agricolo_diurno:   [1, 1, 1, 1, 2, 4, 7, 9, 9, 8, 7, 7, 7, 7, 8, 9, 8, 6, 3, 2, 1, 1, 1, 1],
    agricolo_continuo: [4.1, 4.1, 4.1, 4.1, 4.1, 4.1, 4.1, 4.1, 4.1, 4.1, 4.1, 4.1, 4.1, 4.1, 4.1, 4.1, 4.1, 4.1, 4.1, 4.1, 4.1, 4.1, 4.1, 4.3],

    // Personalizzato
    personalizzato_default: [2.5, 2.0, 1.8, 1.5, 2.0, 3.5, 5.5, 6.5, 5.0, 4.0, 3.5, 3.5, 3.8, 3.7, 3.5, 3.7, 4.5, 6.0, 8.0, 9.0, 7.5, 5.5, 4.0, 2.5],
};

const ADDITIONAL_LOAD_PROFILES: { [key: string]: number[] } = {
    heatPump: [5, 4, 3, 3, 4, 6, 8, 8, 7, 5, 4, 3, 3, 3, 4, 5, 6, 7, 8, 8, 7, 6, 6, 5], // Heavier in mornings and evenings
    waterHeater: [6, 5, 4, 3, 4, 6, 8, 7, 6, 5, 4, 4, 4, 4, 4, 4, 5, 6, 7, 8, 8, 7, 6, 5], // Morning and evening peaks
    ev_day: [0, 0, 0, 0, 0, 0, 0, 0, 5, 10, 15, 15, 15, 15, 10, 5, 0, 0, 0, 0, 0, 0, 0, 0], // Charging during work hours
    ev_night: [10, 15, 15, 15, 10, 5, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 5, 10, 10], // Charging overnight
};

// Estimated increase in total annual consumption for each load
const LOAD_FACTORS = {
    heatPump: 0.30, // 30% increase
    waterHeater: 0.15, // 15% increase
    ev: 0.40, // 40% increase (e.g., ~2000 kWh on a 5000 kWh base)
};

export function generateConsumptionProfile(details: ConsumptionProfileDetails, dayOfWeek: number): number[] {
    if (details.type === 'personalizzato') {
        return details.customPercentages;
    }

    let baseProfileKey = '';
    switch (details.type) {
        case 'residenziale': baseProfileKey = `residenziale_${details.residentialSubtype}`; break;
        case 'ufficio': baseProfileKey = 'ufficio_default'; break;
        case 'negozi':
            const isWeekendClosed = (dayOfWeek === 6 && !details.shopSaturdayOpen) || (dayOfWeek === 0 && !details.shopSundayOpen);
            baseProfileKey = isWeekendClosed ? 'negozi_chiuso' : `negozi_${details.shopSubtype}`;
            break;
        case 'ristorazione': baseProfileKey = `ristorazione_${details.restaurantSubtype}`; break;
        case 'industria': baseProfileKey = `industria_${details.industryShifts}`; break;
        case 'agricolo': baseProfileKey = `agricolo_${details.agriSubtype}`; break;
        default: baseProfileKey = 'residenziale_serale';
    }

    let workingProfile = [...(BASE_PROFILES[baseProfileKey] || BASE_PROFILES['residenziale_serale'])];

    // Add loads for residential and office
    if (details.type === 'residenziale' || details.type === 'ufficio') {
        if (details.hasHeatPump) {
            workingProfile = addLoad(workingProfile, ADDITIONAL_LOAD_PROFILES.heatPump, LOAD_FACTORS.heatPump);
        }
        if (details.hasWaterHeater) {
            workingProfile = addLoad(workingProfile, ADDITIONAL_LOAD_PROFILES.waterHeater, LOAD_FACTORS.waterHeater);
        }
        if (details.evCharging === 'day') {
            workingProfile = addLoad(workingProfile, ADDITIONAL_LOAD_PROFILES.ev_day, LOAD_FACTORS.ev);
        } else if (details.evCharging === 'night') {
            workingProfile = addLoad(workingProfile, ADDITIONAL_LOAD_PROFILES.ev_night, LOAD_FACTORS.ev);
        }
    }

    return normalizeProfile(workingProfile);
}


// Corrected and normalized solar generation profiles.
// % of daily generation per hour. Sum = 100 for each profile.
export const SOLAR_GENERATION_PROFILE: { [key: string]: number[] } = {
    'Sud':    [0, 0, 0, 0, 0, 0, 1, 4, 8, 12, 16, 18, 16, 12, 8, 4, 1, 0, 0, 0, 0, 0, 0, 0],
    'Centro': [0, 0, 0, 0, 0, 0, 2, 5, 8, 12, 15, 16, 15, 12, 8, 5, 2, 0, 0, 0, 0, 0, 0, 0],
    'Nord':   [0, 0, 0, 0, 0, 1, 4, 7, 11, 13, 14, 14, 13, 11, 7, 4, 1, 0, 0, 0, 0, 0, 0, 0],
};

/**
 * Returns the energy price tier (F1, F2, F3) for a given hour and day of the week.
 * Assumes no holidays.
 * @param dayOfWeek 0=Sunday, 1=Monday, ..., 6=Saturday
 * @param hour 0-23
 */
export function getPriceTier(dayOfWeek: number, hour: number): 'F1' | 'F2' | 'F3' {
    const isWeekday = dayOfWeek >= 1 && dayOfWeek <= 5;
    const isSaturday = dayOfWeek === 6;

    if (isWeekday) {
        if (hour >= 8 && hour < 19) return 'F1';
        if ((hour >= 7 && hour < 8) || (hour >= 19 && hour < 23)) return 'F2';
        return 'F3';
    } else if (isSaturday) {
        if (hour >= 7 && hour < 23) return 'F2';
        return 'F3';
    } else { // Sunday
        return 'F3';
    }
}