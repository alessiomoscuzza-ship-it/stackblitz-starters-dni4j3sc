import type {
  DesignAssistInputs,
  DesignAssistResults,
  Diagram,
  DiagramNode,
  DiagramEdge,
} from '../types';

export function generateUnifiedDiagram(
  inputs: DesignAssistInputs,
  results: DesignAssistResults
): Diagram {
  const nodes: DiagramNode[] = [];
  const edges: DiagramEdge[] = [];
  const notes: string[] = [];

  let stringCounter = 1;
  let combinerCounter = 1;

  results.mppts.forEach((mppt) => {
    const proposal = mppt.proposals[mppt.selected_index];
    if (!proposal) return;

    const stringIds: string[] = [];

    for (let i = 0; i < proposal.Np; i++) {
      const stringId = `STR${stringCounter}`;
      stringIds.push(stringId);

      nodes.push({
        id: stringId,
        type: 'pv_string',
        label: `Stringa ${stringCounter} MPPT${mppt.mppt_id} (Ns=${proposal.Ns})`,
        meta: {
          Voc_Tmin: proposal.Voc_string_Tmin_V.toFixed(1),
          Vmp_Tmax: proposal.Vmp_string_Tmax_V.toFixed(1),
          Impp: proposal.Istring_mpp_A.toFixed(1),
          Ns: proposal.Ns,
          mppt_id: mppt.mppt_id,
        },
      });

      stringCounter++;
    }

    if (proposal.needs_combiner || proposal.Np > 1) {
      const combinerId = `CMB${mppt.mppt_id}`;
      nodes.push({
        id: combinerId,
        type: 'combiner',
        label: `Combiner MPPT${mppt.mppt_id}`,
        meta: {
          fuses: `${Math.ceil(proposal.Istring_mpp_A * 1.25)}A/polo`,
          spd: 'DC T2',
          strings: proposal.Np,
        },
      });

      stringIds.forEach((strId) => {
        edges.push({ from: strId, to: combinerId });
      });

      if (proposal.Np >= 2) {
        notes.push(`Fusibili stringa necessari su MPPT${mppt.mppt_id} (Np≥2): rating ≥${Math.ceil(proposal.Istring_mpp_A * 1.25)}A secondo IEC`);
      }

      combinerCounter++;
    }
  });

  const dcDisconnectId = 'SWDC';
  nodes.push({
    id: dcDisconnectId,
    type: 'dc_disconnect',
    label: 'Sezionatore DC',
    meta: {
      type: 'Sezionatore DC con protezioni',
    },
  });

  const combinerIds = nodes.filter((n) => n.type === 'combiner').map((n) => n.id);
  const singleStringMppts = results.mppts.filter(
    (m) => m.proposals[m.selected_index]?.Np === 1
  );

  combinerIds.forEach((cId) => {
    edges.push({ from: cId, to: dcDisconnectId });
  });

  singleStringMppts.forEach((mppt) => {
    const stringId = nodes.find(
      (n) => n.type === 'pv_string' && n.meta?.mppt_id === mppt.mppt_id
    )?.id;
    if (stringId) {
      edges.push({ from: stringId, to: dcDisconnectId });
    }
  });

  const inverterId = 'INV1';
  nodes.push({
    id: inverterId,
    type: 'inverter',
    label: `Inverter ${inputs.inverter.model}`,
    meta: {
      Pac_nom: inputs.inverter.Pac_nom_W,
      Vdc_max: inputs.inverter.Vdc_max_V,
      n_mppt: inputs.inverter.n_mppt,
      hybrid: inputs.inverter.hybrid,
    },
  });

  edges.push({ from: dcDisconnectId, to: inverterId });

  if (inputs.battery.present && inputs.battery.coupling !== 'AC-coupled') {
    const batteryId = 'BATT';
    const battLabel = inputs.battery.make && inputs.battery.model
      ? `${inputs.battery.make} ${inputs.battery.model}`
      : `Batteria ${inputs.battery.coupling}`;

    nodes.push({
      id: batteryId,
      type: 'battery',
      label: battLabel,
      meta: {
        coupling: inputs.battery.coupling,
        capacity_kWh: inputs.battery.capacity_kWh,
        Vnom: inputs.battery.V_nom_V,
        V_range: `${inputs.battery.V_min_V}-${inputs.battery.V_max_V}V`,
        I_charge_max: inputs.battery.I_charge_max_A,
        I_discharge_max: inputs.battery.I_discharge_max_A,
        P_max_kW: ((inputs.battery.V_nom_V * Math.max(inputs.battery.I_charge_max_A, inputs.battery.I_discharge_max_A)) / 1000).toFixed(1),
        DOD: `${inputs.battery.DOD_percent}%`,
        efficiency: `${inputs.battery.efficiency_roundtrip_percent}%`,
      },
    });

    const batteryDisconnectId = 'SWBATT';
    nodes.push({
      id: batteryDisconnectId,
      type: 'dc_disconnect',
      label: 'Sezionatore DC Batteria',
      meta: {
        rating: `${Math.ceil(Math.max(inputs.battery.I_charge_max_A, inputs.battery.I_discharge_max_A) * 1.25)}A`,
        voltage: `${inputs.battery.V_max_V}V`,
      },
    });

    const I_max_battery = Math.max(inputs.battery.I_charge_max_A, inputs.battery.I_discharge_max_A);
    const fuse_rating = Math.ceil(I_max_battery * 1.25);

    edges.push({
      from: batteryId,
      to: batteryDisconnectId,
      meta: {
        cable_type: 'PV1-F',
        section_mm2: I_max_battery > 50 ? 10 : I_max_battery > 30 ? 6 : 4,
        fuse: `${fuse_rating}A`,
        voltage_drop: '<1%',
      },
    });

    edges.push({
      from: batteryDisconnectId,
      to: inverterId,
      meta: {
        dc_bus: true,
        battery_channel: true,
      },
    });

    notes.push(`Batteria ${inputs.battery.capacity_kWh} kWh - ${inputs.battery.V_nom_V}V nominale`);
    notes.push(`Fusibile DC batteria: ${fuse_rating}A (I_max × 1.25)`);

    if (inputs.inverter.hybrid && inputs.inverter.Vbatt_min_V && inputs.inverter.Vbatt_max_V) {
      if (inputs.battery.V_nom_V < inputs.inverter.Vbatt_min_V || inputs.battery.V_nom_V > inputs.inverter.Vbatt_max_V) {
        notes.push('⚠️ ATTENZIONE: Tensione batteria fuori range inverter');
      }
    }

    if (inputs.inverter.Ibatt_max_A && I_max_battery > inputs.inverter.Ibatt_max_A) {
      notes.push(`⚠️ Corrente batteria limitata da inverter: ${I_max_battery}A → ${inputs.inverter.Ibatt_max_A}A`);
    }
  } else if (inputs.battery.present && inputs.battery.coupling === 'AC-coupled') {
    notes.push('Batteria AC-coupled: collegamento lato AC tramite inverter dedicato (non rappresentato)');
  }

  const acBreakerId = 'SWAC';
  nodes.push({
    id: acBreakerId,
    type: 'ac_breaker',
    label: 'Interruttore AC',
    meta: {
      type: 'Magnetotermico differenziale',
    },
  });

  edges.push({ from: inverterId, to: acBreakerId });

  const mainPanelId = 'PCC';
  nodes.push({
    id: mainPanelId,
    type: 'main_panel',
    label: 'Quadro Utente',
  });

  edges.push({ from: acBreakerId, to: mainPanelId });

  const gridId = 'GRID';
  nodes.push({
    id: gridId,
    type: 'grid',
    label: 'Rete',
  });

  edges.push({ from: mainPanelId, to: gridId });

  notes.push('SPD lato DC/AC consigliati in base a fulminazione zona');
  notes.push('Verificare selettività lato AC con protezioni esistenti');

  return {
    nodes,
    edges,
    legend: { notes },
  };
}

export function getSegmentsFromDiagram(diagram: Diagram): Array<{
  segment_id: string;
  from: string;
  to: string;
  from_type: string;
  to_type: string;
}> {
  const segments: Array<{
    segment_id: string;
    from: string;
    to: string;
    from_type: string;
    to_type: string;
  }> = [];

  diagram.edges.forEach((edge) => {
    const fromNode = diagram.nodes.find((n) => n.id === edge.from);
    const toNode = diagram.nodes.find((n) => n.id === edge.to);

    if (fromNode && toNode) {
      segments.push({
        segment_id: `${edge.from}->${edge.to}`,
        from: edge.from,
        to: edge.to,
        from_type: fromNode.type,
        to_type: toNode.type,
      });
    }
  });

  return segments;
}
