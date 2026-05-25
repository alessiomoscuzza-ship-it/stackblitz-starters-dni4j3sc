import type { CablePosing } from '../types';

export interface CableFamilyData {
  family: string;
  description: string;
  type: 'DC' | 'AC';
  sections_mm2: number[];
  R_ohm_per_km: Record<number, number>;
  X_ohm_per_km?: Record<number, number>;
  Iz_base_A: Record<number, Record<CablePosing, number>>;
  temp_base_C: number;
}

export const CABLE_FAMILIES: Record<string, CableFamilyData> = {
  'PV1-F': {
    family: 'PV1-F',
    description: 'Cavo unipolare DC per impianti fotovoltaici',
    type: 'DC',
    sections_mm2: [4, 6, 10, 16, 25, 35, 50],
    R_ohm_per_km: {
      4: 4.61,
      6: 3.08,
      10: 1.84,
      16: 1.15,
      25: 0.727,
      35: 0.524,
      50: 0.387,
    },
    Iz_base_A: {
      4: { aria: 32, canale: 28, interrata: 35 },
      6: { aria: 41, canale: 36, interrata: 44 },
      10: { aria: 57, canale: 50, interrata: 61 },
      16: { aria: 76, canale: 68, interrata: 81 },
      25: { aria: 101, canale: 89, interrata: 106 },
      35: { aria: 125, canale: 110, interrata: 131 },
      50: { aria: 151, canale: 134, interrata: 158 },
    },
    temp_base_C: 90,
  },
  'FG16OR16': {
    family: 'FG16OR16',
    description: 'Cavo AC multipolare per BT (CEI 20-91)',
    type: 'AC',
    sections_mm2: [4, 6, 10, 16, 25, 35, 50],
    R_ohm_per_km: {
      4: 4.61,
      6: 3.08,
      10: 1.84,
      16: 1.15,
      25: 0.727,
      35: 0.524,
      50: 0.387,
    },
    X_ohm_per_km: {
      4: 0.094,
      6: 0.090,
      10: 0.086,
      16: 0.082,
      25: 0.079,
      35: 0.076,
      50: 0.074,
    },
    Iz_base_A: {
      4: { aria: 30, canale: 26, interrata: 33 },
      6: { aria: 38, canale: 34, interrata: 42 },
      10: { aria: 53, canale: 47, interrata: 58 },
      16: { aria: 70, canale: 63, interrata: 76 },
      25: { aria: 94, canale: 84, interrata: 99 },
      35: { aria: 117, canale: 103, interrata: 122 },
      50: { aria: 141, canale: 125, interrata: 148 },
    },
    temp_base_C: 70,
  },
  'N07V-K': {
    family: 'N07V-K',
    description: 'Cavo unipolare flessibile AC per quadri e cablaggio',
    type: 'AC',
    sections_mm2: [4, 6, 10, 16, 25, 35, 50],
    R_ohm_per_km: {
      4: 4.61,
      6: 3.08,
      10: 1.84,
      16: 1.15,
      25: 0.727,
      35: 0.524,
      50: 0.387,
    },
    X_ohm_per_km: {
      4: 0.10,
      6: 0.095,
      10: 0.090,
      16: 0.085,
      25: 0.081,
      35: 0.078,
      50: 0.076,
    },
    Iz_base_A: {
      4: { aria: 35, canale: 30, interrata: 38 },
      6: { aria: 45, canale: 39, interrata: 48 },
      10: { aria: 63, canale: 55, interrata: 67 },
      16: { aria: 85, canale: 74, interrata: 89 },
      25: { aria: 112, canale: 98, interrata: 117 },
      35: { aria: 138, canale: 121, interrata: 144 },
      50: { aria: 168, canale: 147, interrata: 175 },
    },
    temp_base_C: 70,
  },
};

export interface KFactorTables {
  KT: Record<number, number>;
  KG: Record<number, number>;
  Kposa: Record<CablePosing, number>;
}

export const K_FACTORS: KFactorTables = {
  KT: {
    25: 1.00,
    30: 0.94,
    35: 0.87,
    40: 0.79,
    45: 0.71,
    50: 0.61,
    55: 0.50,
  },
  KG: {
    1: 1.00,
    2: 0.80,
    3: 0.70,
    4: 0.65,
    5: 0.60,
    6: 0.57,
  },
  Kposa: {
    aria: 1.00,
    canale: 0.95,
    interrata: 1.00,
  },
};

export function getKT(temp_ambient_C: number): number {
  const temps = Object.keys(K_FACTORS.KT).map(Number).sort((a, b) => a - b);

  if (temp_ambient_C <= temps[0]) return K_FACTORS.KT[temps[0]];
  if (temp_ambient_C >= temps[temps.length - 1]) return K_FACTORS.KT[temps[temps.length - 1]];

  for (let i = 0; i < temps.length - 1; i++) {
    if (temp_ambient_C >= temps[i] && temp_ambient_C <= temps[i + 1]) {
      const t1 = temps[i];
      const t2 = temps[i + 1];
      const k1 = K_FACTORS.KT[t1];
      const k2 = K_FACTORS.KT[t2];
      return k1 + (k2 - k1) * (temp_ambient_C - t1) / (t2 - t1);
    }
  }

  return 1.0;
}

export function getKG(grouping: number): number {
  const groups = Object.keys(K_FACTORS.KG).map(Number).sort((a, b) => a - b);

  if (grouping <= 1) return K_FACTORS.KG[1];
  if (grouping >= groups[groups.length - 1]) return K_FACTORS.KG[groups[groups.length - 1]];

  for (const g of groups) {
    if (grouping <= g) return K_FACTORS.KG[g];
  }

  return K_FACTORS.KG[groups[groups.length - 1]];
}

export function getKposa(posing: CablePosing): number {
  return K_FACTORS.Kposa[posing] || 1.0;
}

export function selectCableSection(
  I_required_A: number,
  family: string,
  posing: CablePosing,
  temp_ambient_C: number,
  grouping: number
): { section_mm2: number; Iz_corrected_A: number; margin_percent: number } | null {
  const cableFamily = CABLE_FAMILIES[family];
  if (!cableFamily) return null;

  const KT = getKT(temp_ambient_C);
  const KG = getKG(grouping);
  const Kposa = getKposa(posing);

  for (const section of cableFamily.sections_mm2) {
    const Iz_base = cableFamily.Iz_base_A[section]?.[posing];
    if (!Iz_base) continue;

    const Iz_corrected = Iz_base * KT * KG * Kposa;

    if (Iz_corrected >= I_required_A) {
      const margin_percent = ((Iz_corrected - I_required_A) / I_required_A) * 100;
      return { section_mm2: section, Iz_corrected_A: Iz_corrected, margin_percent };
    }
  }

  return null;
}
