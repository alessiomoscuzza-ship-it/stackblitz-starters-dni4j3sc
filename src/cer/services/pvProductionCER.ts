import { generatePVProductionProfile, PVSystemConfig } from './productionAdapter';
import { SOLAR_GENERATION_PROFILE } from '../../../services/consumptionProfileService';
import { PROVINCES } from '../../../services/pvProductionService';

export interface PVMemberInput {
  kwp: number;
  tilt: number;
  azimuth: number;
  latitude: number;
  longitude: number;
  province?: string;
  systemLosses: number;
  shadingLosses?: number;
}

export interface PVProductionResult {
  hourlyProduction: number[];
  annualProduction: number;
  specificProduction: number;
}

export async function calculateMemberPVProduction(input: PVMemberInput): Promise<PVProductionResult> {
  try {
    const config: PVSystemConfig = {
      kwp: input.kwp,
      latitude: input.latitude,
      longitude: input.longitude,
      tilt: input.tilt,
      azimuth: input.azimuth,
      shadingLosses: input.shadingLosses || 0,
      systemLosses: input.systemLosses,
    };

    const hourlyProduction = await generatePVProductionProfile(config);
    const annualProduction = hourlyProduction.reduce((sum, val) => sum + val, 0);
    const specificProduction = annualProduction / input.kwp;

    return {
      hourlyProduction,
      annualProduction,
      specificProduction,
    };
  } catch (error) {
    console.error('Error calculating member PV production:', error);
    throw new Error('Failed to calculate PV production for member');
  }
}

export function generateFlatProductionProfile(kwp: number, specificProduction: number = 1100): PVProductionResult {
  const annualProduction = kwp * specificProduction;
  const dailyProduction = annualProduction / 365;

  const defaultProfile = SOLAR_GENERATION_PROFILE['Centro'];
  const hourlyProduction: number[] = [];

  for (let day = 0; day < 365; day++) {
    for (let hour = 0; hour < 24; hour++) {
      const hourlyPercentage = defaultProfile[hour];
      const productionThisHour = (dailyProduction * hourlyPercentage) / 100;
      hourlyProduction.push(productionThisHour);
    }
  }

  return {
    hourlyProduction,
    annualProduction,
    specificProduction,
  };
}
