import type {
  DesignAssistInputs,
  MPPTProposal,
  MPPTResults,
  DesignAssistResults,
} from '../types';

export function calculateMPPTConfiguration(inputs: DesignAssistInputs): DesignAssistResults {
  const { module, inverter, site, targets } = inputs;

  if (!targets.total_panels || targets.total_panels < 1) {
    return {
      mppts: createEmptyMPPTs(inverter.n_mppt),
      global_dc_ac_ratio: 0,
      global_warnings: ['Numero pannelli non specificato o non valido'],
    };
  }

  const Voc_Tmin = module.Voc_V * (1 + module.gamma_Voc_perC * (site.Tmin_C - 25));
  const Vmp_Tmax = module.Vmpp_V * (1 + module.gamma_Vmp_perC * (site.Tmax_C - 25));
  const Isc_proj = module.Isc_A * 1.25;
  const Impp_proj = module.Impp_A;

  const Ns_min = Math.max(4, Math.ceil(inverter.Vmp_min_V / Vmp_Tmax));
  const Ns_max = Math.floor((inverter.Vdc_max_V * targets.voc_margin) / Voc_Tmin);

  const allConfigurations: Array<{
    config: MPPTResults[];
    totalPanels: number;
    score: number;
  }> = [];

  for (let Ns = Ns_min; Ns <= Ns_max; Ns++) {
    const Voc_string_Tmin = Ns * Voc_Tmin;
    const Vmp_string_Tmax = Ns * Vmp_Tmax;

    if (Voc_string_Tmin >= inverter.Vdc_max_V * targets.voc_margin) {
      continue;
    }

    if (Vmp_string_Tmax < inverter.Vmp_min_V || Vmp_string_Tmax > inverter.Vmp_max_V) {
      continue;
    }

    const totalStrings = Math.floor(targets.total_panels / Ns);
    if (totalStrings < 1) continue;

    const distributionOptions = distributeStringsAcrossMPPTs(
      totalStrings,
      inverter.n_mppt,
      inverter.inputs_per_mppt,
      inverter.Iin_max_A_per_mppt,
      Impp_proj
    );

    for (const distribution of distributionOptions) {
      const mppts: MPPTResults[] = [];
      let globalScore = 0;

      for (let mppt_id = 1; mppt_id <= inverter.n_mppt; mppt_id++) {
        const Np = distribution[mppt_id - 1];

        if (Np === 0) {
          mppts.push({
            mppt_id,
            proposals: [],
            selected_index: 0,
          });
          continue;
        }

        const proposal = createProposal(
          Ns,
          Np,
          module,
          inverter,
          Voc_Tmin,
          Vmp_Tmax,
          Impp_proj,
          Isc_proj,
          targets
        );

        globalScore += proposal.score;

        mppts.push({
          mppt_id,
          proposals: [proposal],
          selected_index: 0,
        });
      }

      const totalPanelsUsed = totalStrings * Ns;

      allConfigurations.push({
        config: mppts,
        totalPanels: totalPanelsUsed,
        score: globalScore,
      });
    }
  }

  allConfigurations.sort((a, b) => {
    const panelDiffA = Math.abs(a.totalPanels - targets.total_panels);
    const panelDiffB = Math.abs(b.totalPanels - targets.total_panels);

    if (panelDiffA !== panelDiffB) {
      return panelDiffA - panelDiffB;
    }

    return b.score - a.score;
  });

  const topConfigurations = allConfigurations.slice(0, Math.min(targets.top_k, allConfigurations.length));

  const mppts = topConfigurations[0]?.config || createEmptyMPPTs(inverter.n_mppt);

  for (let mppt_id = 1; mppt_id <= inverter.n_mppt; mppt_id++) {
    const mpptResults = mppts.find(m => m.mppt_id === mppt_id);
    if (!mpptResults) continue;

    const proposals: MPPTProposal[] = [];

    for (const config of topConfigurations) {
      const mpptConfig = config.config.find(m => m.mppt_id === mppt_id);
      if (mpptConfig && mpptConfig.proposals.length > 0) {
        const proposal = mpptConfig.proposals[0];
        if (!proposals.some(p => p.Ns === proposal.Ns && p.Np === proposal.Np)) {
          proposals.push(proposal);
        }
      }
    }

    if (proposals.length > 0) {
      mpptResults.proposals = proposals;
      mpptResults.selected_index = 0;
    }
  }

  const globalDcAcRatio = calculateGlobalDcAcRatio(mppts, inverter.Pac_nom_W);
  const globalWarnings = generateGlobalWarnings(mppts, globalDcAcRatio, inputs);

  return {
    mppts,
    global_dc_ac_ratio: globalDcAcRatio,
    global_warnings: globalWarnings,
  };
}

