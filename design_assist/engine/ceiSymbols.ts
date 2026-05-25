export interface CEISymbol {
  width: number;
  height: number;
  svg: string;
  connectionPoints: { [key: string]: { x: number; y: number } };
}

export const CEI_SYMBOLS: { [key: string]: CEISymbol } = {
  pv_string: {
    width: 70,
    height: 50,
    svg: `
      <circle cx="35" cy="25" r="22" fill="none" stroke="#000" stroke-width="1.5"/>
      <line x1="35" y1="10" x2="35" y2="5" stroke="#000" stroke-width="1.5"/>
      <line x1="35" y1="40" x2="35" y2="45" stroke="#000" stroke-width="1.5"/>
      <line x1="20" y1="25" x2="15" y2="25" stroke="#000" stroke-width="1.5"/>
      <line x1="50" y1="25" x2="55" y2="25" stroke="#000" stroke-width="1.5"/>
      <line x1="23" y1="14" x2="19" y2="10" stroke="#000" stroke-width="1.5"/>
      <line x1="47" y1="14" x2="51" y2="10" stroke="#000" stroke-width="1.5"/>
      <line x1="47" y1="36" x2="51" y2="40" stroke="#000" stroke-width="1.5"/>
      <line x1="23" y1="36" x2="19" y2="40" stroke="#000" stroke-width="1.5"/>
      <text x="35" y="30" text-anchor="middle" font-size="16" fill="#000">☀</text>
    `,
    connectionPoints: { out: { x: 70, y: 25 } },
  },

  combiner: {
    width: 90,
    height: 70,
    svg: `
      <rect x="5" y="5" width="80" height="60" fill="#f9f9f9" stroke="#000" stroke-width="1.5"/>
      <line x1="20" y1="15" x2="20" y2="30" stroke="#000" stroke-width="1.5"/>
      <rect x="16" y="30" width="8" height="12" fill="#fff" stroke="#000" stroke-width="1.5"/>
      <line x1="20" y1="42" x2="20" y2="55" stroke="#000" stroke-width="1.5"/>
      <line x1="45" y1="15" x2="45" y2="30" stroke="#000" stroke-width="1.5"/>
      <rect x="41" y="30" width="8" height="12" fill="#fff" stroke="#000" stroke-width="1.5"/>
      <line x1="45" y1="42" x2="45" y2="55" stroke="#000" stroke-width="1.5"/>
      <line x1="70" y1="15" x2="70" y2="30" stroke="#000" stroke-width="1.5"/>
      <rect x="66" y="30" width="8" height="12" fill="#fff" stroke="#000" stroke-width="1.5"/>
      <line x1="70" y1="42" x2="70" y2="55" stroke="#000" stroke-width="1.5"/>
      <line x1="15" y1="55" x2="75" y2="55" stroke="#000" stroke-width="2"/>
      <polyline points="35,48 40,55 45,48" fill="none" stroke="#000" stroke-width="1.5"/>
      <polyline points="50,48 55,55 60,48" fill="none" stroke="#000" stroke-width="1.5"/>
    `,
    connectionPoints: { in1: { x: 0, y: 25 }, in2: { x: 0, y: 35 }, in3: { x: 0, y: 45 }, out: { x: 90, y: 55 } },
  },

  dc_disconnect: {
    width: 60,
    height: 40,
    svg: `
      <line x1="0" y1="20" x2="18" y2="20" stroke="#d91e18" stroke-width="2"/>
      <circle cx="18" cy="20" r="3" fill="#d91e18"/>
      <line x1="18" y1="20" x2="36" y2="8" stroke="#d91e18" stroke-width="2"/>
      <circle cx="42" cy="20" r="3" fill="#d91e18"/>
      <line x1="42" y1="20" x2="60" y2="20" stroke="#d91e18" stroke-width="2"/>
      <path d="M 25 6 L 30 6 L 30 10 L 25 10 Z" fill="none" stroke="#666" stroke-width="1"/>
      <text x="30" y="36" text-anchor="middle" font-size="9" font-family="sans-serif" fill="#333">⎯/⎯</text>
    `,
    connectionPoints: { in: { x: 0, y: 20 }, out: { x: 60, y: 20 } },
  },

  fuse: {
    width: 50,
    height: 30,
    svg: `
      <line x1="0" y1="15" x2="12" y2="15" stroke="#000" stroke-width="1.5"/>
      <rect x="12" y="8" width="26" height="14" fill="#fff" stroke="#000" stroke-width="1.5" rx="2"/>
      <circle cx="25" cy="15" r="6" fill="none" stroke="#000" stroke-width="1.5"/>
      <line x1="38" y1="15" x2="50" y2="15" stroke="#000" stroke-width="1.5"/>
      <text x="25" y="18" text-anchor="middle" font-size="10" fill="#000">◉</text>
    `,
    connectionPoints: { in: { x: 0, y: 15 }, out: { x: 50, y: 15 } },
  },

  spd_dc: {
    width: 35,
    height: 55,
    svg: `
      <line x1="17.5" y1="0" x2="17.5" y2="12" stroke="#d91e18" stroke-width="1.5"/>
      <polyline points="12,12 17.5,24 23,12" fill="none" stroke="#d91e18" stroke-width="1.5"/>
      <polyline points="12,24 17.5,36 23,24" fill="none" stroke="#d91e18" stroke-width="1.5"/>
      <line x1="17.5" y1="36" x2="17.5" y2="43" stroke="#d91e18" stroke-width="1.5"/>
      <line x1="8" y1="43" x2="27" y2="43" stroke="#008000" stroke-width="2"/>
      <line x1="11" y1="47" x2="24" y2="47" stroke="#008000" stroke-width="1.5"/>
      <line x1="14" y1="51" x2="21" y2="51" stroke="#008000" stroke-width="1"/>
      <text x="32" y="28" font-size="8" font-family="sans-serif" fill="#000">⊩</text>
    `,
    connectionPoints: { in: { x: 17.5, y: 0 }, gnd: { x: 17.5, y: 55 } },
  },

  inverter: {
    width: 110,
    height: 90,
    svg: `
      <rect x="5" y="5" width="100" height="80" fill="#e6f3ff" stroke="#000" stroke-width="2"/>
      <line x1="25" y1="35" x2="40" y2="35" stroke="#d91e18" stroke-width="2"/>
      <text x="28" y="32" font-size="10" font-family="sans-serif" fill="#d91e18">DC</text>
      <rect x="40" y="25" width="30" height="30" fill="#fff" stroke="#000" stroke-width="1.5" rx="2"/>
      <text x="55" y="45" text-anchor="middle" font-size="14" font-family="sans-serif" fill="#000">=~</text>
      <line x1="70" y1="40" x2="85" y2="40" stroke="#000" stroke-width="2"/>
      <path d="M 73 40 Q 76 35, 79 40 T 85 40" stroke="#000" fill="none" stroke-width="1.5"/>
      <text x="82" y="37" font-size="10" font-family="sans-serif" fill="#000">AC</text>
      <text x="55" y="18" text-anchor="middle" font-size="9" font-family="sans-serif" font-weight="bold" fill="#000">[~]</text>
    `,
    connectionPoints: {
      dc_in: { x: 0, y: 40 },
      ac_out: { x: 110, y: 40 },
      gnd: { x: 55, y: 90 },
    },
  },

  inverter_hybrid: {
    width: 110,
    height: 90,
    svg: `
      <rect x="5" y="5" width="100" height="80" fill="#fff4e6" stroke="#ff9900" stroke-width="2"/>
      <line x1="25" y1="30" x2="40" y2="30" stroke="#d91e18" stroke-width="2"/>
      <text x="28" y="27" font-size="9" font-family="sans-serif" fill="#d91e18">DC</text>
      <rect x="40" y="20" width="30" height="30" fill="#fff" stroke="#000" stroke-width="1.5" rx="2"/>
      <text x="55" y="38" text-anchor="middle" font-size="14" font-family="sans-serif" fill="#000">=~</text>
      <line x1="70" y1="35" x2="85" y2="35" stroke="#000" stroke-width="2"/>
      <path d="M 73 35 Q 76 30, 79 35 T 85 35" stroke="#000" fill="none" stroke-width="1.5"/>
      <text x="82" y="32" font-size="9" font-family="sans-serif" fill="#000">AC</text>
      <line x1="45" y1="50" x2="65" y2="50" stroke="#ff9900" stroke-width="2"/>
      <text x="55" y="48" text-anchor="middle" font-size="8" font-family="sans-serif" fill="#ff9900">BATT</text>
      <text x="55" y="15" text-anchor="middle" font-size="9" font-family="sans-serif" font-weight="bold" fill="#ff9900">HYBRID</text>
    `,
    connectionPoints: {
      dc_in: { x: 0, y: 35 },
      ac_out: { x: 110, y: 35 },
      battery: { x: 55, y: 90 },
      gnd: { x: 55, y: 0 },
    },
  },

  battery: {
    width: 70,
    height: 80,
    svg: `
      <rect x="15" y="25" width="40" height="40" fill="#fff" stroke="#ff9900" stroke-width="2" rx="2"/>
      <line x1="23" y1="35" x2="23" y2="55" stroke="#ff9900" stroke-width="2.5"/>
      <line x1="30" y1="35" x2="30" y2="55" stroke="#ff9900" stroke-width="2.5"/>
      <line x1="37" y1="35" x2="37" y2="55" stroke="#ff9900" stroke-width="2.5"/>
      <line x1="47" y1="35" x2="47" y2="55" stroke="#ff9900" stroke-width="2.5"/>
      <rect x="30" y="20" width="10" height="5" fill="#ff9900" stroke="#ff9900" stroke-width="1"/>
      <text x="35" y="15" text-anchor="middle" font-size="14" font-family="sans-serif" fill="#000">⊕</text>
      <text x="35" y="77" text-anchor="middle" font-size="14" font-family="sans-serif" fill="#000">⊖</text>
      <line x1="35" y1="0" x2="35" y2="20" stroke="#ff9900" stroke-width="2"/>
      <line x1="35" y1="65" x2="35" y2="80" stroke="#ff9900" stroke-width="2"/>
    `,
    connectionPoints: { in: { x: 35, y: 0 }, out: { x: 35, y: 80 } },
  },

  ac_breaker: {
    width: 50,
    height: 40,
    svg: `
      <line x1="0" y1="20" x2="13" y2="20" stroke="#000" stroke-width="2"/>
      <rect x="13" y="10" width="24" height="20" fill="#fff" stroke="#000" stroke-width="1.5" rx="1"/>
      <line x1="20" y1="15" x2="20" y2="25" stroke="#000" stroke-width="1.5"/>
      <line x1="30" y1="15" x2="30" y2="25" stroke="#000" stroke-width="1.5"/>
      <line x1="37" y1="20" x2="50" y2="20" stroke="#000" stroke-width="2"/>
      <text x="25" y="37" text-anchor="middle" font-size="9" font-family="sans-serif" fill="#000">─/─</text>
    `,
    connectionPoints: { in: { x: 0, y: 20 }, out: { x: 50, y: 20 } },
  },

  rcd: {
    width: 50,
    height: 50,
    svg: `
      <line x1="0" y1="25" x2="12" y2="25" stroke="#000" stroke-width="2"/>
      <circle cx="25" cy="25" r="13" fill="#fff" stroke="#000" stroke-width="1.5"/>
      <path d="M 19 20 Q 25 23, 31 20" stroke="#000" fill="none" stroke-width="1.5"/>
      <path d="M 19 30 Q 25 27, 31 30" stroke="#000" fill="none" stroke-width="1.5"/>
      <line x1="38" y1="25" x2="50" y2="25" stroke="#000" stroke-width="2"/>
      <text x="25" y="47" text-anchor="middle" font-size="8" font-family="sans-serif" fill="#000">⎍</text>
    `,
    connectionPoints: { in: { x: 0, y: 25 }, out: { x: 50, y: 25 } },
  },

  spi: {
    width: 75,
    height: 55,
    svg: `
      <rect x="5" y="5" width="65" height="45" fill="#ffe6e6" stroke="#d91e18" stroke-width="2"/>
      <text x="37.5" y="25" text-anchor="middle" font-size="11" font-family="sans-serif" font-weight="bold" fill="#d91e18">SPI</text>
      <text x="37.5" y="37" text-anchor="middle" font-size="7" font-family="sans-serif" fill="#333">CEI 0-21</text>
      <text x="37.5" y="45" text-anchor="middle" font-size="7" font-family="sans-serif" fill="#333">[PI]</text>
    `,
    connectionPoints: { in: { x: 0, y: 27.5 }, out: { x: 75, y: 27.5 } },
  },

  meter: {
    width: 55,
    height: 55,
    svg: `
      <circle cx="27.5" cy="27.5" r="24" fill="#fff" stroke="#000" stroke-width="1.5"/>
      <path d="M 17 32 L 27.5 22 L 32 27" stroke="#000" fill="none" stroke-width="2"/>
      <text x="27.5" y="48" text-anchor="middle" font-size="8" font-family="sans-serif" fill="#000">⧈</text>
    `,
    connectionPoints: { in: { x: 0, y: 27.5 }, out: { x: 55, y: 27.5 } },
  },

  grid: {
    width: 70,
    height: 60,
    svg: `
      <circle cx="35" cy="30" r="26" fill="#e6ffe6" stroke="#008000" stroke-width="2"/>
      <path d="M 15 30 Q 25 20, 35 30 T 55 30" stroke="#008000" fill="none" stroke-width="2"/>
      <text x="35" y="50" text-anchor="middle" font-size="9" font-family="sans-serif" font-weight="bold" fill="#008000">RETE</text>
    `,
    connectionPoints: { in: { x: 0, y: 30 } },
  },

  ground: {
    width: 30,
    height: 40,
    svg: `
      <line x1="15" y1="0" x2="15" y2="22" stroke="#008000" stroke-width="2"/>
      <line x1="5" y1="22" x2="25" y2="22" stroke="#008000" stroke-width="2"/>
      <line x1="8" y1="28" x2="22" y2="28" stroke="#008000" stroke-width="1.5"/>
      <line x1="11" y1="34" x2="19" y2="34" stroke="#008000" stroke-width="1"/>
      <text x="15" y="18" text-anchor="middle" font-size="10" font-family="sans-serif" fill="#008000">⏚</text>
    `,
    connectionPoints: { in: { x: 15, y: 0 } },
  },
};

