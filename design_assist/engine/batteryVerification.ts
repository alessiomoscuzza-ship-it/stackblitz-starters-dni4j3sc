import type { BatteryData, InverterData } from '../types';

export interface BatteryVerificationResult {
  compatible: boolean;
  voltage_check: {
    valid: boolean;
    V_nom: number;
    V_range_battery: [number, number];
    V_range_inverter: [number, number];
    message: string;
  };
  current_check: {
    valid: boolean;
    I_charge_battery: number;
    I_discharge_battery: number;
    I_max_inverter: number;
    message: string;
  };
  power_check: {
    valid: boolean;
    P_battery_max_W: number;
    P_inverter_channel_W: number;
    message: string;
  };
  energy_metrics: {
    E_nominal_kWh: number;
    E_usable_kWh: number;
    E_effective_kWh: number;
    DOD_percent: number;
    efficiency_percent: number;
  };
  sizing_analysis: {
    ratio_kWh_per_kW: number;
    category: 'undersized' | 'balanced' | 'oversized' | 'backup';
    message: string;
  };
  warnings: string[];
  errors: string[];
}

export function verifyBatteryCompatibility(
  battery: BatteryData,
  inverter: InverterData,
  Pfv_nom_W: number
): BatteryVerificationResult {
  const warnings: string[] = [];
  const errors: string[] = [];

  if (!battery.present) {
    return {
      compatible: true,
      voltage_check: {
        valid: true,
        V_nom: 0,
        V_range_battery: [0, 0],
        V_range_inverter: [0, 0],
        message: 'Nessuna batteria configurata',
      },
      current_check: {
        valid: true,
        I_charge_battery: 0,
        I_discharge_battery: 0,
        I_max_inverter: 0,
        message: 'Nessuna batteria configurata',
      },
      power_check: {
        valid: true,
        P_battery_max_W: 0,
        P_inverter_channel_W: 0,
        message: 'Nessuna batteria configurata',
      },
      energy_metrics: {
        E_nominal_kWh: 0,
        E_usable_kWh: 0,
        E_effective_kWh: 0,
        DOD_percent: 0,
        efficiency_percent: 0,
      },
      sizing_analysis: {
        ratio_kWh_per_kW: 0,
        category: 'balanced',
        message: 'Nessuna batteria presente',
      },
      warnings: [],
      errors: [],
    };
  }

  if (battery.coupling === 'AC-coupled') {
    warnings.push('Batteria AC-coupled: verifiche di compatibilità limitate (gestita da inverter dedicato)');
    return createACCoupledResult(battery, Pfv_nom_W, warnings);
  }

  if (!inverter.hybrid) {
    errors.push('ERRORE CRITICO: Batteria configurata ma inverter NON è ibrido');
    return createIncompatibleResult(battery, errors);
  }

  const voltageCheck = verifyVoltageCompatibility(battery, inverter);
  const currentCheck = verifyCurrentCompatibility(battery, inverter);
  const powerCheck = verifyPowerCompatibility(battery, inverter);
  const energyMetrics = calculateEnergyMetrics(battery);
  const sizingAnalysis = analyzeSizing(energyMetrics.E_usable_kWh, Pfv_nom_W);

  if (!voltageCheck.valid) {
    errors.push(voltageCheck.message);
  }
  if (!currentCheck.valid) {
    warnings.push(currentCheck.message);
  }
  if (!powerCheck.valid) {
    warnings.push(powerCheck.message);
  }

  if (sizingAnalysis.category === 'undersized') {
    warnings.push(sizingAnalysis.message);
  } else if (sizingAnalysis.category === 'oversized') {
    warnings.push(sizingAnalysis.message);
  }

  const compatible = voltageCheck.valid && currentCheck.valid && powerCheck.valid;

  return {
    compatible,
    voltage_check: voltageCheck,
    current_check: currentCheck,
    power_check: powerCheck,
    energy_metrics: energyMetrics,
    sizing_analysis: sizingAnalysis,
    warnings,
    errors,
  };
}

