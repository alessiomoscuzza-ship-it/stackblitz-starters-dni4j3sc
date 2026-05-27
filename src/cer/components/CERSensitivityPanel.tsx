import React, { useCallback, useMemo } from 'react';
import { SensitivityPanel } from '../../../components/SensitivityPanel';
import { CERFinancialModel } from '../services/financialModel';
import type { CERFinancialInput } from '../services/financialTypes';
import type { SensitivityParam } from '../../../services/sensitivityAnalysis';

interface Props {
  baseInput: CERFinancialInput | null;
}

export function CERSensitivityPanel({ baseInput }: Props) {
  const runner = useCallback((overrides: Record<string, number>) => {
    if (!baseInput) return { npv: 0, irr: null, paybackYears: null };
    const finance = { ...baseInput.finance, ...overrides };
    const model = new CERFinancialModel({ ...baseInput, finance });
    const out = model.compute();
    return {
      npv: out.project.npv,
      irr: out.project.irr,
      paybackYears: out.project.paybackYears,
    };
  }, [baseInput]);

  const params: SensitivityParam[] = useMemo(() => {
    if (!baseInput) return [];
    const f = baseInput.finance;
    const capex = f.capex_eur || 60000;
    const opex = f.opex_eur_y1 ?? capex * 0.015;
    return [
      {
        key: 'capex_eur',
        label: 'CAPEX',
        baseValue: capex,
        min: capex * 0.8,
        max: capex * 1.2,
        unit: '€',
      },
      {
        key: 'wacc',
        label: 'WACC',
        baseValue: f.wacc || 5,
        min: 3,
        max: 8,
        unit: '%',
      },
      {
        key: 'opex_eur_y1',
        label: 'OPEX anno 1',
        baseValue: opex,
        min: opex * 0.7,
        max: opex * 1.3,
        unit: '€',
      },
      {
        key: 'energy_price_growth_pct',
        label: 'Crescita prezzo energia',
        baseValue: f.energy_price_growth_pct ?? 2,
        min: 0,
        max: 5,
        unit: '%/a',
      },
      {
        key: 'pv_degradation_pct',
        label: 'Degradazione PV',
        baseValue: f.pv_degradation_pct ?? 0.5,
        min: 0.3,
        max: 1.0,
        unit: '%/a',
      },
      {
        key: 'energy_retail_price_eur_per_kwh',
        label: 'Prezzo bolletta',
        baseValue: f.energy_retail_price_eur_per_kwh ?? 0.25,
        min: 0.18,
        max: 0.35,
        unit: '€/kWh',
      },
    ];
  }, [baseInput]);

  if (!baseInput) {
    return null;
  }

  return (
    <SensitivityPanel
      title="Sensitività finanziaria CER"
      description="Variazione del NPV al variare singolarmente di ciascun parametro (One-At-a-Time). Barre rosse: scenario sfavorevole; barre verdi: scenario favorevole."
      params={params}
      runner={runner}
    />
  );
}
