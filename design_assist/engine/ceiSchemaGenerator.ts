import type { DesignAssistInputs, DesignAssistResults } from '../types';
import { CEI_SYMBOLS, createWire, createZoneBox } from './ceiSymbols';

export interface CEISchemaLayout {
  svg: string;
  width: number;
  height: number;
  notes: string[];
}

const A4_WIDTH = 1122;
const A4_HEIGHT = 794;
const MARGIN = 40;

export function generateCEISchema(
  inputs: DesignAssistInputs,
  results: DesignAssistResults
): CEISchemaLayout {
  const svgElements: string[] = [];
  const notes: string[] = [];

  const zoneA_x = MARGIN;
  const zoneA_y = MARGIN + 35;
  const zoneA_width = 340;
  const zoneA_height = 270;

  const zoneB_x = zoneA_x + zoneA_width + 60;
  const zoneB_y = zoneA_y;
  const zoneB_width = 290;
  const zoneB_height = 270;

  const zoneC_x = zoneB_x + zoneB_width + 60;
  const zoneC_y = zoneA_y;
  const zoneC_width = 240;
  const zoneC_height = 270;

  const zoneD_x = MARGIN;
  const zoneD_y = zoneA_y + zoneA_height + 60;
  const zoneD_width = A4_WIDTH - 2 * MARGIN;
  const zoneD_height = 170;

  svgElements.push(createZoneBox(zoneA_x, zoneA_y, zoneA_width, zoneA_height, 'Generatore FV', 'A'));
  svgElements.push(createZoneBox(zoneB_x, zoneB_y, zoneB_width, zoneB_height, 'Inverter/Accumulo', 'B'));
  svgElements.push(createZoneBox(zoneC_x, zoneC_y, zoneC_width, zoneC_height, 'Interfaccia/Protezioni', 'C'));
  svgElements.push(createZoneBox(zoneD_x, zoneD_y, zoneD_width, zoneD_height, 'Quadro Utenze e Rete', 'D'));

  let currentY_A = zoneA_y + 40;
  const stringPositions: { x: number; y: number }[] = [];

  results.mppts.forEach((mppt, mpptIndex) => {
    const proposal = mppt.proposals[mppt.selected_index];
    if (!proposal) return;

    for (let i = 0; i < proposal.Np; i++) {
      const stringId = `STR${mpptIndex + 1}_${i + 1}`;
      const x = zoneA_x + 30;
      const y = currentY_A;

      const symbol = CEI_SYMBOLS.pv_string;
      svgElements.push(`<g transform="translate(${x},${y})">${symbol.svg}</g>`);

      const label = `${stringId} ${proposal.Ns}×${inputs.module.model}`;
      svgElements.push(
        `<text x="${x + 10}" y="${y - 8}" font-size="9" font-family="sans-serif" font-weight="bold" fill="#000">${label}</text>`
      );

      const specs = `(Voc ${proposal.Voc_string_Tmin_V.toFixed(0)}V – Vmp ${proposal.Vmp_string_Tmax_V.toFixed(0)}V – Isc ${proposal.Istring_mpp_A.toFixed(1)}A)`;
      svgElements.push(
        `<text x="${x + 10}" y="${y + symbol.height + 12}" font-size="8" font-family="sans-serif" fill="#555">${specs}</text>`
      );

      stringPositions.push({ x: x + symbol.width, y: y + symbol.height / 2 });
      currentY_A += symbol.height + 30;
    }
  });

  let combinerX = zoneA_x + 200;
  let combinerY = zoneA_y + zoneA_height / 2 - 40;

  if (stringPositions.length > 1) {
    const combinerSymbol = CEI_SYMBOLS.combiner;
    svgElements.push(`<g transform="translate(${combinerX},${combinerY})">${combinerSymbol.svg}</g>`);

    stringPositions.forEach((pos, idx) => {
      const targetY = combinerY + 25 + idx * 15;
      svgElements.push(createWire(pos.x, pos.y, combinerX, targetY, 'dc'));
    });

    notes.push(`Combiner DC: fusibili ${Math.ceil(results.mppts[0].proposals[0]?.Istring_mpp_A * 1.25)}A + SPD T2`);
  } else if (stringPositions.length === 1) {
    combinerX = stringPositions[0].x + 30;
    combinerY = stringPositions[0].y - 15;
  }

  const spdX = combinerX + (stringPositions.length > 1 ? 100 : 60);
  const spdY = combinerY + 20;
  const spdSymbol = CEI_SYMBOLS.spd_dc;
  svgElements.push(`<g transform="translate(${spdX},${spdY})">${spdSymbol.svg}</g>`);

  svgElements.push(
    `<text x="${spdX + 17.5}" y="${spdY - 8}" text-anchor="middle" font-size="8" font-family="sans-serif" font-weight="bold" fill="#d91e18">SPD T2 DC</text>`
  );
  const spdVoc = Math.ceil(results.mppts[0].proposals[0]?.Voc_string_Tmin_V || 1000);
  svgElements.push(
    `<text x="${spdX + 17.5}" y="${spdY + spdSymbol.height + 10}" text-anchor="middle" font-size="7" font-family="sans-serif" fill="#555">Uc=${spdVoc}V</text>`
  );

  if (stringPositions.length > 1) {
    svgElements.push(createWire(combinerX + 90, combinerY + 55, spdX + 17.5, spdY, 'dc'));

    const combinerGndX = combinerX + 45;
    const combinerGndY = combinerY + 70;
    const gndSymbolCombiner = CEI_SYMBOLS.ground;
    svgElements.push(`<g transform="translate(${combinerGndX},${combinerGndY})">${gndSymbolCombiner.svg}</g>`);
    svgElements.push(createWire(spdX + 17.5, spdY + 43, combinerGndX + 15, combinerGndY, 'ground'));
  }

  const dcSwX = spdX + 60;
  const dcSwY = combinerY + 20;
  const dcSwSymbol = CEI_SYMBOLS.dc_disconnect;
  svgElements.push(`<g transform="translate(${dcSwX},${dcSwY})">${dcSwSymbol.svg}</g>`);

  if (stringPositions.length > 1) {
    svgElements.push(createWire(spdX + 17.5, spdY, dcSwX, dcSwY + 20, 'dc'));
  } else {
    svgElements.push(createWire(combinerX, combinerY + 15, spdX + 17.5, spdY, 'dc'));
    svgElements.push(createWire(spdX + 17.5, spdY, dcSwX, dcSwY + 20, 'dc'));
  }

  const cableSpec = `S-DC ${Math.ceil(results.mppts[0].proposals[0]?.Voc_string_Tmin_V)}V / ${Math.ceil(results.mppts[0].proposals[0]?.Istring_mpp_A * 1.5)}A`;
  svgElements.push(
    `<text x="${dcSwX + 30}" y="${dcSwY + 38}" text-anchor=\"middle\" font-size=\"8\" font-family=\"sans-serif\" fill=\"#333\">${cableSpec}</text>`
  );

  notes.push(`Cavi DC: PV1-F 6mm² (Iz≥${Math.ceil(results.mppts[0].proposals[0]?.Istring_mpp_A * 1.25)}A)`);

  const invX = zoneB_x + 50;
  const invY = zoneB_y + zoneB_height / 2 - 50;
  const isHybrid = inputs.inverter.hybrid && inputs.battery.present;
  const invSymbol = isHybrid ? CEI_SYMBOLS.inverter_hybrid : CEI_SYMBOLS.inverter;
  svgElements.push(`<g transform="translate(${invX},${invY})">${invSymbol.svg}</g>`);

  const invLabel = `${inputs.inverter.make} ${inputs.inverter.model}`;
  svgElements.push(
    `<text x="${invX + 55}" y="${invY - 12}" text-anchor="middle" font-size="10" font-family="sans-serif" font-weight="bold" fill="#000">${invLabel}</text>`
  );
  const invPhase = inputs.inverter.Pac_nom_W > 4600 ? 'Trifase' : 'Monofase';
  const invVdcMax = inputs.inverter.Vdc_max_V || 1000;
  svgElements.push(
    `<text x="${invX + 55}" y="${invY + invSymbol.height + 16}" text-anchor="middle" font-size="9" font-family="sans-serif" fill="#555">${(inputs.inverter.Pac_nom_W / 1000).toFixed(1)}kW ${invPhase} ${inputs.inverter.n_mppt} MPPT</text>`
  );
  svgElements.push(
    `<text x="${invX + 55}" y="${invY + invSymbol.height + 28}" text-anchor="middle" font-size="8" font-family="sans-serif" fill="#666">Vdc max ${invVdcMax}V</text>`
  );

  const dcEndX = dcSwX + dcSwSymbol.width;
  const dcEndY = dcSwY + 20;
  svgElements.push(createWire(dcEndX, dcEndY, zoneB_x, invY + 40, 'dc'));
  svgElements.push(createWire(zoneB_x, invY + 40, invX, invY + 40, 'dc'));

  if (inputs.battery.present && inputs.battery.coupling !== 'AC-coupled') {
    const battX = invX + 18;
    const battY = invY + invSymbol.height + 45;
    const battSymbol = CEI_SYMBOLS.battery;
    svgElements.push(`<g transform="translate(${battX},${battY})">${battSymbol.svg}</g>`);

    const battLabel = inputs.battery.make && inputs.battery.model
      ? `${inputs.battery.make} ${inputs.battery.model}`
      : `Batteria ${inputs.battery.coupling}`;
    svgElements.push(
      `<text x="${battX + 35}" y="${battY - 12}" text-anchor="middle" font-size="9" font-family="sans-serif" font-weight="bold" fill="#ff9900">${battLabel}</text>`
    );
    svgElements.push(
      `<text x="${battX + 35}" y="${battY + battSymbol.height + 14}" text-anchor="middle" font-size="8" font-family="sans-serif" fill="#555">${inputs.battery.V_nom_V}V DC ${inputs.battery.I_charge_max_A}A ${inputs.battery.capacity_kWh}kWh</text>`
    );

    const battFuseX = battX - 10;
    const battFuseY = battY + 15;
    const fuseSymbol = CEI_SYMBOLS.fuse;
    svgElements.push(`<g transform="translate(${battFuseX},${battFuseY})">${fuseSymbol.svg}</g>`);

    const battFuseRating = Math.ceil(Math.max(inputs.battery.I_charge_max_A, inputs.battery.I_discharge_max_A) * 1.25);
    svgElements.push(
      `<text x="${battFuseX + 25}" y="${battFuseY - 5}" text-anchor="middle" font-size="7" font-family="sans-serif" fill="#ff9900">F ${battFuseRating}A</text>`
    );

    const battSwX = battFuseX - 65;
    const battSwY = battFuseY - 5;
    const battSwSymbol = CEI_SYMBOLS.dc_disconnect;
    svgElements.push(`<g transform="translate(${battSwX},${battSwY})">${battSwSymbol.svg}</g>`);

    svgElements.push(createWire(invX + 55, invY + invSymbol.height, invX + 55, battFuseY + 15, 'battery'));
    svgElements.push(createWire(invX + 55, battFuseY + 15, battFuseX, battFuseY + 15, 'battery'));
    svgElements.push(createWire(battFuseX + 50, battFuseY + 15, battX + 35, battY, 'battery'));

    svgElements.push(createWire(battSwX, battSwY + 20, battFuseX, battFuseY + 15, 'battery'));

    notes.push(`Batteria ${inputs.battery.coupling}: ${inputs.battery.capacity_kWh}kWh – Fusibile ${battFuseRating}A + Sezionatore ${inputs.battery.V_nom_V}V`);
  }

  const gndX = invX + 60;
  const gndY = invY + invSymbol.height + (inputs.battery.present ? 150 : 35);
  const gndSymbol = CEI_SYMBOLS.ground;
  svgElements.push(`<g transform="translate(${gndX},${gndY})">${gndSymbol.svg}</g>`);
  svgElements.push(
    `<text x="${gndX + 15}" y="${gndY + 48}" text-anchor="middle" font-size="7" font-family="sans-serif" font-weight="bold" fill="#008000">Equipotenziale</text>`
  );
  svgElements.push(createWire(gndX + 15, gndY, gndX + 15, invY + invSymbol.height, 'ground'));

  const pvGndX = zoneA_x + 30;
  const pvGndY = zoneA_y + zoneA_height - 25;
  svgElements.push(`<g transform="translate(${pvGndX},${pvGndY})">${gndSymbol.svg}</g>`);
  svgElements.push(
    `<text x="${pvGndX + 15}" y="${pvGndY + 48}" text-anchor="middle" font-size="7" font-family="sans-serif" fill="#008000">Terra Struttura FV</text>`
  );

  const spdAcX = zoneC_x + 15;
  const spdAcY = zoneC_y + 35;
  const spdAcSymbol = CEI_SYMBOLS.spd_dc;
  svgElements.push(`<g transform="translate(${spdAcX},${spdAcY})">${spdAcSymbol.svg}</g>`);
  svgElements.push(
    `<text x="${spdAcX + 17.5}" y="${spdAcY - 8}" text-anchor="middle" font-size="8" font-family="sans-serif" font-weight="bold" fill="#000">SPD T2 AC</text>`
  );
  svgElements.push(
    `<text x="${spdAcX + 17.5}" y="${spdAcY + spdAcSymbol.height + 10}" text-anchor="middle" font-size="7" font-family="sans-serif" fill="#555">Uc=440V</text>`
  );

  svgElements.push(createWire(invX + invSymbol.width, invY + 40, zoneC_x, spdAcY, 'ac'));
  svgElements.push(createWire(zoneC_x, spdAcY, spdAcX + 17.5, spdAcY, 'ac'));

  const acBreakerX = spdAcX + 5;
  const acBreakerY = spdAcY + 70;
  const acBreakerSymbol = CEI_SYMBOLS.ac_breaker;
  svgElements.push(`<g transform="translate(${acBreakerX},${acBreakerY})">${acBreakerSymbol.svg}</g>`);

  svgElements.push(createWire(spdAcX + 17.5, spdAcY, acBreakerX + 25, acBreakerY, 'ac'));

  const acRating = Math.ceil((inputs.inverter.Pac_nom_W / 230) * 1.25);
  svgElements.push(
    `<text x="${acBreakerX + 25}" y="${acBreakerY - 10}" text-anchor="middle" font-size="9" font-family="sans-serif" font-weight="bold" fill="#000">Q-AC ${acRating}A</text>`
  );
  svgElements.push(
    `<text x="${acBreakerX + 25}" y="${acBreakerY + 50}" text-anchor="middle" font-size="7" font-family="sans-serif" fill="#555">Curva C</text>`
  );

  const acGndX = spdAcX;
  const acGndY = spdAcY + spdAcSymbol.height + 15;
  const acGndSymbol = CEI_SYMBOLS.ground;
  svgElements.push(`<g transform="translate(${acGndX},${acGndY})">${acGndSymbol.svg}</g>`);
  svgElements.push(createWire(spdAcX + 17.5, spdAcY + 43, acGndX + 15, acGndY, 'ground'));
  svgElements.push(
    `<text x="${acGndX + 15}" y="${acGndY + 48}" text-anchor="middle" font-size="7" font-family="sans-serif" fill="#008000">Terra Quadro AC</text>`
  );

  const rcdX = acBreakerX;
  const rcdY = acBreakerY + 60;
  const rcdSymbol = CEI_SYMBOLS.rcd;
  svgElements.push(`<g transform="translate(${rcdX},${rcdY})">${rcdSymbol.svg}</g>`);
  svgElements.push(createWire(acBreakerX + 25, acBreakerY + 40, rcdX + 25, rcdY, 'ac'));

  svgElements.push(
    `<text x="${rcdX + 25}" y="${rcdY + rcdSymbol.height + 12}" text-anchor="middle" font-size="8" font-family="sans-serif" fill="#000">RCD 30mA Tipo A</text>`
  );

  const spiX = acBreakerX - 20;
  const spiY = rcdY + 80;
  const spiSymbol = CEI_SYMBOLS.spi;
  svgElements.push(`<g transform="translate(${spiX},${spiY})">${spiSymbol.svg}</g>`);
  svgElements.push(createWire(rcdX + 25, rcdY + 50, spiX + 40, spiY, 'ac'));

  notes.push('SPI: Sistema di Protezione di Interfaccia conforme CEI 0-21');

  const meterX = zoneD_x + zoneD_width / 3;
  const meterY = zoneD_y + 60;
  const meterSymbol = CEI_SYMBOLS.meter;
  svgElements.push(`<g transform="translate(${meterX},${meterY})">${meterSymbol.svg}</g>`);
  svgElements.push(
    `<text x="${meterX + 27.5}" y="${meterY + meterSymbol.height + 14}" text-anchor="middle" font-size="9" font-family="sans-serif" fill="#000">Contatore Scambio (CEI 0-21)</text>`
  );

  svgElements.push(createWire(spiX + spiSymbol.width, spiY + 30, zoneD_x + 50, zoneD_y + 10, 'ac'));
  svgElements.push(createWire(zoneD_x + 50, zoneD_y + 10, meterX, meterY + 30, 'ac'));

  const gridX = zoneD_x + zoneD_width / 3 * 2;
  const gridY = zoneD_y + 60;
  const gridSymbol = CEI_SYMBOLS.grid;
  svgElements.push(`<g transform="translate(${gridX},${gridY})">${gridSymbol.svg}</g>`);

  const gridLabel = inputs.inverter.Pac_nom_W > 4600 ? 'Rete BT 230/400V' : 'Rete BT 230V';
  svgElements.push(
    `<text x="${gridX + 35}" y="${gridY + gridSymbol.height + 14}" text-anchor="middle" font-size="9" font-family="sans-serif" fill="#008000">${gridLabel}</text>`
  );

  svgElements.push(createWire(meterX + meterSymbol.width, meterY + 27.5, gridX, gridY + 30, 'ac'));

  const titleY = 28;
  svgElements.push(
    `<text x="${A4_WIDTH / 2}" y="${titleY}" text-anchor="middle" font-size="14" font-family="sans-serif" font-weight="bold" fill="#000">SCHEMA UNIFILARE CEI – IMPIANTO FOTOVOLTAICO</text>`
  );

  const notesY = zoneD_y + zoneD_height + 32;
  svgElements.push(
    `<text x="${MARGIN}" y="${notesY}" font-size="10" font-family="sans-serif" font-weight="bold" fill="#000">Note di conformità:</text>`
  );
  notes.forEach((note, idx) => {
    svgElements.push(
      `<text x="${MARGIN + 12}" y="${notesY + 16 + idx * 13}" font-size="8" font-family="sans-serif" fill="#555">• ${note}</text>`
    );
  });

  svgElements.push(
    `<text x="${MARGIN + 12}" y="${notesY + 16 + notes.length * 13}" font-size="8" font-family="sans-serif" fill="#555">• Schema conforme CEI EN 60617, CEI 82-25, CEI 64-8 (Sez. 712) e CEI 0-21.</text>`
  );
  svgElements.push(
    `<text x="${MARGIN + 12}" y="${notesY + 29 + notes.length * 13}" font-size="8" font-family="sans-serif" fill="#555">• Tutte le protezioni da verificare in sede di progetto esecutivo.</text>`
  );

  const legendX = A4_WIDTH - 320;
  const legendY = notesY - 5;
  svgElements.push(
    `<rect x="${legendX}" y="${legendY}" width="280" height="100" fill="#f9f9f9" stroke="#999" stroke-width="1" rx="3"/>`
  );
  svgElements.push(
    `<text x="${legendX + 10}" y="${legendY + 18}" font-size="9" font-family="sans-serif" font-weight="bold" fill="#000">Legenda Simboli CEI/IEC 60617</text>`
  );

  const legendItems = [
    { symbol: '☀', text: 'Stringa FV' },
    { symbol: '⊩', text: 'SPD' },
    { symbol: '◉', text: 'Fusibile' },
    { symbol: '⎯/⎯', text: 'Sezionatore' },
    { symbol: '[~]', text: 'Inverter' },
    { symbol: '⊕║⊖', text: 'Batteria' },
    { symbol: '⎍', text: 'Differenziale' },
    { symbol: '[PI]', text: 'SPI' },
    { symbol: '⧈', text: 'Contatore' },
    { symbol: '⏚', text: 'Terra' }
  ];

  legendItems.forEach((item, idx) => {
    const col = idx % 5;
    const row = Math.floor(idx / 5);
    const x = legendX + 15 + col * 52;
    const y = legendY + 35 + row * 30;
    svgElements.push(
      `<text x="${x}" y="${y}" font-size="11" font-family="sans-serif" fill="#000">${item.symbol}</text>`
    );
    svgElements.push(
      `<text x="${x}" y="${y + 12}" font-size="7" font-family="sans-serif" fill="#666">${item.text}</text>`
    );
  });

  const svg = `
    <svg width="${A4_WIDTH}" height="${A4_HEIGHT}" xmlns="http://www.w3.org/2000/svg">
      <rect width="100%" height="100%" fill="#fff"/>
      ${svgElements.join('\n')}
    </svg>
  `;

  return {
    svg,
    width: A4_WIDTH,
    height: A4_HEIGHT,
    notes,
  };
}
