import React, { useCallback, useMemo } from 'react';
import { SensitivityPanel } from './SensitivityPanel';
import { calculateROI } from '../services/calculationService';
import type { ScenarioInput } from '../types';
import type { SensitivityParam } from '../services/sensitivityAnalysis';

interface Props {
  inputs: ScenarioInput;
}

export function StandardSensitivityPanel({ inputs }: Props) {
  const runner = useCallback((overrides: Record<string, number>) => {
    const merged: ScenarioInput = { ...inputs, ...overrides } as ScenarioInput;
    try {
      const res = calculateROI(merged);
      return {
        npv: res.financials.npv,
        irr: res.financials.irr,
        paybackYears: res.financials.paybackPeriod,
      };
    } catch (err) {
      console.warn('Sensitivity runner error:', err);
      return { npv: 0, irr: null, paybackYears: null };
    }
  }, [inputs]);

  const params: SensitivityParam[] = useMemo(() => {
    const result: SensitivityParam[] = [
      {
        key: 'plantCapex',
        label: 'CAPEX impianto',
        baseValue: inputs.plantCapex,
        min: inputs.plantCapex * 0.8,
        max: inputs.plantCapex * 1.2,
        unit: '€',
      },
      {
        key: 'energyPriceGrowth',
        label: 'Crescita prezzo energia',
        baseValue: inputs.energyPriceGrowth ?? 2,
        min: 0,
        max: 5,
        unit: '%/a',
      },
      {
        key: 'opexInflation',
        label: 'Inflazione OPEX',
        baseValue: inputs.opexInflation ?? 2,
        min: 0,
        max: 4,
        unit: '%/a',
      },
      {
        key: 'discountRate',
        label: 'Tasso di sconto',
        baseValue: inputs.discountRate ?? 5,
        min: 3,
        max: 8,
        unit: '%',
      },
      {
        key: 'pvDegradation',
        label: 'Degradazione PV',
        baseValue: inputs.pvDegradation ?? 0.5,
        min: 0.3,
        max: 1.0,
        unit: '%/a',
      },
      {
        key: 'opexPercentage',
        label: 'OPEX % CAPEX',
        baseValue: inputs.opexPercentage ?? 1.5,
        min: 0.8,
        max: 2.5,
        unit: '%',
      },
    ];

    if (inputs.projectType === 'cessione') {
      if (inputs.salePricePerKwh !== undefined) {
        result.push({
          key: 'salePricePerKwh',
          label: 'Prezzo cessione',
          baseValue: inputs.salePricePerKwh,
          min: inputs.salePricePerKwh * 0.8,
          max: inputs.salePricePerKwh * 1.2,
          unit: '€/kWh',
        });
      }
      if (inputs.incentivePerKwh !== undefined) {
        result.push({
          key: 'incentivePerKwh',
          label: 'Incentivo',
          baseValue: inputs.incentivePerKwh,
          min: Math.max(0, inputs.incentivePerKwh * 0.8),
          max: inputs.incentivePerKwh * 1.2,
          unit: '€/kWh',
        });
      }
    } else {
      result.push({
        key: 'energySellPrice',
        label: 'Prezzo ritiro energia',
        baseValue: inputs.energySellPrice ?? 0.1,
        min: (inputs.energySellPrice ?? 0.1) * 0.8,
        max: (inputs.energySellPrice ?? 0.1) * 1.2,
        unit: '€/kWh',
      });
    }

    return result;
  }, [inputs]);

  const titlePrefix = inputs.projectType === 'cessione' ? 'Cessione Diretta' : 'Ritiro Dedicato';

  return (
    <SensitivityPanel
      title={`Sensitività finanziaria — ${titlePrefix}`}
      description="Variazione del NPV al variare singolarmente di ciascun parametro (One-At-a-Time). Le barre rosse indicano lo scenario sfavorevole; le verdi quello favorevole. I parametri sono ordinati per impatto."
      params={params}
      runner={runner}
    />
  );
}
