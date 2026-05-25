import type { SectionAData, SectionDResults, Diagram, DiagramNode, DiagramEdge } from '../types';

export function generateDiagramFromSections(
  sectionA: SectionAData,
  sectionD: SectionDResults
): Diagram {
  const nodes: DiagramNode[] = [];
  const edges: DiagramEdge[] = [];
  const notes: string[] = [];

  let stringCounter = 1;

  sectionA.inverters.forEach((inverter, invIdx) => {
    const verification = sectionD.panel_inverter_verifications[invIdx];

    if (verification && verification.compatible && verification.details.strings_per_mppt.length > 0) {
      verification.details.strings_per_mppt.forEach((mpptConfig) => {
        const stringIds: string[] = [];

        for (let p = 0; p < mpptConfig.Np; p++) {
          const stringId = `STR${stringCounter}`;
          stringIds.push(stringId);

          nodes.push({
            id: stringId,
            type: 'pv_string',
            label: `Stringa ${stringCounter} MPPT${mpptConfig.mppt_id}`,
            meta: {
              Ns: mpptConfig.Ns.toString(),
              Voc: `${mpptConfig.Voc_string_V.toFixed(0)}V`,
              Vmp: `${mpptConfig.Vmp_string_V.toFixed(0)}V`,
              Imp: `${mpptConfig.Istring_A.toFixed(1)}A`,
            },
          });

          stringCounter++;
        }

        if (mpptConfig.Np > 1) {
          const combinerId = `CMB_INV${invIdx + 1}_MPPT${mpptConfig.mppt_id}`;
          nodes.push({
            id: combinerId,
            type: 'combiner',
            label: `Combiner MPPT${mpptConfig.mppt_id}`,
            meta: {
              stringhe: mpptConfig.Np.toString(),
              fusibili: `${Math.ceil(mpptConfig.Istring_A * 1.25)}A`,
            },
          });

          stringIds.forEach((strId) => {
            edges.push({ from: strId, to: combinerId });
          });

          const dcDisconnectId = `SWDC_INV${invIdx + 1}_MPPT${mpptConfig.mppt_id}`;
          nodes.push({
            id: dcDisconnectId,
            type: 'dc_disconnect',
            label: `Sezionatore DC MPPT${mpptConfig.mppt_id}`,
            meta: {},
          });

          edges.push({ from: combinerId, to: dcDisconnectId });
          edges.push({ from: dcDisconnectId, to: `INV${invIdx + 1}` });
        } else if (mpptConfig.Np === 1) {
          const dcDisconnectId = `SWDC_INV${invIdx + 1}_MPPT${mpptConfig.mppt_id}`;
          nodes.push({
            id: dcDisconnectId,
            type: 'dc_disconnect',
            label: `Sezionatore DC MPPT${mpptConfig.mppt_id}`,
            meta: {},
          });

          edges.push({ from: stringIds[0], to: dcDisconnectId });
          edges.push({ from: dcDisconnectId, to: `INV${invIdx + 1}` });
        }
      });
    }

    const inverterId = `INV${invIdx + 1}`;
    if (!nodes.find((n) => n.id === inverterId)) {
      nodes.push({
        id: inverterId,
        type: 'inverter',
        label: `${inverter.make} ${inverter.model}`.trim() || `Inverter ${invIdx + 1}`,
        meta: {
          Pac: `${(inverter.Pac_nom_W / 1000).toFixed(1)}kW`,
          MPPT: inverter.n_mppt.toString(),
          Hybrid: inverter.hybrid ? 'Sì' : 'No',
        },
      });
    }

    if (inverter.hybrid && sectionA.batteries.length > 0) {
      sectionA.batteries.forEach((battery, battIdx) => {
        if (battery.present) {
          const batteryId = `BATT${battIdx + 1}`;
          nodes.push({
            id: batteryId,
            type: 'battery',
            label: `${battery.make || ''} ${battery.model || ''}`.trim() || `Batteria ${battIdx + 1}`,
            meta: {
              Capacità: `${battery.capacity_kWh}kWh`,
              Tensione: `${battery.V_nom_V}V`,
              DOD: `${battery.DOD_percent}%`,
            },
          });

          const battSwId = `SWBATT${battIdx + 1}`;
          nodes.push({
            id: battSwId,
            type: 'dc_disconnect',
            label: `Sezionatore Batteria`,
            meta: {},
          });

          edges.push({ from: batteryId, to: battSwId });
          edges.push({ from: battSwId, to: inverterId, meta: { dc_bus: true } });
        }
      });
    }

    const acBreakerId = `SWAC${invIdx + 1}`;
    nodes.push({
      id: acBreakerId,
      type: 'ac_breaker',
      label: `Interruttore AC ${invIdx + 1}`,
      meta: {},
    });

    edges.push({ from: inverterId, to: acBreakerId });

    const mainPanelId = 'QE';
    if (!nodes.find((n) => n.id === mainPanelId)) {
      nodes.push({
        id: mainPanelId,
        type: 'main_panel',
        label: 'Quadro Elettrico',
      });
    }

    edges.push({ from: acBreakerId, to: mainPanelId });
  });

  const gridId = 'RETE';
  nodes.push({
    id: gridId,
    type: 'grid',
    label: 'Rete Elettrica',
  });

  edges.push({ from: 'QE', to: gridId });

  notes.push(`Campo FV: ${sectionD.global_summary.total_panels} moduli, ${(sectionD.global_summary.total_power_modules_W / 1000).toFixed(1)} kWp`);
  notes.push(`Inverter: ${sectionD.global_summary.total_inverters} unità, ${(sectionD.global_summary.total_power_inverters_W / 1000).toFixed(1)} kW totali`);

  if (sectionD.global_summary.total_batteries > 0) {
    notes.push(`Batterie: ${sectionD.global_summary.total_batteries} unità, ${sectionD.global_summary.total_capacity_batteries_kWh.toFixed(1)} kWh totali`);
  }

  notes.push('SPD lato DC e AC da dimensionare secondo zona fulminazione');
  notes.push('Verificare selettività protezioni lato AC');

  return {
    nodes,
    edges,
    legend: { notes },
  };
}