function distributeStringsAcrossMPPTs(
  totalStrings: number,
  nMppts: number,
  inputsPerMppt: number,
  IinMaxPerMppt: number,
  ImppProj: number
): number[][] {
  const distributions: number[][] = [];

  const maxStringsPerMpptCurrent = Math.floor(IinMaxPerMppt / ImppProj);

  function generateDistributions(remaining: number, mpptIndex: number, current: number[]): void {
    if (mpptIndex === nMppts) {
      if (remaining === 0) {
        distributions.push([...current]);
      }
      return;
    }

    const maxForThisMppt = Math.min(remaining, maxStringsPerMpptCurrent);

    for (let strings = 0; strings <= maxForThisMppt; strings++) {
      current[mpptIndex] = strings;
      generateDistributions(remaining - strings, mpptIndex + 1, current);
    }
  }

  generateDistributions(totalStrings, 0, new Array(nMppts).fill(0));

  return distributions.filter(dist => {
    const hasAtLeastOne = dist.some(s => s > 0);
    const active = dist.filter(s => s > 0);
    if (active.length === 0) return false;
    const isBalanced = Math.max(...active) - Math.min(...active) <= 1;
    return hasAtLeastOne && isBalanced;
  }).sort((a, b) => {
    const varianceA = calculateVariance(a);
    const varianceB = calculateVariance(b);
    return varianceA - varianceB;
  });
}

function calculateVariance(arr: number[]): number {
  const active = arr.filter(x => x > 0);
  if (active.length === 0) return 0;
  const mean = active.reduce((sum, x) => sum + x, 0) / active.length;
  return active.reduce((sum, x) => sum + Math.pow(x - mean, 2), 0) / active.length;
}

function createProposal(
  Ns: number,
  Np: number,
  module: DesignAssistInputs['module'],
  inverter: DesignAssistInputs['inverter'],
  Voc_Tmin: number,
  Vmp_Tmax: number,
  Impp_proj: number,
  Isc_proj: number,
  targets: DesignAssistInputs['targets']
): MPPTProposal {
  const Voc_string_Tmin = Ns * Voc_Tmin;
  const Vmp_string_Tmax = Ns * Vmp_Tmax;
  const Voc_margin_V = inverter.Vdc_max_V * targets.voc_margin - Voc_string_Tmin;
  const Pdc_W = Ns * module.Pmpp_W * Np;
  const Istring_mpp_A = Impp_proj;
  const Istring_sc_A = Isc_proj;
  const Iin_total_A = Np * Istring_mpp_A;
  const dc_ac_ratio = Pdc_W / inverter.Pac_nom_W;

  const clipping_estimate_percent = dc_ac_ratio > 1.25 ? (dc_ac_ratio - 1.25) * 20 : 0;

  const needs_combiner = Np > inverter.inputs_per_mppt;

  const I_reverse = (Np - 1) * module.Isc_A;
  const needs_string_fuses = Np >= 2 && I_reverse > (module.Isc_A * 1.5);
  const fuse_rating_A = needs_string_fuses ? Math.ceil(module.Isc_A * 1.25 / 5) * 5 : undefined;

  const warnings: string[] = [];

  const vocMarginPercent = Voc_margin_V / (inverter.Vdc_max_V * targets.voc_margin);
  if (vocMarginPercent < 0.05) {
    warnings.push(`Voc@Tmin vicino al limite Vdc_max (margine: ${Voc_margin_V.toFixed(0)} V, ${(vocMarginPercent * 100).toFixed(1)}%)`);
  }

  const vmpRange = inverter.Vmp_max_V - inverter.Vmp_min_V;
  const vmpLowMargin = (Vmp_string_Tmax - inverter.Vmp_min_V) / vmpRange;
  const vmpHighMargin = (inverter.Vmp_max_V - Vmp_string_Tmax) / vmpRange;
  if (vmpLowMargin < 0.02 || vmpHighMargin < 0.02) {
    warnings.push(`Vmp@Tmax ai bordi finestra MPPT (${Vmp_string_Tmax.toFixed(0)} V in [${inverter.Vmp_min_V}-${inverter.Vmp_max_V}] V)`);
  }

  const iMarginPercent = (inverter.Iin_max_A_per_mppt - Iin_total_A) / inverter.Iin_max_A_per_mppt;
  if (iMarginPercent < 0.1) {
    warnings.push(`Corrente ingresso MPPT alta (${Iin_total_A.toFixed(1)} A vs ${inverter.Iin_max_A_per_mppt} A limite, margine ${(iMarginPercent * 100).toFixed(1)}%)`);
  }

  if (Iin_total_A > inverter.Iin_max_A_per_mppt) {
    warnings.push(`ERRORE: Corrente ingresso MPPT supera limite (${Iin_total_A.toFixed(1)} A > ${inverter.Iin_max_A_per_mppt} A)`);
  }

  if (dc_ac_ratio > 1.35) {
    warnings.push(`DC/AC ratio elevato (${dc_ac_ratio.toFixed(2)}, clipping stimato ~${clipping_estimate_percent.toFixed(1)}%)`);
  }

  const scoreBreakdown = calculateProposalScore(
    vocMarginPercent,
    vmpLowMargin,
    vmpHighMargin,
    iMarginPercent,
    needs_combiner
  );

  return {
    Ns,
    Np,
    Pdc_W,
    Vmp_string_Tmax_V: Vmp_string_Tmax,
    Voc_string_Tmin_V: Voc_string_Tmin,
    Voc_margin_V,
    Istring_mpp_A,
    Istring_sc_A,
    Iin_total_A,
    dc_ac_ratio,
    clipping_estimate_percent,
    needs_combiner,
    needs_string_fuses,
    fuse_rating_A,
    warnings,
    score: scoreBreakdown.voc_margin + scoreBreakdown.vmp_centering + scoreBreakdown.current_margin + scoreBreakdown.no_combiner_bonus,
    score_breakdown: scoreBreakdown,
  };
}

