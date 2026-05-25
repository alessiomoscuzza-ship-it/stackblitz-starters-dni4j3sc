import type {
  SectionAData,
  SectionBData,
  SectionCData,
  SectionDResults,
  PanelInverterVerification,
  InverterBatteryVerification,
  CableSegmentVerification,
  ModuleData,
  InverterData,
  BatteryData,
  CableSegmentInput,
} from '../types';

export function verifyPanelInverterCompatibility(
  modules: ModuleData,
  inverter: InverterData,
  siteData: { Tmin_C: number; Tmax_C: number }
): PanelInverterVerification {
  const issues: string[] = [];
  const totalModules = modules.quantity;

  const Vmp_at_Tmax = modules.Vmpp_V * (1 + modules.gamma_Vmp_perC * (siteData.Tmax_C - 25) / 100);
  const Voc_at_Tmin = modules.Voc_V * (1 + modules.gamma_Voc_perC * (siteData.Tmin_C - 25) / 100);

  const totalInputs = inverter.n_mppt * inverter.inputs_per_mppt;

  let bestConfig = null;
  let minIssues = Infinity;

  for (let Ns = 1; Ns <= 30; Ns++) {
    const Vmp_string = Vmp_at_Tmax * Ns;
    const Voc_string = Voc_at_Tmin * Ns;

    if (Voc_string > inverter.Vdc_max_V) continue;
    if (Vmp_string < inverter.Vmp_min_V || Vmp_string > inverter.Vmp_max_V) continue;

    const modulesPerString = Ns;
    const maxStrings = Math.floor(totalModules / modulesPerString);

    if (maxStrings === 0) continue;

    const stringsPerMppt = Math.ceil(maxStrings / inverter.n_mppt);
    const Istring = modules.Impp_A;

    if (Istring * stringsPerMppt > inverter.Iin_max_A_per_mppt) continue;

    const configIssues: string[] = [];
    const within_vmp_range = Vmp_string >= inverter.Vmp_min_V && Vmp_string <= inverter.Vmp_max_V;
    const within_voc_limit = Voc_string <= inverter.Vdc_max_V;
    const within_current_limit = Istring * stringsPerMppt <= inverter.Iin_max_A_per_mppt;

    if (!within_vmp_range) configIssues.push(`Vmp fuori range (${Vmp_string.toFixed(1)}V)`);
    if (!within_voc_limit) configIssues.push(`Voc supera limite (${Voc_string.toFixed(1)}V)`);
    if (!within_current_limit) configIssues.push(`Corrente MPPT superata`);

    if (configIssues.length < minIssues) {
      minIssues = configIssues.length;

      const stringsConfig = [];
      let remainingStrings = maxStrings;

      for (let mppt = 0; mppt < inverter.n_mppt; mppt++) {
        const stringsThisMppt = Math.min(stringsPerMppt, remainingStrings);
        if (stringsThisMppt > 0) {
          stringsConfig.push({
            mppt_id: mppt + 1,
            Ns: Ns,
            Np: stringsThisMppt,
            Vmp_string_V: Vmp_string,
            Voc_string_V: Voc_string,
            Istring_A: Istring,
            within_vmp_range,
            within_voc_limit,
            within_current_limit,
          });
          remainingStrings -= stringsThisMppt;
        }
      }

      const totalPowerDC = totalModules * modules.Pmpp_W;
      const dcAcRatio = totalPowerDC / inverter.Pac_nom_W;

      bestConfig = {
        total_modules: totalModules,
        strings_per_mppt: stringsConfig,
        total_power_dc_W: totalPowerDC,
        total_power_ac_W: inverter.Pac_nom_W,
        dc_ac_ratio: dcAcRatio,
      };

      if (configIssues.length === 0) break;
    }
  }

  if (!bestConfig) {
    issues.push('Impossibile trovare configurazione compatibile');
    return {
      inverter_id: inverter.id,
      inverter_name: `${inverter.make} ${inverter.model}`,
      compatible: false,
      issues,
      details: {
        total_modules: totalModules,
        strings_per_mppt: [],
        total_power_dc_W: 0,
        total_power_ac_W: inverter.Pac_nom_W,
        dc_ac_ratio: 0,
      },
    };
  }

  const allStringsOk = bestConfig.strings_per_mppt.every(
    (s) => s.within_vmp_range && s.within_voc_limit && s.within_current_limit
  );

  if (!allStringsOk) {
    bestConfig.strings_per_mppt.forEach((s, idx) => {
      if (!s.within_vmp_range) issues.push(`MPPT${idx + 1}: Vmp fuori range`);
      if (!s.within_voc_limit) issues.push(`MPPT${idx + 1}: Voc supera limite`);
      if (!s.within_current_limit) issues.push(`MPPT${idx + 1}: Corrente superata`);
    });
  }

  if (bestConfig.dc_ac_ratio < 0.8 || bestConfig.dc_ac_ratio > 1.4) {
    issues.push(`DC/AC ratio non ottimale: ${bestConfig.dc_ac_ratio.toFixed(2)}`);
  }

  return {
    inverter_id: inverter.id,
    inverter_name: `${inverter.make} ${inverter.model}`,
    compatible: allStringsOk && issues.length === 0,
    issues,
    details: bestConfig,
  };
}

