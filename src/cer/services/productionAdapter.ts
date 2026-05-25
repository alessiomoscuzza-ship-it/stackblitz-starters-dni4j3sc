import { calculateSpecificProduction } from '../../../services/pvProductionService';

export interface PVSystemConfig {
  kwp: number;
  latitude: number;
  longitude: number;
  tilt: number;
  azimuth: number;
  shadingLosses: number;
  systemLosses: number;
}

export async function generatePVProductionProfile(config: PVSystemConfig): Promise<number[]> {
  try {
    // Azimuth already in PVGIS convention (0°=South)
    const specificProductionResult = await calculateSpecificProduction({
      latitude: config.latitude,
      longitude: config.longitude,
      tilt: config.tilt,
      azimuth: config.azimuth,
      systemLosses: config.systemLosses + config.shadingLosses,
    });

    const specificProduction = typeof specificProductionResult === 'number'
      ? specificProductionResult
      : specificProductionResult.production;

    const totalYearlyProduction = specificProduction * config.kwp;

    const monthlyDistribution = [0.04, 0.06, 0.08, 0.10, 0.11, 0.12, 0.12, 0.11, 0.09, 0.07, 0.05, 0.04];

    const hourlyProduction: number[] = [];

    for (let month = 0; month < 12; month++) {
      const daysInMonth = new Date(2024, month + 1, 0).getDate();
      const monthlyProd = totalYearlyProduction * monthlyDistribution[month];
      const dailyAvg = monthlyProd / daysInMonth;

      for (let day = 0; day < daysInMonth; day++) {
        const dayOfYear = Math.floor((month * 30.44) + day);
        const seasonalFactor = 1 + 0.15 * Math.sin((dayOfYear / 365) * 2 * Math.PI - Math.PI / 2);

        const dailyProd = dailyAvg * seasonalFactor;

        for (let hour = 0; hour < 24; hour++) {
          let hourlyFactor = 0;

          if (hour >= 6 && hour <= 18) {
            const solarNoon = 12;
            const hourFromNoon = Math.abs(hour - solarNoon);
            hourlyFactor = Math.max(0, Math.cos((hourFromNoon / 6) * (Math.PI / 2)));
          }

          const sumDayFactors = 13;
          const hourlyKwh = (dailyProd * hourlyFactor) / sumDayFactors;
          hourlyProduction.push(Math.max(0, hourlyKwh));
        }
      }
    }

    while (hourlyProduction.length < 8760) {
      hourlyProduction.push(0);
    }

    return hourlyProduction.slice(0, 8760);
  } catch (error) {
    console.error('Error generating PV production:', error);
    return Array(8760).fill(0);
  }
}
