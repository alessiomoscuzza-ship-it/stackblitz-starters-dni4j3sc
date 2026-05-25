export function generateResidentialProfile(annualConsumption: number): number[] {
  const hourlyPattern = [
    0.035, 0.030, 0.028, 0.027, 0.028, 0.032, 0.040, 0.050, 0.055, 0.050, 0.045, 0.042,
    0.040, 0.038, 0.037, 0.038, 0.042, 0.050, 0.060, 0.065, 0.060, 0.055, 0.048, 0.042
  ];

  const seasonalFactors = Array(8760).fill(0).map((_, i) => {
    const month = Math.floor(i / 730);
    if (month >= 10 || month <= 2) return 1.15;
    if (month >= 5 && month <= 8) return 0.95;
    return 1.0;
  });

  const weekdayFactors = Array(8760).fill(0).map((_, i) => {
    const dayOfYear = Math.floor(i / 24);
    const dayOfWeek = dayOfYear % 7;
    return dayOfWeek >= 5 ? 1.1 : 1.0;
  });

  const profile: number[] = [];
  for (let i = 0; i < 8760; i++) {
    const hourOfDay = i % 24;
    const baseValue = hourlyPattern[hourOfDay];
    const seasonal = seasonalFactors[i];
    const weekday = weekdayFactors[i];
    profile.push(baseValue * seasonal * weekday);
  }

  const sum = profile.reduce((a, b) => a + b, 0);
  return profile.map(v => (v / sum) * annualConsumption);
}

export function generateCondominioProfile(annualConsumption: number): number[] {
  const hourlyPattern = [
    0.030, 0.028, 0.026, 0.025, 0.026, 0.030, 0.038, 0.048, 0.055, 0.052, 0.048, 0.045,
    0.043, 0.042, 0.041, 0.042, 0.046, 0.052, 0.060, 0.065, 0.062, 0.055, 0.045, 0.037
  ];

  const profile: number[] = [];
  for (let i = 0; i < 8760; i++) {
    const hourOfDay = i % 24;
    profile.push(hourlyPattern[hourOfDay]);
  }

  const sum = profile.reduce((a, b) => a + b, 0);
  return profile.map(v => (v / sum) * annualConsumption);
}

export function generateUfficioProfile(annualConsumption: number): number[] {
  const hourlyPattern = [
    0.010, 0.008, 0.007, 0.007, 0.007, 0.008, 0.015, 0.035, 0.055, 0.065, 0.070, 0.072,
    0.068, 0.075, 0.078, 0.080, 0.075, 0.065, 0.045, 0.025, 0.015, 0.012, 0.011, 0.010
  ];

  const weekdayFactors = Array(8760).fill(0).map((_, i) => {
    const dayOfYear = Math.floor(i / 24);
    const dayOfWeek = dayOfYear % 7;
    return dayOfWeek >= 5 ? 0.15 : 1.0;
  });

  const profile: number[] = [];
  for (let i = 0; i < 8760; i++) {
    const hourOfDay = i % 24;
    const baseValue = hourlyPattern[hourOfDay];
    const weekday = weekdayFactors[i];
    profile.push(baseValue * weekday);
  }

  const sum = profile.reduce((a, b) => a + b, 0);
  return profile.map(v => (v / sum) * annualConsumption);
}

export function generateScuolaProfile(annualConsumption: number): number[] {
  const hourlyPattern = [
    0.005, 0.004, 0.004, 0.004, 0.004, 0.005, 0.015, 0.045, 0.070, 0.080, 0.085, 0.090,
    0.088, 0.085, 0.080, 0.075, 0.065, 0.040, 0.015, 0.008, 0.006, 0.005, 0.005, 0.005
  ];

  const profile: number[] = [];
  for (let i = 0; i < 8760; i++) {
    const dayOfYear = Math.floor(i / 24);
    const dayOfWeek = dayOfYear % 7;
    const month = Math.floor(i / 730);

    let factor = 1.0;
    if (dayOfWeek >= 5) factor = 0.05;
    if (month === 6 || month === 7) factor = 0.05;

    const hourOfDay = i % 24;
    profile.push(hourlyPattern[hourOfDay] * factor);
  }

  const sum = profile.reduce((a, b) => a + b, 0);
  return profile.map(v => (v / sum) * annualConsumption);
}

