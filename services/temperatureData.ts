export interface TemperatureData {
  avgTemp: number;
  winterTemp: number;
  summerTemp: number;
}

export const ITALY_TEMPERATURE_DATA: Record<string, TemperatureData> = {
  // Nord
  'AO': { avgTemp: 9.5, winterTemp: 1.0, summerTemp: 18.5 },
  'TO': { avgTemp: 12.5, winterTemp: 3.5, summerTemp: 22.0 },
  'VC': { avgTemp: 11.5, winterTemp: 2.5, summerTemp: 21.0 },
  'NO': { avgTemp: 12.0, winterTemp: 3.0, summerTemp: 21.5 },
  'CN': { avgTemp: 12.0, winterTemp: 3.0, summerTemp: 21.5 },
  'AT': { avgTemp: 12.5, winterTemp: 3.5, summerTemp: 22.0 },
  'AL': { avgTemp: 13.0, winterTemp: 4.0, summerTemp: 22.5 },
  'BI': { avgTemp: 11.0, winterTemp: 2.0, summerTemp: 20.5 },
  'VB': { avgTemp: 11.5, winterTemp: 2.5, summerTemp: 21.0 },

  'VA': { avgTemp: 13.0, winterTemp: 4.0, summerTemp: 22.5 },
  'CO': { avgTemp: 12.5, winterTemp: 3.5, summerTemp: 22.0 },
  'SO': { avgTemp: 10.0, winterTemp: 1.5, summerTemp: 19.0 },
  'MI': { avgTemp: 13.5, winterTemp: 4.5, summerTemp: 23.5 },
  'BG': { avgTemp: 12.5, winterTemp: 3.5, summerTemp: 22.0 },
  'BS': { avgTemp: 13.0, winterTemp: 4.0, summerTemp: 22.5 },
  'PV': { avgTemp: 13.0, winterTemp: 4.0, summerTemp: 22.5 },
  'CR': { avgTemp: 13.0, winterTemp: 4.0, summerTemp: 22.5 },
  'MN': { avgTemp: 13.5, winterTemp: 4.5, summerTemp: 23.0 },
  'LC': { avgTemp: 12.0, winterTemp: 3.0, summerTemp: 21.5 },
  'LO': { avgTemp: 13.0, winterTemp: 4.0, summerTemp: 22.5 },
  'MB': { avgTemp: 13.0, winterTemp: 4.0, summerTemp: 22.5 },

  'BZ': { avgTemp: 11.5, winterTemp: 2.5, summerTemp: 21.0 },
  'TN': { avgTemp: 11.0, winterTemp: 2.0, summerTemp: 20.5 },
  'VR': { avgTemp: 13.5, winterTemp: 4.5, summerTemp: 23.0 },
  'VI': { avgTemp: 13.0, winterTemp: 4.0, summerTemp: 22.5 },
  'BL': { avgTemp: 10.5, winterTemp: 1.5, summerTemp: 20.0 },
  'TV': { avgTemp: 13.0, winterTemp: 4.0, summerTemp: 22.5 },
  'VE': { avgTemp: 13.5, winterTemp: 4.5, summerTemp: 23.5 },
  'PD': { avgTemp: 13.5, winterTemp: 4.5, summerTemp: 23.0 },
  'RO': { avgTemp: 13.5, winterTemp: 4.5, summerTemp: 23.5 },

  'UD': { avgTemp: 12.5, winterTemp: 3.5, summerTemp: 22.0 },
  'GO': { avgTemp: 13.5, winterTemp: 4.5, summerTemp: 23.0 },
  'TS': { avgTemp: 14.0, winterTemp: 5.0, summerTemp: 23.5 },
  'PN': { avgTemp: 13.0, winterTemp: 4.0, summerTemp: 22.5 },

  'IM': { avgTemp: 15.0, winterTemp: 9.0, summerTemp: 23.0 },
  'SV': { avgTemp: 14.5, winterTemp: 8.5, summerTemp: 22.5 },
  'GE': { avgTemp: 15.5, winterTemp: 9.5, summerTemp: 23.5 },
  'SP': { avgTemp: 14.5, winterTemp: 8.5, summerTemp: 22.5 },

  'PC': { avgTemp: 13.0, winterTemp: 4.0, summerTemp: 23.0 },
  'PR': { avgTemp: 13.0, winterTemp: 4.0, summerTemp: 23.0 },
  'RE': { avgTemp: 13.5, winterTemp: 4.5, summerTemp: 23.5 },
  'MO': { avgTemp: 13.5, winterTemp: 4.5, summerTemp: 23.5 },
  'BO': { avgTemp: 14.0, winterTemp: 5.0, summerTemp: 24.0 },
  'FE': { avgTemp: 13.5, winterTemp: 4.5, summerTemp: 23.5 },
  'RA': { avgTemp: 14.0, winterTemp: 5.0, summerTemp: 24.0 },
  'FC': { avgTemp: 14.0, winterTemp: 5.0, summerTemp: 24.0 },
  'RN': { avgTemp: 14.5, winterTemp: 5.5, summerTemp: 24.5 },

  // Centro
  'MS': { avgTemp: 14.5, winterTemp: 7.5, summerTemp: 23.0 },
  'LU': { avgTemp: 14.5, winterTemp: 7.5, summerTemp: 23.0 },
  'PT': { avgTemp: 14.0, winterTemp: 7.0, summerTemp: 22.5 },
  'FI': { avgTemp: 14.5, winterTemp: 7.5, summerTemp: 23.5 },
  'LI': { avgTemp: 15.0, winterTemp: 9.0, summerTemp: 23.5 },
  'PI': { avgTemp: 14.5, winterTemp: 8.0, summerTemp: 23.0 },
  'AR': { avgTemp: 13.5, winterTemp: 6.5, summerTemp: 22.5 },
  'SI': { avgTemp: 13.5, winterTemp: 6.5, summerTemp: 22.5 },
  'GR': { avgTemp: 15.0, winterTemp: 9.0, summerTemp: 23.5 },
  'PO': { avgTemp: 14.5, winterTemp: 7.5, summerTemp: 23.0 },

  'PG': { avgTemp: 13.5, winterTemp: 6.5, summerTemp: 22.5 },
  'TR': { avgTemp: 13.5, winterTemp: 6.5, summerTemp: 22.5 },

  'PU': { avgTemp: 14.0, winterTemp: 6.5, summerTemp: 23.0 },
  'AN': { avgTemp: 14.5, winterTemp: 7.0, summerTemp: 23.5 },
  'MC': { avgTemp: 13.5, winterTemp: 6.0, summerTemp: 22.5 },
  'AP': { avgTemp: 14.5, winterTemp: 7.0, summerTemp: 23.5 },
  'FM': { avgTemp: 14.5, winterTemp: 7.0, summerTemp: 23.5 },

  'VT': { avgTemp: 14.0, winterTemp: 7.5, summerTemp: 22.5 },
  'RI': { avgTemp: 13.0, winterTemp: 6.0, summerTemp: 22.0 },
  'RM': { avgTemp: 15.5, winterTemp: 8.5, summerTemp: 24.5 },
  'LT': { avgTemp: 16.0, winterTemp: 9.5, summerTemp: 25.0 },
  'FR': { avgTemp: 14.0, winterTemp: 7.0, summerTemp: 23.0 },

  'AQ': { avgTemp: 11.5, winterTemp: 4.0, summerTemp: 20.5 },
  'TE': { avgTemp: 14.5, winterTemp: 7.5, summerTemp: 23.5 },
  'PE': { avgTemp: 15.0, winterTemp: 8.0, summerTemp: 24.0 },
  'CH': { avgTemp: 13.5, winterTemp: 6.5, summerTemp: 22.5 },

  'CB': { avgTemp: 13.0, winterTemp: 6.0, summerTemp: 22.0 },
  'IS': { avgTemp: 13.5, winterTemp: 6.5, summerTemp: 22.5 },

  'CE': { avgTemp: 15.5, winterTemp: 9.0, summerTemp: 24.5 },
  'BN': { avgTemp: 14.0, winterTemp: 7.5, summerTemp: 23.0 },
  'NA': { avgTemp: 16.0, winterTemp: 9.5, summerTemp: 25.0 },
  'AV': { avgTemp: 13.5, winterTemp: 6.5, summerTemp: 22.5 },
  'SA': { avgTemp: 15.5, winterTemp: 9.0, summerTemp: 24.5 },

  // Sud
  'FG': { avgTemp: 15.5, winterTemp: 9.0, summerTemp: 24.5 },
  'BA': { avgTemp: 16.0, winterTemp: 9.5, summerTemp: 25.0 },
  'TA': { avgTemp: 16.5, winterTemp: 10.0, summerTemp: 25.5 },
  'BR': { avgTemp: 17.0, winterTemp: 10.5, summerTemp: 26.0 },
  'LE': { avgTemp: 17.0, winterTemp: 10.5, summerTemp: 26.0 },
  'BT': { avgTemp: 15.5, winterTemp: 9.0, summerTemp: 24.5 },

  'PZ': { avgTemp: 13.5, winterTemp: 6.5, summerTemp: 22.5 },
  'MT': { avgTemp: 16.0, winterTemp: 9.5, summerTemp: 25.0 },

  'CS': { avgTemp: 16.0, winterTemp: 9.5, summerTemp: 25.0 },
  'CZ': { avgTemp: 16.5, winterTemp: 10.0, summerTemp: 25.5 },
  'RC': { avgTemp: 17.5, winterTemp: 11.5, summerTemp: 26.5 },
  'KR': { avgTemp: 17.0, winterTemp: 10.5, summerTemp: 26.0 },
  'VV': { avgTemp: 16.0, winterTemp: 9.5, summerTemp: 25.0 },

  // Isole
  'TP': { avgTemp: 18.0, winterTemp: 12.5, summerTemp: 26.5 },
  'PA': { avgTemp: 18.5, winterTemp: 13.0, summerTemp: 27.0 },
  'ME': { avgTemp: 18.0, winterTemp: 12.5, summerTemp: 26.5 },
  'AG': { avgTemp: 17.5, winterTemp: 12.0, summerTemp: 26.0 },
  'CL': { avgTemp: 16.5, winterTemp: 10.5, summerTemp: 25.0 },
  'EN': { avgTemp: 15.0, winterTemp: 8.5, summerTemp: 23.5 },
  'CT': { avgTemp: 17.5, winterTemp: 11.5, summerTemp: 26.5 },
  'RG': { avgTemp: 18.0, winterTemp: 12.5, summerTemp: 27.0 },
  'SR': { avgTemp: 18.0, winterTemp: 12.5, summerTemp: 27.0 },

  'SS': { avgTemp: 16.0, winterTemp: 10.0, summerTemp: 24.5 },
  'NU': { avgTemp: 15.0, winterTemp: 8.5, summerTemp: 23.5 },
  'CA': { avgTemp: 17.0, winterTemp: 11.0, summerTemp: 25.5 },
  'OR': { avgTemp: 16.5, winterTemp: 10.5, summerTemp: 25.0 },
  'SU': { avgTemp: 16.5, winterTemp: 10.5, summerTemp: 25.0 },
};

export function getTemperatureForLocation(provinceCode: string): number {
  const tempData = ITALY_TEMPERATURE_DATA[provinceCode.toUpperCase()];
  return tempData ? tempData.avgTemp : 15.0;
}

export function getTemperatureForCoordinates(lat: number, lon: number): number {
  if (lat >= 46) return 12.0;
  if (lat >= 45) return 13.0;
  if (lat >= 44) return 13.5;
  if (lat >= 43) return 14.5;
  if (lat >= 42) return 15.0;
  if (lat >= 41) return 16.0;
  if (lat >= 40) return 16.5;
  if (lat >= 39) return 17.0;
  if (lat >= 38) return 17.5;
  return 18.0;
}