function verifyVoltageCompatibility(
  battery: BatteryData,
  inverter: InverterData
): BatteryVerificationResult['voltage_check'] {
  if (!inverter.Vbatt_min_V || !inverter.Vbatt_max_V) {
    return {
      valid: false,
      V_nom: battery.V_nom_V,
      V_range_battery: [battery.V_min_V, battery.V_max_V],
      V_range_inverter: [0, 0],
      message: 'ERRORE: Inverter non ha specifiche canale batteria (Vbatt_min/max non disponibili)',
    };
  }

  const batteryInRange =
    battery.V_nom_V >= inverter.Vbatt_min_V &&
    battery.V_nom_V <= inverter.Vbatt_max_V &&
    battery.V_min_V >= inverter.Vbatt_min_V &&
    battery.V_max_V <= inverter.Vbatt_max_V;

  if (!batteryInRange) {
    return {
      valid: false,
      V_nom: battery.V_nom_V,
      V_range_battery: [battery.V_min_V, battery.V_max_V],
      V_range_inverter: [inverter.Vbatt_min_V, inverter.Vbatt_max_V],
      message: `ERRORE: Tensione batteria fuori range inverter (${battery.V_nom_V} V nominale, range ${battery.V_min_V}-${battery.V_max_V} V vs inverter ${inverter.Vbatt_min_V}-${inverter.Vbatt_max_V} V)`,
    };
  }

  return {
    valid: true,
    V_nom: battery.V_nom_V,
    V_range_battery: [battery.V_min_V, battery.V_max_V],
    V_range_inverter: [inverter.Vbatt_min_V, inverter.Vbatt_max_V],
    message: `✓ Tensione compatibile: ${battery.V_nom_V} V nominale in range [${inverter.Vbatt_min_V}-${inverter.Vbatt_max_V}] V`,
  };
}

function verifyCurrentCompatibility(
  battery: BatteryData,
  inverter: InverterData
): BatteryVerificationResult['current_check'] {
  if (!inverter.Ibatt_max_A) {
    return {
      valid: true,
      I_charge_battery: battery.I_charge_max_A,
      I_discharge_battery: battery.I_discharge_max_A,
      I_max_inverter: 0,
      message: 'Limite corrente inverter non specificato (verifica manuale necessaria)',
    };
  }

  const I_max = Math.max(battery.I_charge_max_A, battery.I_discharge_max_A);
  const limited = I_max > inverter.Ibatt_max_A;

  if (limited) {
    const margin_percent = ((inverter.Ibatt_max_A - I_max) / I_max) * 100;
    return {
      valid: true,
      I_charge_battery: battery.I_charge_max_A,
      I_discharge_battery: battery.I_discharge_max_A,
      I_max_inverter: inverter.Ibatt_max_A,
      message: `⚠️ Corrente batteria limitata da inverter: ${I_max} A batteria > ${inverter.Ibatt_max_A} A inverter (limitazione ${Math.abs(margin_percent).toFixed(1)}%)`,
    };
  }

  return {
    valid: true,
    I_charge_battery: battery.I_charge_max_A,
    I_discharge_battery: battery.I_discharge_max_A,
    I_max_inverter: inverter.Ibatt_max_A,
    message: `✓ Corrente compatibile: max ${I_max} A ≤ ${inverter.Ibatt_max_A} A limite inverter`,
  };
}

function verifyPowerCompatibility(
  battery: BatteryData,
  inverter: InverterData
): BatteryVerificationResult['power_check'] {
  const P_batt_charge = battery.V_nom_V * battery.I_charge_max_A;
  const P_batt_discharge = battery.V_nom_V * battery.I_discharge_max_A;
  const P_batt_max = Math.max(P_batt_charge, P_batt_discharge);

  if (!inverter.Pbatt_max_W) {
    return {
      valid: true,
      P_battery_max_W: P_batt_max,
      P_inverter_channel_W: 0,
      message: `Potenza batteria: ${(P_batt_max / 1000).toFixed(1)} kW (limite canale inverter non specificato)`,
    };
  }

  const limited = P_batt_max > inverter.Pbatt_max_W;

  if (limited) {
    const margin_percent = ((inverter.Pbatt_max_W - P_batt_max) / P_batt_max) * 100;
    return {
      valid: true,
      P_battery_max_W: P_batt_max,
      P_inverter_channel_W: inverter.Pbatt_max_W,
      message: `⚠️ Potenza batteria limitata: ${(P_batt_max / 1000).toFixed(1)} kW > ${(inverter.Pbatt_max_W / 1000).toFixed(1)} kW canale inverter (limitazione ${Math.abs(margin_percent).toFixed(1)}%)`,
    };
  }

  return {
    valid: true,
    P_battery_max_W: P_batt_max,
    P_inverter_channel_W: inverter.Pbatt_max_W,
    message: `✓ Potenza compatibile: ${(P_batt_max / 1000).toFixed(1)} kW ≤ ${(inverter.Pbatt_max_W / 1000).toFixed(1)} kW limite canale`,
  };
}

