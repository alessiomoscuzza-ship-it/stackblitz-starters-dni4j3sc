export interface SensitivityKPIs {
  npv: number;
  irr: number | null;
  paybackYears: number | null;
}

export interface SensitivityParam {
  key: string;
  label: string;
  baseValue: number;
  min: number;
  max: number;
  unit?: string;
  step?: number;
}

export interface TornadoEntry {
  paramKey: string;
  paramLabel: string;
  unit?: string;
  baseValue: number;
  lowValue: number;
  highValue: number;
  baseKpis: SensitivityKPIs;
  lowKpis: SensitivityKPIs;
  highKpis: SensitivityKPIs;
  npvDeviationLow: number;
  npvDeviationHigh: number;
  npvRange: number;
}

export interface TornadoResult {
  base: SensitivityKPIs;
  entries: TornadoEntry[];
}

export type ScenarioRunner = (overrides: Record<string, number>) => SensitivityKPIs;

export function runOAT(
  runner: ScenarioRunner,
  params: SensitivityParam[],
): TornadoResult {
  const base = runner({});

  const entries: TornadoEntry[] = params.map(p => {
    const low = runner({ [p.key]: p.min });
    const high = runner({ [p.key]: p.max });
    const npvDevLow = low.npv - base.npv;
    const npvDevHigh = high.npv - base.npv;
    return {
      paramKey: p.key,
      paramLabel: p.label,
      unit: p.unit,
      baseValue: p.baseValue,
      lowValue: p.min,
      highValue: p.max,
      baseKpis: base,
      lowKpis: low,
      highKpis: high,
      npvDeviationLow: npvDevLow,
      npvDeviationHigh: npvDevHigh,
      npvRange: Math.abs(npvDevHigh - npvDevLow),
    };
  });

  entries.sort((a, b) => b.npvRange - a.npvRange);

  return { base, entries };
}

export interface GridCell {
  valueA: number;
  valueB: number;
  kpis: SensitivityKPIs;
}

export interface GridResult {
  paramA: SensitivityParam;
  paramB: SensitivityParam;
  cells: GridCell[];
  rows: number;
  cols: number;
}

export function runGrid(
  runner: ScenarioRunner,
  paramA: SensitivityParam,
  paramB: SensitivityParam,
  steps = 11,
): GridResult {
  const cells: GridCell[] = [];
  const stepA = (paramA.max - paramA.min) / (steps - 1);
  const stepB = (paramB.max - paramB.min) / (steps - 1);

  for (let i = 0; i < steps; i++) {
    for (let j = 0; j < steps; j++) {
      const a = paramA.min + i * stepA;
      const b = paramB.min + j * stepB;
      cells.push({
        valueA: a,
        valueB: b,
        kpis: runner({ [paramA.key]: a, [paramB.key]: b }),
      });
    }
  }

  return { paramA, paramB, cells, rows: steps, cols: steps };
}
