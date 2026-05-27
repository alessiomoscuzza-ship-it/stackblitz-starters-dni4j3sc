import type { ScenarioInput, CalculationResult, EnergyFlows, KPIs, Financials } from '../types';
import { generateConsumptionProfile, SOLAR_GENERATION_PROFILE, getPriceTier } from './consumptionProfileService';
import { PROVINCES, MONTHLY_PRODUCTION_DISTRIBUTION, DAYS_IN_MONTH } from './pvProductionService';
import { calculateEnergyTaxation } from './taxationService';

/**
 * Calculates the Internal Rate of Return (IRR) for a series of cash flows.
 * @param cashFlows An array of cash flows, with the initial investment as the first, negative value.
 * @returns The IRR as a percentage, or null if it cannot be found.
 */
export function calculateIRR(cashFlows: number[]): number | null {
    const maxIterations = 100;
    const tolerance = 1e-6;

    let lowerBound = -0.99; // IRR can't be lower than -100%
    let upperBound = 1.0;  // Start with a guess of 100%

    // Check if the sum of cash flows is positive, otherwise IRR is not meaningful
    if (cashFlows.reduce((a, b) => a + b, 0) <= 0) {
        return null;
    }
    
    const npv = (rate: number) => cashFlows.reduce((acc, val, i) => acc + val / Math.pow(1 + rate, i), 0);
    
    let npvAtLower = npv(lowerBound);
    let npvAtUpper = npv(upperBound);
    
    // Expand the search bracket if needed
    for(let i=0; i < 10 && npvAtLower * npvAtUpper > 0; i++) {
        if (Math.abs(npvAtLower) < Math.abs(npvAtUpper)) {
           lowerBound -= (upperBound - lowerBound);
           npvAtLower = npv(lowerBound);
        } else {
           upperBound += (upperBound - lowerBound);
           npvAtUpper = npv(upperBound);
        }
    }
    
    if (npvAtLower * npvAtUpper > 0) return null; // Can't find a bracket with a root

    for (let i = 0; i < maxIterations; i++) {
        const midPoint = (lowerBound + upperBound) / 2;
        const npvAtMid = npv(midPoint);

        if (Math.abs(npvAtMid) < tolerance) {
            return midPoint * 100; // Return as percentage
        }

        if (npvAtMid * npvAtLower > 0) {
            lowerBound = midPoint;
            npvAtLower = npvAtMid;
        } else {
            upperBound = midPoint;
        }
    }

    return null; // Failed to converge
}