function calculateEnergyMetrics(battery: BatteryData): BatteryVerificationResult['energy_metrics'] {
  const E_nominal_kWh = battery.capacity_kWh;
  const DOD_fraction = battery.DOD_percent / 100;
  const efficiency_fraction = battery.efficiency_roundtrip_percent / 100;

  const E_usable_kWh = E_nominal_kWh * DOD_fraction;
  const E_effective_kWh = E_usable_kWh * efficiency_fraction;

  return {
    E_nominal_kWh,
    E_usable_kWh,
    E_effective_kWh,
    DOD_percent: battery.DOD_percent,
    efficiency_percent: battery.efficiency_roundtrip_percent,
  };
}

function analyzeSizing(
  E_usable_kWh: number,
  Pfv_nom_W: number
): BatteryVerificationResult['sizing_analysis'] {
  const Pfv_kW = Pfv_nom_W / 1000;
  const ratio = E_usable_kWh / Pfv_kW;

  let category: 'undersized' | 'balanced' | 'oversized' | 'backup';
  let message: string;

  if (ratio < 0.5) {
    category = 'undersized';
    message = `⚠️ Batteria sottodimensionata: ${ratio.toFixed(2)} kWh/kW (<0.5 h autonomia). Considerare aumento capacità.`;
  } else if (ratio >= 0.5 && ratio <= 1.5) {
    category = 'balanced';
    message = `✓ Dimensionamento equilibrato: ${ratio.toFixed(2)} kWh/kW (autonomia giornaliera standard)`;
  } else if (ratio > 1.5 && ratio <= 3.0) {
    category = 'oversized';
    message = `⚠️ Batteria sovradimensionata: ${ratio.toFixed(2)} kWh/kW (>1.5 h). Verificare convenienza economica.`;
  } else {
    category = 'backup';
    message = `Configurazione backup/off-grid: ${ratio.toFixed(2)} kWh/kW (autonomia estesa ${ratio.toFixed(1)} h)`;
  }

  return {
    ratio_kWh_per_kW: ratio,
    category,
    message,
  };
}

function createACCoupledResult(
  battery: BatteryData,
  Pfv_nom_W: number,
  warnings: string[]
): BatteryVerificationResult {
  const energyMetrics = calculateEnergyMetrics(battery);
  const sizingAnalysis = analyzeSizing(energyMetrics.E_usable_kWh, Pfv_nom_W);

  return {
    compatible: true,
    voltage_check: {
      valid: true,
      V_nom: battery.V_nom_V,
      V_range_battery: [battery.V_min_V, battery.V_max_V],
      V_range_inverter: [0, 0],
      message: 'AC-coupled: gestione tensione lato AC',
    },
    current_check: {
      valid: true,
      I_charge_battery: battery.I_charge_max_A,
      I_discharge_battery: battery.I_discharge_max_A,
      I_max_inverter: 0,
      message: 'AC-coupled: gestione corrente su inverter dedicato',
    },
    power_check: {
      valid: true,
      P_battery_max_W: battery.V_nom_V * Math.max(battery.I_charge_max_A, battery.I_discharge_max_A),
      P_inverter_channel_W: 0,
      message: 'AC-coupled: potenza gestita indipendentemente',
    },
    energy_metrics: energyMetrics,
    sizing_analysis: sizingAnalysis,
    warnings,
    errors: [],
  };
}

function createIncompatibleResult(battery: BatteryData, errors: string[]): BatteryVerificationResult {
  return {
    compatible: false,
    voltage_check: {
      valid: false,
      V_nom: battery.V_nom_V,
      V_range_battery: [battery.V_min_V, battery.V_max_V],
      V_range_inverter: [0, 0],
      message: 'Inverter non ibrido: impossibile collegare batteria DC',
    },
    current_check: {
      valid: false,
      I_charge_battery: battery.I_charge_max_A,
      I_discharge_battery: battery.I_discharge_max_A,
      I_max_inverter: 0,
      message: 'Inverter non ibrido',
    },
    power_check: {
      valid: false,
      P_battery_max_W: 0,
      P_inverter_channel_W: 0,
      message: 'Inverter non ibrido',
    },
    energy_metrics: {
      E_nominal_kWh: battery.capacity_kWh,
      E_usable_kWh: 0,
      E_effective_kWh: 0,
      DOD_percent: battery.DOD_percent,
      efficiency_percent: battery.efficiency_roundtrip_percent,
    },
    sizing_analysis: {
      ratio_kWh_per_kW: 0,
      category: 'balanced',
      message: 'Verifica impossibile: inverter non compatibile',
    },
    warnings: [],
    errors,
  };
}
