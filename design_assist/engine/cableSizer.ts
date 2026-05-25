import type {
  CableInputData,
  CableSegment,
  CablePosing,
  SystemType,
} from '../types';

const CABLE_DATA_PV1F = {
  family: 'PV1-F 1.5kV 90°C',
  sections_mm2: [2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95, 120, 150],
  Iz_base: {
    2.5: { aria: 30, canale: 24, interrata: 28 },
    4: { aria: 40, canale: 32, interrata: 37 },
    6: { aria: 51, canale: 41, interrata: 46 },
    10: { aria: 70, canale: 57, interrata: 63 },
    16: { aria: 94, canale: 76, interrata: 85 },
    25: { aria: 119, canale: 96, interrata: 112 },
    35: { aria: 148, canale: 119, interrata: 138 },
    50: { aria: 180, canale: 144, interrata: 168 },
    70: { aria: 232, canale: 184, interrata: 213 },
    95: { aria: 282, canale: 223, interrata: 258 },
    120: { aria: 328, canale: 259, interrata: 299 },
    150: { aria: 382, canale: 301, interrata: 347 },
  },
  rho_ohm_mm2_per_m: 0.0178,
  temp_base_C: 90,
};

const CABLE_DATA_FG16OR16 = {
  family: 'FG16OR16 0.6/1kV 90°C',
  sections_mm2: [2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95, 120, 150],
  Iz_base: {
    2.5: { aria: 28, canale: 22, interrata: 26 },
    4: { aria: 37, canale: 30, interrata: 35 },
    6: { aria: 47, canale: 38, interrata: 43 },
    10: { aria: 65, canale: 52, interrata: 59 },
    16: { aria: 87, canale: 70, interrata: 79 },
    25: { aria: 110, canale: 89, interrata: 104 },
    35: { aria: 137, canale: 110, interrata: 128 },
    50: { aria: 167, canale: 134, interrata: 156 },
    70: { aria: 215, canale: 171, interrata: 198 },
    95: { aria: 261, canale: 207, interrata: 240 },
    120: { aria: 304, canale: 240, interrata: 278 },
    150: { aria: 354, canale: 279, interrata: 323 },
  },
  rho_ohm_mm2_per_m: 0.0178,
  temp_base_C: 90,
};

const K_FACTORS = {
  KT: {
    30: 1.15,
    40: 1.0,
    50: 0.82,
    60: 0.71,
    70: 0.58,
    80: 0.41,
  },
  KG: {
    1: 1.0,
    2: 0.8,
    3: 0.7,
    4: 0.65,
    5: 0.6,
    6: 0.57,
  },
  Kposa: {
    aria: 1.0,
    canale: 0.7,
    interrata: 0.8,
  },
};

function getKT(temp_C: number): number {
  const temps = Object.keys(K_FACTORS.KT).map(Number).sort((a, b) => a - b);

  if (temp_C <= temps[0]) return K_FACTORS.KT[temps[0] as keyof typeof K_FACTORS.KT];
  if (temp_C >= temps[temps.length - 1]) return K_FACTORS.KT[temps[temps.length - 1] as keyof typeof K_FACTORS.KT];

  for (let i = 0; i < temps.length - 1; i++) {
    if (temp_C >= temps[i] && temp_C <= temps[i + 1]) {
      const t1 = temps[i];
      const t2 = temps[i + 1];
      const k1 = K_FACTORS.KT[t1 as keyof typeof K_FACTORS.KT];
      const k2 = K_FACTORS.KT[t2 as keyof typeof K_FACTORS.KT];
      return k1 + ((k2 - k1) * (temp_C - t1)) / (t2 - t1);
    }
  }

  return 1.0;
}

function getKG(grouping: number): number {
  const groups = Object.keys(K_FACTORS.KG).map(Number);
  const closest = groups.reduce((prev, curr) =>
    Math.abs(curr - grouping) < Math.abs(prev - grouping) ? curr : prev
  );
  return K_FACTORS.KG[closest as keyof typeof K_FACTORS.KG];
}

function getKposa(posing: CablePosing): number {
  return K_FACTORS.Kposa[posing];
}

