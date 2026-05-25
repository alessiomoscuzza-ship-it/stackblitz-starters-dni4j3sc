import type { BatteryData } from '../types';

export interface EnergyFlowResult {
  daily_production_kWh: number;
  consumption_daily_kWh: number;
  without_battery: {
    self_consumption_kWh: number;
    grid_export_kWh: number;
    grid_import_kWh: number;
    self_sufficiency_percent: number;
    self_consumption_rate_percent: number;
  };
  with_battery: {
    self_consumption_kWh: number;
    grid_export_kWh: number;
    grid_import_kWh: number;
    self_sufficiency_percent: number;
    self_consumption_rate_percent: number;
    battery_cycles_per_year: number;
    energy_through_battery_kWh: number;
  };
  improvement: {
    self_sufficiency_increase_percent: number;
    self_consumption_increase_percent: number;
    grid_import_reduction_kWh: number;
    grid_import_reduction_percent: number;
  };
}

export function calculateEnergyFlows(
  annual_production_kWh: number,
  annual_consumption_kWh: number,
  battery: BatteryData,
  pv_profile: number[] = [],
  consumption_profile: number[] = []
): EnergyFlowResult {
  const daily_production_kWh = annual_production_kWh / 365;
  const consumption_daily_kWh = annual_consumption_kWh / 365;

  const withoutBattery = calculateWithoutBattery(
    daily_production_kWh,
    consumption_daily_kWh,
    pv_profile,
    consumption_profile
  );

  let withBattery = withoutBattery;
  if (battery.present) {
    withBattery = calculateWithBattery(
      daily_production_kWh,
      consumption_daily_kWh,
      battery,
      pv_profile,
      consumption_profile
    );
  }

  const improvement = {
    self_sufficiency_increase_percent:
      withBattery.self_sufficiency_percent - withoutBattery.self_sufficiency_percent,
    self_consumption_increase_percent:
      withBattery.self_consumption_rate_percent - withoutBattery.self_consumption_rate_percent,
    grid_import_reduction_kWh: withoutBattery.grid_import_kWh - withBattery.grid_import_kWh,
    grid_import_reduction_percent:
      ((withoutBattery.grid_import_kWh - withBattery.grid_import_kWh) /
        withoutBattery.grid_import_kWh) *
      100,
  };

  return {
    daily_production_kWh,
    consumption_daily_kWh,
    without_battery: withoutBattery,
    with_battery: withBattery,
    improvement,
  };
}

function calculateWithoutBattery(
  daily_production_kWh: number,
  consumption_daily_kWh: number,
  pv_profile: number[],
  consumption_profile: number[]
): EnergyFlowResult['without_battery'] {
  if (pv_profile.length === 0 || consumption_profile.length === 0) {
    return estimateWithoutBatterySimple(daily_production_kWh, consumption_daily_kWh);
  }

  return simulateWithoutBattery(pv_profile, consumption_profile);
}

function estimateWithoutBatterySimple(
  daily_production_kWh: number,
  consumption_daily_kWh: number
): EnergyFlowResult['without_battery'] {
  const simultaneity_factor = 0.3;

  const self_consumption_kWh = Math.min(
    daily_production_kWh * simultaneity_factor,
    consumption_daily_kWh
  );

  const grid_export_kWh = daily_production_kWh - self_consumption_kWh;
  const grid_import_kWh = consumption_daily_kWh - self_consumption_kWh;

  const self_sufficiency_percent = (self_consumption_kWh / consumption_daily_kWh) * 100;
  const self_consumption_rate_percent = (self_consumption_kWh / daily_production_kWh) * 100;

  return {
    self_consumption_kWh,
    grid_export_kWh,
    grid_import_kWh,
    self_sufficiency_percent,
    self_consumption_rate_percent,
  };
}

function simulateWithoutBattery(
  pv_profile: number[],
  consumption_profile: number[]
): EnergyFlowResult['without_battery'] {
  let self_consumption_kWh = 0;
  let grid_export_kWh = 0;
  let grid_import_kWh = 0;

  for (let i = 0; i < Math.min(pv_profile.length, consumption_profile.length); i++) {
    const pv = pv_profile[i];
    const load = consumption_profile[i];

    if (pv >= load) {
      self_consumption_kWh += load;
      grid_export_kWh += pv - load;
    } else {
      self_consumption_kWh += pv;
      grid_import_kWh += load - pv;
    }
  }

  const total_production = pv_profile.reduce((sum, val) => sum + val, 0);
  const total_consumption = consumption_profile.reduce((sum, val) => sum + val, 0);

  const self_sufficiency_percent = (self_consumption_kWh / total_consumption) * 100;
  const self_consumption_rate_percent = (self_consumption_kWh / total_production) * 100;

  return {
    self_consumption_kWh,
    grid_export_kWh,
    grid_import_kWh,
    self_sufficiency_percent,
    self_consumption_rate_percent,
  };
}