function createEmptyMPPTs(nMppts: number): MPPTResults[] {
  const mppts: MPPTResults[] = [];
  for (let i = 1; i <= nMppts; i++) {
    mppts.push({
      mppt_id: i,
      proposals: [],
      selected_index: 0,
    });
  }
  return mppts;
}

function calculateProposalScore(
  vocMarginPercent: number,
  vmpLowMargin: number,
  vmpHighMargin: number,
  iMarginPercent: number,
  needs_combiner: boolean
): {
  voc_margin: number;
  vmp_centering: number;
  current_margin: number;
  no_combiner_bonus: number;
} {
  const voc_margin = vocMarginPercent * 30;
  const vmp_centering = Math.min(vmpLowMargin, vmpHighMargin) * 30;
  const current_margin = iMarginPercent * 20;
  const no_combiner_bonus = needs_combiner ? 0 : 10;

  return {
    voc_margin: Math.max(0, voc_margin),
    vmp_centering: Math.max(0, vmp_centering),
    current_margin: Math.max(0, current_margin),
    no_combiner_bonus,
  };
}

function calculateGlobalDcAcRatio(mppts: MPPTResults[], Pac_nom_W: number): number {
  let totalPdc = 0;
  mppts.forEach((mppt) => {
    const selected = mppt.proposals[mppt.selected_index];
    if (selected) {
      totalPdc += selected.Pdc_W;
    }
  });
  return totalPdc / Pac_nom_W;
}

function generateGlobalWarnings(
  mppts: MPPTResults[],
  globalDcAcRatio: number,
  inputs: DesignAssistInputs
): string[] {
  const warnings: string[] = [];

  if (globalDcAcRatio < 0.9) {
    warnings.push('DC/AC ratio globale basso (<0.9): sottoutilizzo inverter');
  } else if (globalDcAcRatio > 1.4) {
    warnings.push('DC/AC ratio globale alto (>1.4): clipping significativo previsto');
  }

  const hasAsymmetric = mppts.length > 1 && mppts.some((m1, i) =>
    mppts.some((m2, j) => i !== j && m1.proposals[m1.selected_index]?.Pdc_W !== m2.proposals[m2.selected_index]?.Pdc_W)
  );

  if (hasAsymmetric) {
    warnings.push('Configurazione asimmetrica tra MPPT: verificare ombreggiamento differenziale');
  }

  if (inputs.battery.present && inputs.inverter.hybrid) {
    if (!inputs.battery.V_nom_V || !inputs.battery.I_charge_max_A) {
      warnings.push('Dati batteria incompleti: verificare compatibilità con inverter');
    }
  } else if (inputs.battery.present && !inputs.inverter.hybrid) {
    warnings.push('ATTENZIONE: Batteria configurata ma inverter non ibrido');
  }

  return warnings;
}

export function updateMPPTSelection(
  results: DesignAssistResults,
  mppt_id: number,
  proposal_index: number,
  inputs: DesignAssistInputs
): DesignAssistResults {
  const mpptIndex = results.mppts.findIndex((m) => m.mppt_id === mppt_id);
  if (mpptIndex === -1) return results;

  const updatedMppts = [...results.mppts];
  updatedMppts[mpptIndex] = {
    ...updatedMppts[mpptIndex],
    selected_index: proposal_index,
  };

  const globalDcAcRatio = calculateGlobalDcAcRatio(updatedMppts, inputs.inverter.Pac_nom_W);
  const globalWarnings = generateGlobalWarnings(updatedMppts, globalDcAcRatio, inputs);

  return {
    ...results,
    mppts: updatedMppts,
    global_dc_ac_ratio: globalDcAcRatio,
    global_warnings: globalWarnings,
  };
}

export function duplicateAndModifyProposal(
  proposal: MPPTProposal,
  overrides: Partial<Pick<MPPTProposal, 'Ns' | 'Np'>>,
  module: DesignAssistInputs['module'],
  inverter: DesignAssistInputs['inverter'],
  site: DesignAssistInputs['site'],
  targets: DesignAssistInputs['targets']
): MPPTProposal {
  const Ns = overrides.Ns ?? proposal.Ns;
  const Np = overrides.Np ?? proposal.Np;

  const Voc_Tmin = module.Voc_V * (1 + module.gamma_Voc_perC * (site.Tmin_C - 25));
  const Vmp_Tmax = module.Vmpp_V * (1 + module.gamma_Vmp_perC * (site.Tmax_C - 25));
  const Isc_proj = module.Isc_A * 1.25;
  const Impp_proj = module.Impp_A;

  return createProposal(Ns, Np, module, inverter, Voc_Tmin, Vmp_Tmax, Impp_proj, Isc_proj, targets);
}