export function calculateCableSection(input: CableInputData): CableSegment {
  const isDC = input.system === 'DC';
  const cableData = isDC ? CABLE_DATA_PV1F : CABLE_DATA_FG16OR16;

  const KT = getKT(input.temp_ambient_C);
  const KG = getKG(input.grouping);
  const Kposa = getKposa(input.posing);

  let selectedSection = cableData.sections_mm2[cableData.sections_mm2.length - 1];
  let deltaV_percent = 999;
  let Iz_corrected = 0;

  for (const section of cableData.sections_mm2) {
    const Iz_base = cableData.Iz_base[section as keyof typeof cableData.Iz_base][input.posing];
    const Iz = Iz_base * KT * KG * Kposa;

    let deltaV: number;
    if (input.system === 'DC') {
      deltaV = (2 * input.I_design * cableData.rho_ohm_mm2_per_m * input.length_m) / section;
    } else if (input.system === 'AC_1PH') {
      deltaV = (2 * input.I_design * cableData.rho_ohm_mm2_per_m * input.length_m) / section;
    } else {
      deltaV = (Math.sqrt(3) * input.I_design * cableData.rho_ohm_mm2_per_m * input.length_m) / section;
    }

    const deltaV_pct = (deltaV / input.V_ref) * 100;

    const I_check = input.I_protection ?? input.I_design;

    if (deltaV_pct <= input.deltaV_max_percent && Iz >= I_check) {
      selectedSection = section;
      deltaV_percent = deltaV_pct;
      Iz_corrected = Iz;
      break;
    }
  }

  if (deltaV_percent === 999) {
    const maxSection = cableData.sections_mm2[cableData.sections_mm2.length - 1];
    const Iz_base = cableData.Iz_base[maxSection as keyof typeof cableData.Iz_base][input.posing];
    Iz_corrected = Iz_base * KT * KG * Kposa;

    if (input.system === 'DC') {
      deltaV_percent = ((2 * input.I_design * cableData.rho_ohm_mm2_per_m * input.length_m) / maxSection / input.V_ref) * 100;
    } else if (input.system === 'AC_1PH') {
      deltaV_percent = ((2 * input.I_design * cableData.rho_ohm_mm2_per_m * input.length_m) / maxSection / input.V_ref) * 100;
    } else {
      deltaV_percent = ((Math.sqrt(3) * input.I_design * cableData.rho_ohm_mm2_per_m * input.length_m) / maxSection / input.V_ref) * 100;
    }

    selectedSection = maxSection;
  }

  const margine_Iz_percent = ((Iz_corrected - (input.I_protection ?? input.I_design)) / Iz_corrected) * 100;

  const warnings: string[] = [];
  const notes: string[] = [];

  if (deltaV_percent > input.deltaV_max_percent) {
    warnings.push(`ΔV=${deltaV_percent.toFixed(2)}% supera limite ${input.deltaV_max_percent}%`);
  }

  const I_check = input.I_protection ?? input.I_design;
  if (Iz_corrected < I_check) {
    warnings.push(`Portata ${Iz_corrected.toFixed(1)}A insufficiente vs ${I_check.toFixed(1)}A`);
  }

  if (isDC && input.I_protection) {
    notes.push(`Fusibili stringa necessari (Np>=2) rating ≥${input.I_protection.toFixed(1)}A`);
  }

  return {
    segment_id: input.segment_id,
    system: input.system,
    length_m: input.length_m,
    cable_family: cableData.family,
    section_mm2: selectedSection,
    deltaV_percent: parseFloat(deltaV_percent.toFixed(2)),
    Iz_corrected_A: parseFloat(Iz_corrected.toFixed(1)),
    I_required_A: parseFloat((input.I_protection ?? input.I_design).toFixed(1)),
    margine_Iz_percent: parseFloat(margine_Iz_percent.toFixed(1)),
    K: {
      KT: parseFloat(KT.toFixed(2)),
      KG: parseFloat(KG.toFixed(2)),
      Kposa: parseFloat(Kposa.toFixed(2)),
    },
    notes,
    warnings,
    posing: input.posing,
    temp_ambient_C: input.temp_ambient_C,
    grouping: input.grouping,
    deltaV_max_percent: input.deltaV_max_percent,
  };
}

export function getDefaultCableInputs(
  segment_id: string,
  from_type: string,
  to_type: string,
  inputs: any,
  results: any
): Partial<CableInputData> {
  const isDCSegment = from_type === 'pv_string' || from_type === 'combiner' || to_type === 'inverter';
  const isStringSegment = from_type === 'pv_string';

  let system: SystemType = 'AC_3PH';
  let deltaV_max_percent = 2.0;
  let temp_ambient_C = 40;
  let V_ref = 400;
  let I_design = 10;

  if (isDCSegment) {
    system = 'DC';
    if (isStringSegment) {
      deltaV_max_percent = 1.5;
      temp_ambient_C = 70;
    } else {
      deltaV_max_percent = 2.0;
      temp_ambient_C = 40;
    }

    const mpptResults = results?.mppts?.[0];
    if (mpptResults) {
      const proposal = mpptResults.proposals[mpptResults.selected_index];
      if (proposal) {
        V_ref = proposal.Vmp_string_Tmax_V;
        I_design = proposal.Istring_mpp_A;
      }
    }
  } else {
    system = 'AC_3PH';
    deltaV_max_percent = 2.0;
    temp_ambient_C = 40;
    V_ref = 400;

    if (inputs?.inverter) {
      I_design = inputs.inverter.Pac_nom_W / (Math.sqrt(3) * 400 * 0.95);
    }
  }

  return {
    segment_id,
    system,
    length_m: 10,
    posing: 'canale' as CablePosing,
    temp_ambient_C,
    grouping: 2,
    deltaV_max_percent,
    V_ref,
    I_design,
  };
}