export function verifyInverterBatteryCompatibility(
  inverter: InverterData,
  battery: BatteryData,
  batteryIndex: number
): InverterBatteryVerification {
  const issues: string[] = [];

  if (battery.coupling === 'AC-coupled') {
    return {
      inverter_id: inverter.id,
      battery_index: batteryIndex,
      compatible: true,
      issues: ['Batteria AC-coupled: verifica indipendente da inverter FV'],
      details: {
        battery_voltage_V: battery.V_nom_V,
        within_voltage_range: true,
        battery_current_A: 0,
        within_current_limit: true,
        battery_power_W: 0,
        within_power_limit: true,
      },
    };
  }

  if (!inverter.hybrid) {
    issues.push('Inverter non è di tipo hybrid (richiesto per DC-coupled)');
    return {
      inverter_id: inverter.id,
      battery_index: batteryIndex,
      compatible: false,
      issues,
      details: {
        battery_voltage_V: battery.V_nom_V,
        within_voltage_range: false,
        battery_current_A: battery.I_charge_max_A,
        within_current_limit: false,
        battery_power_W: battery.capacity_kWh * 1000,
        within_power_limit: false,
      },
    };
  }

  const within_voltage_range =
    battery.V_nom_V >= (inverter.Vbatt_min_V || 0) &&
    battery.V_nom_V <= (inverter.Vbatt_max_V || 1000);

  const within_current_limit =
    battery.I_charge_max_A <= (inverter.Ibatt_max_A || 100) &&
    battery.I_discharge_max_A <= (inverter.Ibatt_max_A || 100);

  const batteryPower = Math.max(
    battery.V_nom_V * battery.I_charge_max_A,
    battery.V_nom_V * battery.I_discharge_max_A
  );

  const within_power_limit = batteryPower <= (inverter.Pbatt_max_W || 10000);

  if (!within_voltage_range) {
    issues.push(
      `Tensione batteria ${battery.V_nom_V}V fuori range [${inverter.Vbatt_min_V}-${inverter.Vbatt_max_V}V]`
    );
  }

  if (!within_current_limit) {
    issues.push(
      `Corrente batteria (carica: ${battery.I_charge_max_A}A, scarica: ${battery.I_discharge_max_A}A) supera limite ${inverter.Ibatt_max_A}A`
    );
  }

  if (!within_power_limit) {
    issues.push(
      `Potenza batteria ${(batteryPower / 1000).toFixed(1)}kW supera limite ${((inverter.Pbatt_max_W || 0) / 1000).toFixed(1)}kW`
    );
  }

  return {
    inverter_id: inverter.id,
    battery_index: batteryIndex,
    compatible: within_voltage_range && within_current_limit && within_power_limit,
    issues,
    details: {
      battery_voltage_V: battery.V_nom_V,
      within_voltage_range,
      battery_current_A: Math.max(battery.I_charge_max_A, battery.I_discharge_max_A),
      within_current_limit,
      battery_power_W: batteryPower,
      within_power_limit,
    },
  };
}

