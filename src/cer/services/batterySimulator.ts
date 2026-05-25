/**
 * Battery storage simulator for CER energy calculations
 *
 * Simulates hour-by-hour battery charge/discharge cycles to optimize self-consumption
 * and energy sharing within the CER community.
 */

export interface BatteryConfig {
  capacityKwh: number;
  roundtripEfficiency: number; // 0-1 (e.g., 0.9 for 90%)
  enabled: boolean;
}

export interface BatterySimulationInput {
  hourlyProduction: number[]; // kWh per hour (8760 values)
  battery: BatteryConfig;
}

export interface BatterySimulationOutput {
  hourlyExport: number[]; // kWh exported to grid after battery (8760 values)
  hourlySoc: number[]; // Battery state of charge % (0-100) for each hour
  totalCharged: number; // Total kWh charged during year
  totalDischarged: number; // Total kWh discharged during year
  energyStoredByBattery: number; // Net energy moved through battery
}

/**
 * Simulate battery operation over 8760 hours
 *
 * Strategy:
 * 1. When production > 0: charge battery with excess energy
 * 2. Battery charges up to capacity with roundtrip efficiency losses
 * 3. Remaining production is exported to grid
 * 4. Battery does NOT discharge in this simple model (unit is pure producer)
 */
export function simulateBattery(input: BatterySimulationInput): BatterySimulationOutput {
  const { hourlyProduction, battery } = input;

  if (!battery.enabled || battery.capacityKwh <= 0) {
    // No battery: export all production directly
    return {
      hourlyExport: [...hourlyProduction],
      hourlySoc: Array(8760).fill(0),
      totalCharged: 0,
      totalDischarged: 0,
      energyStoredByBattery: 0,
    };
  }

  const hourlyExport: number[] = [];
  const hourlySoc: number[] = [];
  let soc = 0; // State of charge in kWh (not percentage)
  let totalCharged = 0;
  let totalDischarged = 0;

  for (let hour = 0; hour < 8760; hour++) {
    const production = hourlyProduction[hour];

    // Try to charge battery with available production
    const maxCharge = Math.max(0, battery.capacityKwh - soc);
    const chargeAmount = Math.min(production, maxCharge);
    const actualCharge = chargeAmount * battery.roundtripEfficiency; // Apply efficiency loss

    soc += actualCharge;
    totalCharged += actualCharge;

    // Export remaining production (production - charged amount)
    const exported = production - chargeAmount;
    hourlyExport.push(exported);

    // Store SoC percentage
    const socPercent = (soc / battery.capacityKwh) * 100;
    hourlySoc.push(Math.min(100, Math.max(0, socPercent)));
  }

  return {
    hourlyExport,
    hourlySoc,
    totalCharged,
    totalDischarged,
    energyStoredByBattery: totalCharged,
  };
}

/**
 * Advanced battery simulation with discharge support
 *
 * This version allows battery to discharge to meet local load or CER demand
 * More complex strategy for prosumers or storage optimization
 */
export function simulateBatteryWithDischarge(
  hourlyProduction: number[],
  hourlyLocalLoad: number[],
  battery: BatteryConfig
): BatterySimulationOutput {
  if (!battery.enabled || battery.capacityKwh <= 0) {
    return {
      hourlyExport: [...hourlyProduction],
      hourlySoc: Array(8760).fill(0),
      totalCharged: 0,
      totalDischarged: 0,
      energyStoredByBattery: 0,
    };
  }

  const hourlyExport: number[] = [];
  const hourlySoc: number[] = [];
  let soc = 0;
  let totalCharged = 0;
  let totalDischarged = 0;

  for (let hour = 0; hour < 8760; hour++) {
    const production = hourlyProduction[hour];
    const load = hourlyLocalLoad[hour];
    const netProduction = production - load;

    if (netProduction > 0) {
      // Excess production: charge battery
      const maxCharge = Math.max(0, battery.capacityKwh - soc);
      const chargeAmount = Math.min(netProduction, maxCharge);
      const actualCharge = chargeAmount * battery.roundtripEfficiency;

      soc += actualCharge;
      totalCharged += actualCharge;

      // Export remaining excess
      const exported = netProduction - chargeAmount;
      hourlyExport.push(exported);
    } else {
      // Load exceeds production: try to discharge battery
      const deficit = Math.abs(netProduction);
      const availableDischarge = soc;
      const dischargeAmount = Math.min(deficit, availableDischarge);
      const actualDischarge = dischargeAmount * battery.roundtripEfficiency;

      soc -= dischargeAmount;
      totalDischarged += actualDischarge;

      // If battery can't cover all deficit, import from grid
      const remainingDeficit = deficit - actualDischarge;
      hourlyExport.push(-remainingDeficit); // Negative = import
    }

    // Store SoC percentage
    const socPercent = (soc / battery.capacityKwh) * 100;
    hourlySoc.push(Math.min(100, Math.max(0, socPercent)));
  }

  return {
    hourlyExport,
    hourlySoc,
    totalCharged,
    totalDischarged,
    energyStoredByBattery: totalCharged + totalDischarged,
  };
}