export function createWire(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  type: 'dc' | 'ac' | 'battery' | 'ground',
  label?: string
): string {
  const colors = {
    dc: '#d91e18',
    ac: '#000',
    battery: '#ff9900',
    ground: '#008000',
  };

  const strokeWidths = {
    dc: 1.5,
    ac: 1.5,
    battery: 1.5,
    ground: 1,
  };

  const color = colors[type];
  const strokeWidth = strokeWidths[type];

  let svg = `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${strokeWidth}"/>`;

  if (label) {
    const midX = (x1 + x2) / 2;
    const midY = (y1 + y2) / 2;
    const offsetY = y1 === y2 ? -8 : 0;
    svg += `<text x="${midX}" y="${midY + offsetY}" text-anchor="middle" font-size="8" font-family="sans-serif" fill="#333">${label}</text>`;
  }

  return svg;
}

export function createZoneBox(
  x: number,
  y: number,
  width: number,
  height: number,
  title: string,
  code: string
): string {
  return `
    <rect x="${x}" y="${y}" width="${width}" height="${height}"
          fill="none" stroke="#999" stroke-width="1.5" stroke-dasharray="8,4" rx="5"/>
    <rect x="${x + 8}" y="${y - 12}" width="${title.length * 7 + code.length * 7 + 20}" height="20"
          fill="#fff" stroke="#999" stroke-width="1"/>
    <text x="${x + 15}" y="${y + 2}" font-size="10" font-family="sans-serif" font-weight="bold" fill="#000">${code}</text>
    <text x="${x + 30}" y="${y + 2}" font-size="10" font-family="sans-serif" fill="#555">– ${title}</text>
  `;
}