export function verifyCableSegment(
  segment: CableSegmentInput,
  designCurrent: number,
  referenceVoltage: number,
  maxVoltageDrop: number = 3.0
): CableSegmentVerification {
  const issues: string[] = [];
  const warnings: string[] = [];

  const availableSections = [1.5, 2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95, 120, 150, 185, 240];

  const KT_factors: Record<number, number> = {
    10: 1.22,
    20: 1.12,
    25: 1.0,
    30: 0.91,
    35: 0.82,
    40: 0.71,
    45: 0.58,
    50: 0.41,
  };

  const KG_factors: Record<number, number> = {
    1: 1.0,
    2: 0.8,
    3: 0.7,
    4: 0.65,
    5: 0.6,
    6: 0.57,
    9: 0.52,
  };

  const Kposa_factors = {
    aria: 1.0,
    canale: 0.95,
    interrata: 1.1,
  };

  const tempAmbient = segment.posing === 'interrata' ? 20 : 30;
  const KT = KT_factors[tempAmbient] || 1.0;
  const KG = KG_factors[Math.min(segment.cables_in_conduit, 9)] || 0.5;
  const Kposa = Kposa_factors[segment.posing] || 1.0;

  const Iz_base_per_mm2: Record<number, number> = {
    1.5: 17.5,
    2.5: 24,
    4: 32,
    6: 41,
    10: 57,
    16: 76,
    25: 101,
    35: 125,
    50: 151,
    70: 192,
    95: 232,
    120: 269,
    150: 309,
    185: 353,
    240: 415,
  };

  let selectedSection = 1.5;
  let Iz_corrected = 0;

  for (const section of availableSections) {
    const Iz_base = Iz_base_per_mm2[section] || 0;
    const Iz = Iz_base * KT * KG * Kposa;

    if (Iz >= designCurrent) {
      selectedSection = section;
      Iz_corrected = Iz;
      break;
    }
  }

  if (Iz_corrected === 0) {
    issues.push(`Sezione insufficiente per corrente ${designCurrent.toFixed(1)}A`);
    selectedSection = availableSections[availableSections.length - 1];
    Iz_corrected = (Iz_base_per_mm2[selectedSection] || 0) * KT * KG * Kposa;
  }

  const rho_copper = 0.0178;
  const R_ohm_per_km = (rho_copper * 1000) / selectedSection;
  const R_total_ohm = (R_ohm_per_km / 1000) * segment.length_m;

  const deltaV_V = 2 * designCurrent * R_total_ohm;
  const deltaV_percent = (deltaV_V / referenceVoltage) * 100;

  const current_ok = Iz_corrected >= designCurrent;
  const voltage_drop_ok = deltaV_percent <= maxVoltageDrop;

  if (!current_ok) {
    issues.push(
      `Portata ${Iz_corrected.toFixed(1)}A insufficiente per ${designCurrent.toFixed(1)}A`
    );
  }

  if (!voltage_drop_ok) {
    issues.push(
      `Caduta tensione ${deltaV_percent.toFixed(2)}% supera limite ${maxVoltageDrop}%`
    );
  }

  if (deltaV_percent > maxVoltageDrop * 0.8 && voltage_drop_ok) {
    warnings.push(`Caduta tensione vicina al limite: ${deltaV_percent.toFixed(2)}%`);
  }

  if (Iz_corrected < designCurrent * 1.2 && current_ok) {
    warnings.push(`Margine di corrente ridotto: ${((Iz_corrected / designCurrent - 1) * 100).toFixed(1)}%`);
  }

  return {
    segment_id: segment.id,
    segment_name: segment.name,
    valid: current_ok && voltage_drop_ok,
    issues,
    warnings,
    details: {
      length_m: segment.length_m,
      section_mm2: selectedSection,
      I_design_A: designCurrent,
      Iz_corrected_A: Iz_corrected,
      current_ok,
      deltaV_percent,
      deltaV_max_percent: maxVoltageDrop,
      voltage_drop_ok,
      cable_type: segment.cable_type,
      posing: segment.posing,
    },
  };
}

export function runAllVerifications(
  sectionA: SectionAData,
  sectionB: SectionBData,
  sectionC: SectionCData
): SectionDResults {
  const panelInverterVerifications: PanelInverterVerification[] = [];
  const inverterBatteryVerifications: InverterBatteryVerification[] = [];
  const cableVerifications: CableSegmentVerification[] = [];

  sectionA.inverters.forEach((inverter) => {
    const verification = verifyPanelInverterCompatibility(
      sectionA.modules,
      inverter,
      sectionC.site
    );
    panelInverterVerifications.push(verification);
  });

  sectionA.inverters.forEach((inverter) => {
    sectionA.batteries.forEach((battery, idx) => {
      if (battery.present) {
        const verification = verifyInverterBatteryCompatibility(inverter, battery, idx);
        inverterBatteryVerifications.push(verification);
      }
    });
  });

  sectionB.cable_segments.forEach((segment) => {
    const designCurrent = 50;
    const referenceVoltage = 400;
    const verification = verifyCableSegment(segment, designCurrent, referenceVoltage);
    cableVerifications.push(verification);
  });

  const totalPanels = sectionA.modules.quantity;
  const totalPowerModules = totalPanels * sectionA.modules.Pmpp_W;
  const totalInverters = sectionA.inverters.length;
  const totalPowerInverters = sectionA.inverters.reduce((sum, inv) => sum + inv.Pac_nom_W, 0);
  const totalBatteries = sectionA.batteries.filter((b) => b.present).length;
  const totalCapacityBatteries = sectionA.batteries
    .filter((b) => b.present)
    .reduce((sum, bat) => sum + bat.capacity_kWh, 0);

  const allPanelInverterOk = panelInverterVerifications.every((v) => v.compatible);
  const allInverterBatteryOk = inverterBatteryVerifications.every((v) => v.compatible);
  const allCablesOk = cableVerifications.every((v) => v.valid);

  return {
    panel_inverter_verifications: panelInverterVerifications,
    inverter_battery_verifications: inverterBatteryVerifications,
    cable_verifications: cableVerifications,
    global_summary: {
      total_panels: totalPanels,
      total_power_modules_W: totalPowerModules,
      total_inverters: totalInverters,
      total_power_inverters_W: totalPowerInverters,
      total_batteries: totalBatteries,
      total_capacity_batteries_kWh: totalCapacityBatteries,
      all_verifications_passed: allPanelInverterOk && allInverterBatteryOk && allCablesOk,
    },
  };
}