export function generateCommercialeProfile(annualConsumption: number): number[] {
  const hourlyPattern = [
    0.015, 0.012, 0.010, 0.009, 0.009, 0.010, 0.020, 0.040, 0.060, 0.075, 0.080, 0.082,
    0.083, 0.085, 0.087, 0.088, 0.085, 0.080, 0.075, 0.065, 0.050, 0.035, 0.025, 0.020
  ];

  const weekdayFactors = Array(8760).fill(0).map((_, i) => {
    const dayOfYear = Math.floor(i / 24);
    const dayOfWeek = dayOfYear % 7;
    return dayOfWeek >= 5 ? 1.15 : 1.0;
  });

  const profile: number[] = [];
  for (let i = 0; i < 8760; i++) {
    const hourOfDay = i % 24;
    const baseValue = hourlyPattern[hourOfDay];
    const weekday = weekdayFactors[i];
    profile.push(baseValue * weekday);
  }

  const sum = profile.reduce((a, b) => a + b, 0);
  return profile.map(v => (v / sum) * annualConsumption);
}

export function generateIndustrialeProfile(annualConsumption: number): number[] {
  const hourlyPattern = [
    0.038, 0.036, 0.035, 0.035, 0.036, 0.040, 0.048, 0.055, 0.060, 0.062, 0.063, 0.064,
    0.063, 0.064, 0.065, 0.064, 0.063, 0.060, 0.055, 0.050, 0.045, 0.042, 0.040, 0.039
  ];

  const weekdayFactors = Array(8760).fill(0).map((_, i) => {
    const dayOfYear = Math.floor(i / 24);
    const dayOfWeek = dayOfYear % 7;
    return dayOfWeek >= 5 ? 0.5 : 1.0;
  });

  const profile: number[] = [];
  for (let i = 0; i < 8760; i++) {
    const hourOfDay = i % 24;
    const baseValue = hourlyPattern[hourOfDay];
    const weekday = weekdayFactors[i];
    profile.push(baseValue * weekday);
  }

  const sum = profile.reduce((a, b) => a + b, 0);
  return profile.map(v => (v / sum) * annualConsumption);
}

export function generateGenericoProfiloProfile(annualConsumption: number): number[] {
  const hourlyPattern = Array(24).fill(1 / 24);

  const profile: number[] = [];
  for (let i = 0; i < 8760; i++) {
    const hourOfDay = i % 24;
    profile.push(hourlyPattern[hourOfDay]);
  }

  const sum = profile.reduce((a, b) => a + b, 0);
  return profile.map(v => (v / sum) * annualConsumption);
}

export function generateGenericoOrarioProfile(
  annualConsumption: number,
  startHour: number,
  endHour: number,
  workingDaysOnly: boolean
): number[] {
  const profile: number[] = [];

  for (let i = 0; i < 8760; i++) {
    const hourOfDay = i % 24;
    const dayOfYear = Math.floor(i / 24);
    const dayOfWeek = dayOfYear % 7;

    let value = 0;
    if (hourOfDay >= startHour && hourOfDay < endHour) {
      if (!workingDaysOnly || dayOfWeek < 5) {
        value = 1;
      }
    }
    profile.push(value);
  }

  const sum = profile.reduce((a, b) => a + b, 0);
  if (sum === 0) return Array(8760).fill(0);

  return profile.map(v => (v / sum) * annualConsumption);
}

export function getLoadProfilePreset(
  profileType: string,
  annualConsumption: number,
  customParams?: { startHour?: number; endHour?: number; workingDaysOnly?: boolean }
): number[] {
  switch (profileType) {
    case 'residenziale':
      return generateResidentialProfile(annualConsumption);
    case 'condominio':
      return generateCondominioProfile(annualConsumption);
    case 'ufficio':
      return generateUfficioProfile(annualConsumption);
    case 'scuola':
      return generateScuolaProfile(annualConsumption);
    case 'commerciale':
      return generateCommercialeProfile(annualConsumption);
    case 'industriale':
      return generateIndustrialeProfile(annualConsumption);
    case 'generico_profilo':
      return generateGenericoProfiloProfile(annualConsumption);
    case 'generico_orario':
      return generateGenericoOrarioProfile(
        annualConsumption,
        customParams?.startHour || 8,
        customParams?.endHour || 18,
        customParams?.workingDaysOnly || false
      );
    default:
      return generateResidentialProfile(annualConsumption);
  }
}