function calculateWithBattery(
  daily_production_kWh: number,
  consumption_daily_kWh: number,
  battery: BatteryData,
  pv_profile: number[],
  consumption_profile: number[]
): EnergyFlowResult['with_battery'] {
  if (pv_profile.length === 0 || consumption_profile.length === 0) {
    return estimateWithBatterySimple(daily_production_kWh, consumption_daily_kWh, battery);
  }

  return simulateWithBattery(pv_profile, consumption_profile, battery);
}

function estimateWithBatterySimple(
  daily_production_kWh: number,
  consumption_daily_kWh: number,
  battery: BatteryData
): EnergyFlowResult['with_battery'] {
  const DOD_fraction = battery.DOD_percent / 100;
  const efficiency_fraction = battery.efficiency_roundtrip_percent / 100;
  const usable_capacity_kWh = battery.capacity_kWh * DOD_fraction;

  const simultaneity_factor = 0.3;
  const direct_self_consumption = Math.min(
    daily_production_kWh * simultaneity_factor,
    consumption_daily_kWh
  );

  const surplus = daily_production_kWh - direct_self_consumption;
  const deficit = consumption_daily_kWh - direct_self_consumption;

  const energy_to_battery = Math.min(surplus, usable_capacity_kWh);
  const energy_from_battery = energy_to_battery * efficiency_fraction;

  const battery_coverage = Math.min(energy_from_battery, deficit);

  const self_consumption_kWh = direct_self_consumption + battery_coverage;
  const grid_export_kWh = surplus - energy_to_battery;
  const grid_import_kWh = deficit - battery_coverage;

  const self_sufficiency_percent = (self_consumption_kWh / consumption_daily_kWh) * 100;
  const self_consumption_rate_percent = (self_consumption_kWh / daily_production_kWh) * 100;

  const battery_cycles_per_year = (energy_to_battery * 365) / usable_capacity_kWh;
  const energy_through_battery_kWh = energy_to_battery;

  return {
    self_consumption_kWh,
    grid_export_kWh,
    grid_import_kWh,
    self_sufficiency_percent,
    self_consumption_rate_percent,
    battery_cycles_per_year,
    energy_through_battery_kWh,
  };
}

function simulateWithBattery(
  pv_profile: number[],
  consumption_profile: number[],
  battery: BatteryData
): EnergyFlowResult['with_battery'] {
  const DOD_fraction = battery.DOD_percent / 100;
  const efficiency = battery.efficiency_roundtrip_percent / 100;
  const usable_capacity_kWh = battery.capacity_kWh * DOD_fraction;

  let battery_soc_kWh = usable_capacity_kWh * 0.5;
  let self_consumption_kWh = 0;
  let grid_export_kWh = 0;
  let grid_import_kWh = 0;
  let total_battery_charge = 0;
  let total_battery_discharge = 0;

  for (let i = 0; i < Math.min(pv_profile.length, consumption_profile.length); i++) {
    const pv = pv_profile[i];
    const load = consumption_profile[i];
    const net = pv - load;

    if (net > 0) {
      self_consumption_kWh += load;

      const available_battery_space = usable_capacity_kWh - battery_soc_kWh;
      const charge_power = Math.min(net, available_battery_space);
      battery_soc_kWh += charge_power;
      total_battery_charge += charge_power;

      grid_export_kWh += net - charge_power;
    } else {
      const deficit = Math.abs(net);
      self_consumption_kWh += pv;

      const available_battery_energy = battery_soc_kWh;
      const discharge_power = Math.min(deficit, available_battery_energy);
      const effective_discharge = discharge_power * efficiency;

      battery_soc_kWh -= discharge_power;
      total_battery_discharge += discharge_power;

      const covered_by_battery = Math.min(effective_discharge, deficit);
      self_consumption_kWh += covered_by_battery;

      grid_import_kWh += deficit - covered_by_battery;
    }
  }

  const total_production = pv_profile.reduce((sum, val) => sum + val, 0);
  const total_consumption = consumption_profile.reduce((sum, val) => sum + val, 0);

  const self_sufficiency_percent = (self_consumption_kWh / total_consumption) * 100;
  const self_consumption_rate_percent = (self_consumption_kWh / total_production) * 100;

  const battery_cycles_per_year = (total_battery_discharge * 365) / usable_capacity_kWh;
  const energy_through_battery_kWh = total_battery_charge;

  return {
    self_consumption_kWh,
    grid_export_kWh,
    grid_import_kWh,
    self_sufficiency_percent,
    self_consumption_rate_percent,
    battery_cycles_per_year,
    energy_through_battery_kWh,
  };
}