export function calculateROI(inputs: ScenarioInput): CalculationResult {
  // 1. Get Generation Profile based on province's macro-area
  const province = PROVINCES.find(p => p.code === inputs.location);
  const macroArea = province ? province.macroArea : 'Centro'; // Fallback to Centro
  const generationProfile = SOLAR_GENERATION_PROFILE[macroArea];

  // 2. Calculate annual & daily base values
  const annualPvProduction = inputs.pvSize * inputs.pvProduction;
  const dailyLoad = inputs.annualConsumption / 365;
  
  // 3. Hourly simulation for a full year to capture seasonal and weekly variations
  let totalDirectSelfConsumption = 0;
  let totalFromBatteryToLoad = 0;
  let totalGridInjection = 0;
  let totalGridWithdrawal = 0;
  let annualSavingsY1 = 0;
  let totalActualPvGeneration = 0;
  
  let batteryEnergy = inputs.hasBattery ? inputs.batterySize * 0.5 : 0; // Start battery at 50%

  for (let day = 0; day < 365; day++) {
    const date = new Date(2024, 0, day + 1); // Use a non-leap year (2024 is leap, but we use fixed DAYS_IN_MONTH)
    const dayOfWeek = date.getDay(); // 0=Sun, 1=Mon,...
    const month = date.getMonth(); // 0-11
    
    // Calculate daily generation potential WITH seasonal variation
    const monthlyProduction = annualPvProduction * MONTHLY_PRODUCTION_DISTRIBUTION[month];
    const dailyPvGenerationPotential = monthlyProduction / DAYS_IN_MONTH[month];

    // Generate the consumption profile for the specific day of the week
    const consumptionProfile = generateConsumptionProfile(inputs.consumptionProfile, dayOfWeek);

    for (let h = 0; h < 24; h++) {
      const load = dailyLoad * (consumptionProfile[h] / 100);

      // Calculate hourly generation with inverter clipping
      // generationProfile[h] is the percentage of daily generation in this hour
      const generationFromPanels = dailyPvGenerationPotential * (generationProfile[h] / 100);

      // Apply inverter clipping
      // generationFromPanels is in kWh (energy in 1 hour)
      // Average power in this hour = generationFromPanels kWh / 1 hour = generationFromPanels kW
      // The inverter limits the power output to inputs.inverterSize kW
      // Therefore, energy output is limited to inputs.inverterSize kW * 1 hour = inputs.inverterSize kWh
      const generation = Math.min(generationFromPanels, inputs.inverterSize);

      totalActualPvGeneration += generation;

      const directSelfConsumption = Math.min(load, generation);
      const excessGeneration = generation - directSelfConsumption;
      let remainingLoad = load - directSelfConsumption;

      // Battery charging (with efficiency losses)
      let toBattery = 0;
      if (inputs.hasBattery && excessGeneration > 0) {
        const emptySpace = inputs.batterySize - batteryEnergy;
        const maxCharge = Math.min(excessGeneration, emptySpace / (inputs.batteryEfficiency / 100));
        toBattery = maxCharge;
        batteryEnergy += maxCharge * (inputs.batteryEfficiency / 100);
      }

      // Battery discharging (with efficiency losses)
      let fromBatteryToLoad = 0;
      if (inputs.hasBattery && remainingLoad > 0) {
        const maxDischarge = Math.min(remainingLoad / (inputs.batteryEfficiency / 100), batteryEnergy);
        batteryEnergy -= maxDischarge;
        fromBatteryToLoad = maxDischarge * (inputs.batteryEfficiency / 100);
      }
      
      const gridInjection = excessGeneration - toBattery;
      const gridWithdrawal = remainingLoad - fromBatteryToLoad;

      totalDirectSelfConsumption += directSelfConsumption;
      totalFromBatteryToLoad += fromBatteryToLoad;
      totalGridInjection += gridInjection;
      totalGridWithdrawal += gridWithdrawal;

      if (inputs.pricingModel !== 'package') {
        let priceForHour = 0;
        if (inputs.pricingModel === 'flat') {
          priceForHour = inputs.energyCostFlat;
        } else { // tiers
          const tier = getPriceTier(dayOfWeek, h);
          priceForHour = { 'F1': inputs.energyCostF1, 'F2': inputs.energyCostF2, 'F3': inputs.energyCostF3 }[tier];
        }
        annualSavingsY1 += (directSelfConsumption + fromBatteryToLoad) * priceForHour;
      }
    }
  }

  if (inputs.pricingModel === 'package') {
      const billBefore = inputs.packageCost + Math.max(0, inputs.annualConsumption - inputs.packageKwh) * inputs.extraKwhCost;
      const billAfter = inputs.packageCost + Math.max(0, totalGridWithdrawal - inputs.packageKwh) * inputs.extraKwhCost;
      annualSavingsY1 = billBefore - billAfter;
  }
  
  const energyFlows: EnergyFlows = {
    pvGeneration: totalActualPvGeneration,
    totalPvGeneration: totalActualPvGeneration, // Same as pvGeneration
    directSelfConsumption: totalDirectSelfConsumption,
    fromBatteryToLoad: totalFromBatteryToLoad,
    gridInjection: totalGridInjection,
    gridWithdrawal: totalGridWithdrawal,
    totalLoad: inputs.annualConsumption,
  };

  const totalProvidedBySystem = energyFlows.directSelfConsumption + energyFlows.fromBatteryToLoad;
  const selfSufficiency = energyFlows.totalLoad > 0 ? (totalProvidedBySystem / energyFlows.totalLoad) * 100 : 0;
  const selfConsumption = energyFlows.pvGeneration > 0 ? (totalProvidedBySystem / energyFlows.pvGeneration) * 100 : 0;
  const kpis: KPIs = { selfSufficiency, selfConsumption };

  // 5. Financials (Projected over useful life)
  const totalCapex = inputs.plantCapex;
  const capexWithVat = totalCapex * (1 + inputs.vatRate / 100);

  const netInvestment = inputs.bonusType === 'fondo_perduto'
    ? capexWithVat - inputs.grantAmount
    : capexWithVat;

  // For taxation classification, use the MINIMUM between panels and inverter
  // This is the nominal power of the system according to Italian regulations
  const totalPvSize = inputs.useMultipleArrays
    ? inputs.pvArrays.reduce((sum, arr) => sum + arr.pvSize, 0)
    : inputs.pvSize;
  const nominalPower = Math.min(totalPvSize, inputs.inverterSize);

  // Calculate revenue based on project type
  const projectType = inputs.projectType || 'ritiro';
  let grossRevenueFromSale = 0;
  let incentiveRevenue = 0;

  if (projectType === 'cessione') {
    // Cessione Diretta: vendita totale della produzione
    const salePrice = inputs.salePricePerKwh || 0.10;
    const incentive = inputs.incentivePerKwh || 0;

    grossRevenueFromSale = energyFlows.totalPvGeneration * salePrice;
    incentiveRevenue = energyFlows.totalPvGeneration * incentive;
  } else {
    // Ritiro Dedicato: vendita solo energia immessa
    grossRevenueFromSale = energyFlows.gridInjection * inputs.energySellPrice;
  }

  // Calculate taxation on energy sold
  let taxOnEnergySold = 0;
  let netRevenueFromSale = grossRevenueFromSale;
  let taxationDetails;

  if (projectType === 'cessione') {
    // Use taxation service for Cessione Diretta
    const salePrice = inputs.salePricePerKwh || 0.10;
    taxationDetails = calculateEnergyTaxation(inputs, energyFlows.totalPvGeneration, salePrice);
    taxOnEnergySold = taxationDetails.imposteAnnue;
    netRevenueFromSale = grossRevenueFromSale - taxOnEnergySold;
  } else {
    // Ritiro Dedicato: IRPEF su reddito diverso (per PF < 20 kW) o IRES + ritenuta (per PG)
    if (inputs.customerType === 'persona_fisica' && nominalPower < 20) {
      // Persona fisica < 20 kW: IRPEF diretta sul ricavo (semplificato, considera tutto il ricavo come reddito)
      taxOnEnergySold = grossRevenueFromSale * (inputs.irpefBracket / 100);
      netRevenueFromSale = grossRevenueFromSale - taxOnEnergySold;
    } else {
      // Persona giuridica o >= 20 kW: IRES 24% + ritenuta 4% (applicata dal GSE)
      // La ritenuta 4% è un acconto, l'IRES 24% si paga sulla dichiarazione
      const ires = grossRevenueFromSale * 0.24;
      // La ritenuta del 4% è già trattenuta dal GSE dal lordo
      taxOnEnergySold = ires;
      netRevenueFromSale = grossRevenueFromSale - taxOnEnergySold;
    }
  }

  // Add CER incentive (if applicable and only for Ritiro Dedicato)
  const cerRevenue = (projectType === 'ritiro' && inputs.isCerMember)
    ? energyFlows.gridInjection * (inputs.sharedEnergyPercentage / 100) * inputs.cerIncentive
    : 0;

  const annualRevenueY1 = netRevenueFromSale + cerRevenue + incentiveRevenue;

  const annualOpexY1 = inputs.plantCapex * (inputs.opexPercentage / 100);

  // Per cessione diretta, annualSavings = 0 (nessun autoconsumo)
  const effectiveSavings = projectType === 'cessione' ? 0 : annualSavingsY1;
  const annualProfitY1 = effectiveSavings + annualRevenueY1 - annualOpexY1;
  
  const annualCashFlow: number[] = [];
  let cumulativeCashFlow = -netInvestment;
  let paybackPeriod: number | null = null;
  const usefulLife = Math.max(1, inputs.usefulLife);

  for (let i = 0; i < usefulLife; i++) {
    const year = i + 1;
    const degradationFactor = Math.pow(1 - (inputs.pvDegradation / 100), i);
    const priceGrowthFactor = Math.pow(1 + (inputs.energyPriceGrowth / 100), i);
    const opexInflationFactor = Math.pow(1 + (inputs.opexInflation / 100), i);

    const currentSavings = effectiveSavings * priceGrowthFactor * degradationFactor;
    const currentRevenue = annualRevenueY1 * priceGrowthFactor * degradationFactor;
    let currentOpex = annualOpexY1 * opexInflationFactor;

    // Add replacement costs
    if (year === inputs.inverterReplacementYear && inputs.inverterReplacementCost > 0) {
        currentOpex += inputs.inverterReplacementCost;
    }
    if (inputs.hasBattery && year === inputs.batteryReplacementYear && inputs.batteryReplacementCost > 0) {
        currentOpex += inputs.batteryReplacementCost;
    }

    let taxDeductionBenefit = 0;
    if (inputs.bonusType === 'detrazione' && year <= inputs.taxDeductionYears) {
        taxDeductionBenefit = (capexWithVat * (inputs.taxDeductionPercentage / 100)) / inputs.taxDeductionYears;
    }
    
    let yearCashFlow = currentSavings + currentRevenue - currentOpex + taxDeductionBenefit;

    // Add residual value in the last year
    if (year === usefulLife) {
        yearCashFlow += totalCapex * (inputs.residualValuePercentage / 100);
    }
    
    annualCashFlow.push(yearCashFlow);

    if (paybackPeriod === null) {
      const lastCumulativeCashFlow = cumulativeCashFlow;
      cumulativeCashFlow += yearCashFlow;
      if (cumulativeCashFlow >= 0) {
        paybackPeriod = i + (-lastCumulativeCashFlow / yearCashFlow);
      }
    } else {
      cumulativeCashFlow += yearCashFlow;
    }
  }
  
  // Advanced Financials
  const discountRateDecimal = inputs.discountRate / 100;
  const npv = annualCashFlow.reduce(
    (acc, cf, i) => acc + cf / Math.pow(1 + discountRateDecimal, i + 1),
    -netInvestment
  );

  const irrCashFlow = [-netInvestment, ...annualCashFlow];
  const irr = calculateIRR(irrCashFlow);
  
  const totalProfit = cumulativeCashFlow;

  const financials: Financials = {
    totalCapex,
    capexWithVat,
    netInvestment,
    annualSavings: effectiveSavings,
    annualRevenue: annualRevenueY1,
    annualOpex: annualOpexY1,
    annualProfit: annualProfitY1,
    paybackPeriod,
    annualCashFlow,
    npv,
    irr,
    totalProfit,
    grossRevenueFromSale,
    taxOnEnergySold,
    netRevenueFromSale,
    incentiveRevenue,
    taxationDetails,
  };

  return { inputs, energyFlows, kpis, financials };
}