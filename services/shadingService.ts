export type ObstacleType = 'building' | 'tree_deciduous' | 'tree_evergreen' | 'chimney' | 'parapet' | 'other';
export type ShadingDirection = 'E' | 'SE' | 'S' | 'SW' | 'W' | 'NE' | 'N' | 'NW';
export type ShadingPeriod = 'morning' | 'midday' | 'afternoon' | 'all_day';

export interface ShadingObstacle {
  id: string;
  type: ObstacleType;
  direction: ShadingDirection;
  period: ShadingPeriod;
  elevationAngle: number;
  widthAngle: number;
  distance: number;
  height: number;
  affectedPanelsPercentage: number;
  arrayId?: string; // ID della falda associata (opzionale per retrocompatibilità)
}

export interface ShadingAnalysis {
  obstacles: ShadingObstacle[];
  totalShadingLoss: number;
  effectiveWithOptimizers: number;
  monthlyLosses: number[];
  hourlyPattern: number[];
  perArrayLosses?: Map<string, { loss: number; lossWithOptimizers: number; monthlyLosses: number[] }>; // Perdite per falda
}

const DIRECTION_AZIMUTH: Record<ShadingDirection, number> = {
  'N': 0,
  'NE': 45,
  'E': 90,
  'SE': 135,
  'S': 180,
  'SW': 225,
  'W': 270,
  'NW': 315
};

const PERIOD_HOURS: Record<ShadingPeriod, number[]> = {
  'morning': [6, 7, 8, 9, 10],
  'midday': [11, 12, 13, 14],
  'afternoon': [15, 16, 17, 18, 19],
  'all_day': [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19]
};

const SOLAR_HEIGHT_FACTOR = [
  0.7,
  0.8,
  0.9,
  0.95,
  1.0,
  1.0,
  1.0,
  1.0,
  0.95,
  0.85,
  0.75,
  0.65
];

const OBSTACLE_BASE_IMPACT: Record<ObstacleType, number> = {
  'building': 1.0,
  'tree_deciduous': 0.7,
  'tree_evergreen': 0.9,
  'chimney': 0.6,
  'parapet': 0.5,
  'other': 0.8
};

const DECIDUOUS_SEASONAL_ADJUSTMENT = [
  0.3,
  0.4,
  0.7,
  0.9,
  1.0,
  1.0,
  1.0,
  1.0,
  0.9,
  0.7,
  0.4,
  0.3
];

export function calculateElevationAngle(height: number, distance: number): number {
  if (distance <= 0) return 90;
  const angleRad = Math.atan(height / distance);
  return (angleRad * 180) / Math.PI;
}

export function calculateWidthAngle(obstacleWidth: number, distance: number): number {
  if (distance <= 0) return 180;
  const halfWidth = obstacleWidth / 2;
  const angleRad = 2 * Math.atan(halfWidth / distance);
  return (angleRad * 180) / Math.PI;
}

function calculateSolarPosition(month: number, hour: number, latitude: number): { azimuth: number; elevation: number } {
  const dayOfYear = [15, 45, 74, 105, 135, 166, 196, 227, 258, 288, 319, 349][month];

  const declination = 23.45 * Math.sin((360 / 365) * (dayOfYear - 81) * (Math.PI / 180));

  const hourAngle = (hour - 12) * 15;

  const latRad = latitude * (Math.PI / 180);
  const declRad = declination * (Math.PI / 180);
  const hourAngleRad = hourAngle * (Math.PI / 180);

  const elevationRad = Math.asin(
    Math.sin(latRad) * Math.sin(declRad) +
    Math.cos(latRad) * Math.cos(declRad) * Math.cos(hourAngleRad)
  );
  const elevation = (elevationRad * 180) / Math.PI;

  // Calcolo azimuth corretto rispetto al sud
  // Azimuth = 0° Nord, 90° Est, 180° Sud, 270° Ovest
  const sinAzimuth = Math.cos(declRad) * Math.sin(hourAngleRad) / Math.cos(elevationRad);
  const cosAzimuth = (Math.sin(declRad) - Math.sin(latRad) * Math.sin(elevationRad)) /
                     (Math.cos(latRad) * Math.cos(elevationRad));

  let azimuth = Math.atan2(sinAzimuth, cosAzimuth) * (180 / Math.PI);

  // Converti da Sud=0° a Nord=0° (standard geografico)
  azimuth = azimuth + 180;
  if (azimuth < 0) azimuth += 360;
  if (azimuth >= 360) azimuth -= 360;

  return { azimuth, elevation: Math.max(0, elevation) };
}

function isObstacleShadingAtTime(
  obstacle: ShadingObstacle,
  solarAzimuth: number,
  solarElevation: number,
  panelAzimuthFromSouth: number
): { isShadowing: boolean; intensity: number } {
  if (solarElevation <= 0) {
    return { isShadowing: false, intensity: 0 };
  }

  const panelAzimuth = (panelAzimuthFromSouth + 180) % 360;

  const obstacleAzimuth = DIRECTION_AZIMUTH[obstacle.direction];

  let azimuthDiff = Math.abs(solarAzimuth - obstacleAzimuth);
  if (azimuthDiff > 180) azimuthDiff = 360 - azimuthDiff;

  const withinWidth = azimuthDiff <= obstacle.widthAngle / 2;

  // Calcola l'angolo più corto tra pannello e ostacolo
  let panelObstacleDiff = Math.abs(panelAzimuth - obstacleAzimuth);
  if (panelObstacleDiff > 180) panelObstacleDiff = 360 - panelObstacleDiff;

  // L'ostacolo è dietro se l'angolo è > 90° rispetto alla normale del pannello
  const isBehindPanel = panelObstacleDiff > 90;
  if (isBehindPanel) {
    return { isShadowing: false, intensity: 0 };
  }

  // L'ombra c'è quando il sole è SOTTO l'angolo di elevazione dell'ostacolo
  // cioè quando solarElevation < obstacleElevationAngle
  const elevationDiff = obstacle.elevationAngle - solarElevation;

  // Se il sole è sopra l'ostacolo (elevationDiff negativo), non c'è ombra
  if (elevationDiff < 0) {
    return { isShadowing: false, intensity: 0 };
  }

  // Se l'ostacolo è nell'angolo di azimuth corretto E il sole è sotto l'ostacolo
  if (withinWidth) {
    // Intensità basata su quanto il sole è coperto
    // Se elevationDiff grande = ombra piena, se piccolo = ombra parziale
    let intensity = Math.min(1.0, elevationDiff / 10); // 10° = ombra completa

    intensity *= obstacle.affectedPanelsPercentage / 100;

    return { isShadowing: true, intensity };
  }

  return { isShadowing: false, intensity: 0 };
}

// Funzioni di utilità geografica
function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000; // Raggio della Terra in metri
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function calculateBearing(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const lat1Rad = lat1 * Math.PI / 180;
  const lat2Rad = lat2 * Math.PI / 180;
  const y = Math.sin(dLon) * Math.cos(lat2Rad);
  const x = Math.cos(lat1Rad) * Math.sin(lat2Rad) -
    Math.sin(lat1Rad) * Math.cos(lat2Rad) * Math.cos(dLon);
  let bearing = Math.atan2(y, x) * 180 / Math.PI;
  return (bearing + 360) % 360;
}

// Calcola le perdite per una singola falda
function calculateShadingForArray(
  obstacles: ShadingObstacle[],
  latitude: number,
  panelAzimuth: number,
  hasOptimizers: boolean
): { loss: number; lossWithOptimizers: number; monthlyLosses: number[] } {
  const monthlyLosses: number[] = new Array(12).fill(0);

  for (let month = 0; month < 12; month++) {
    let monthlyLoss = 0;
    let monthlyHours = 0;

    for (let hour = 6; hour < 20; hour++) {
      const solar = calculateSolarPosition(month, hour, latitude);

      if (solar.elevation <= 0) continue;

      let hourShadingIntensity = 0;

      for (const obstacle of obstacles) {
        const { isShadowing, intensity } = isObstacleShadingAtTime(
          obstacle,
          solar.azimuth,
          solar.elevation,
          panelAzimuth
        );

        if (isShadowing) {
          let effectiveIntensity = intensity * OBSTACLE_BASE_IMPACT[obstacle.type];

          if (obstacle.type === 'tree_deciduous') {
            effectiveIntensity *= DECIDUOUS_SEASONAL_ADJUSTMENT[month];
          }

          hourShadingIntensity = 1 - (1 - hourShadingIntensity) * (1 - effectiveIntensity);
        }
      }

      monthlyLoss += hourShadingIntensity;
      monthlyHours++;
    }

    monthlyLosses[month] = monthlyHours > 0 ? (monthlyLoss / monthlyHours) * 100 : 0;
  }

  const totalShadingLoss = monthlyLosses.reduce((sum, loss) => sum + loss, 0) / 12;

  let effectiveWithOptimizers = totalShadingLoss;

  if (hasOptimizers && obstacles.length > 0) {
    const maxAffectedPanels = Math.max(...obstacles.map(o => o.affectedPanelsPercentage));
    const mitigationFactor = 0.50 - (maxAffectedPanels / 100) * 0.10;
    effectiveWithOptimizers = totalShadingLoss * (1 - mitigationFactor);
  }

  return {
    loss: totalShadingLoss,
    lossWithOptimizers: effectiveWithOptimizers,
    monthlyLosses
  };
}

export function calculateDetailedShading(
  obstacles: ShadingObstacle[],
  latitude: number,
  panelAzimuth: number,
  hasOptimizers: boolean,
  arrayAzimuths?: Map<string, number>,
  arrayPowers?: Map<string, number>,
  arrayPositions?: Map<string, { lat: number; lng: number }>,
  obstacleRawData?: Array<{ latlngs: [number, number][]; height: number; type: string }>
): ShadingAnalysis {
  const monthlyLosses: number[] = new Array(12).fill(0);
  const hourlyPattern: number[] = new Array(24).fill(0);
  const hourlyCount: number[] = new Array(24).fill(0);

  // Variabili per i risultati finali
  let totalShadingLoss = 0;
  let effectiveWithOptimizers = 0;

  // Se ci sono più falde con azimuth diversi, calcola le perdite per ogni falda
  const perArrayLosses = new Map<string, { loss: number; lossWithOptimizers: number; monthlyLosses: number[] }>();

  if (arrayAzimuths && arrayAzimuths.size > 0) {
    // Calcola le perdite per ogni falda
    for (const [arrayId, azimuth] of arrayAzimuths.entries()) {
      let arrayObstacles: ShadingObstacle[];

      // Se abbiamo le posizioni delle falde e i dati raw degli ostacoli, ricalcola gli ostacoli specifici per questa falda
      if (arrayPositions && obstacleRawData && arrayPositions.has(arrayId)) {
        const arrayPos = arrayPositions.get(arrayId)!;
        arrayObstacles = obstacleRawData.map(obsRaw => {
          const centerLat = obsRaw.latlngs.reduce((sum, p) => sum + p[0], 0) / obsRaw.latlngs.length;
          const centerLng = obsRaw.latlngs.reduce((sum, p) => sum + p[1], 0) / obsRaw.latlngs.length;

          const distance = calculateDistance(arrayPos.lat, arrayPos.lng, centerLat, centerLng);
          const bearing = calculateBearing(arrayPos.lat, arrayPos.lng, centerLat, centerLng);

          let direction: ShadingDirection = 'S';
          if (bearing >= 337.5 || bearing < 22.5) direction = 'N';
          else if (bearing >= 22.5 && bearing < 67.5) direction = 'NE';
          else if (bearing >= 67.5 && bearing < 112.5) direction = 'E';
          else if (bearing >= 112.5 && bearing < 157.5) direction = 'SE';
          else if (bearing >= 157.5 && bearing < 202.5) direction = 'S';
          else if (bearing >= 202.5 && bearing < 247.5) direction = 'SW';
          else if (bearing >= 247.5 && bearing < 292.5) direction = 'W';
          else direction = 'NW';

          const maxDist = Math.max(...obsRaw.latlngs.map(p =>
            calculateDistance(centerLat, centerLng, p[0], p[1])
          ));
          const width = (maxDist / distance) * 180 / Math.PI * 2;

          return createObstacle(
            'building',
            direction,
            distance,
            obsRaw.height,
            Math.min(width, 90),
            50
          );
        });
      } else {
        // Altrimenti, filtra gli ostacoli per questa specifica falda usando arrayId
        arrayObstacles = obstacles.filter(obs =>
          !obs.arrayId || obs.arrayId === arrayId
        );
      }

      const losses = calculateShadingForArray(arrayObstacles, latitude, azimuth, hasOptimizers);
      perArrayLosses.set(arrayId, losses);
    }

    // Calcola la media pesata in base alla potenza di ogni falda
    let totalPower = 0;

    if (perArrayLosses.size === 0) {
      // Nessuna falda configurata, ritorna valori zero
      totalShadingLoss = 0;
      effectiveWithOptimizers = 0;
    } else if (arrayPowers && arrayPowers.size > 0) {
      // Calcola totalPower
      for (const [arrayId, losses] of perArrayLosses.entries()) {
        const power = arrayPowers.get(arrayId) || 0;
        totalPower += power;
        totalShadingLoss += losses.loss * power;
        effectiveWithOptimizers += losses.lossWithOptimizers * power;
      }

      // Se totalPower > 0, usa media pesata, altrimenti fallback a media semplice
      if (totalPower > 0) {
        totalShadingLoss /= totalPower;
        effectiveWithOptimizers /= totalPower;
      } else {
        // Fallback: media semplice se tutte le potenze sono 0
        let sumLoss = 0;
        let sumLossWithOpt = 0;
        for (const losses of perArrayLosses.values()) {
          sumLoss += losses.loss;
          sumLossWithOpt += losses.lossWithOptimizers;
        }
        totalShadingLoss = sumLoss / perArrayLosses.size;
        effectiveWithOptimizers = sumLossWithOpt / perArrayLosses.size;
      }
    } else {
      // Media semplice se non ci sono potenze
      let sumLoss = 0;
      let sumLossWithOpt = 0;
      for (const losses of perArrayLosses.values()) {
        sumLoss += losses.loss;
        sumLossWithOpt += losses.lossWithOptimizers;
      }
      totalShadingLoss = sumLoss / perArrayLosses.size;
      effectiveWithOptimizers = sumLossWithOpt / perArrayLosses.size;
    }

    // Calcola le perdite mensili pesate
    if (perArrayLosses.size > 0) {
      for (let month = 0; month < 12; month++) {
        let monthlySum = 0;
        if (arrayPowers && arrayPowers.size > 0 && totalPower > 0) {
          // Media pesata mensile
          for (const [arrayId, losses] of perArrayLosses.entries()) {
            const power = arrayPowers.get(arrayId) || 0;
            monthlySum += losses.monthlyLosses[month] * power;
          }
          monthlyLosses[month] = monthlySum / totalPower;
        } else {
          // Media semplice mensile
          for (const losses of perArrayLosses.values()) {
            monthlySum += losses.monthlyLosses[month];
          }
          monthlyLosses[month] = monthlySum / perArrayLosses.size;
        }
      }
    }

    return {
      obstacles,
      totalShadingLoss,
      effectiveWithOptimizers,
      monthlyLosses,
      hourlyPattern,
      perArrayLosses
    };
  } else {
    // Calcolo standard per tutti gli ostacoli
    for (let month = 0; month < 12; month++) {
      let monthlyLoss = 0;
      let monthlyHours = 0;

      for (let hour = 6; hour < 20; hour++) {
        const solar = calculateSolarPosition(month, hour, latitude);

        if (solar.elevation <= 0) continue;

        let hourShadingIntensity = 0;

        for (const obstacle of obstacles) {
          const { isShadowing, intensity } = isObstacleShadingAtTime(
            obstacle,
            solar.azimuth,
            solar.elevation,
            panelAzimuth
          );

          if (isShadowing) {
            let effectiveIntensity = intensity * OBSTACLE_BASE_IMPACT[obstacle.type];

            if (obstacle.type === 'tree_deciduous') {
              effectiveIntensity *= DECIDUOUS_SEASONAL_ADJUSTMENT[month];
            }

            hourShadingIntensity = 1 - (1 - hourShadingIntensity) * (1 - effectiveIntensity);
          }
        }

        monthlyLoss += hourShadingIntensity;
        monthlyHours++;

        hourlyPattern[hour] += hourShadingIntensity;
        hourlyCount[hour]++;
      }

      monthlyLosses[month] = monthlyHours > 0 ? (monthlyLoss / monthlyHours) * 100 : 0;
    }

    for (let h = 0; h < 24; h++) {
      if (hourlyCount[h] > 0) {
        hourlyPattern[h] = (hourlyPattern[h] / hourlyCount[h]) * 100;
      }
    }

    totalShadingLoss = monthlyLosses.reduce((sum, loss) => sum + loss, 0) / 12;

    effectiveWithOptimizers = totalShadingLoss;

    if (hasOptimizers && obstacles.length > 0) {
      const maxAffectedPanels = Math.max(...obstacles.map(o => o.affectedPanelsPercentage));
      const mitigationFactor = 0.50 - (maxAffectedPanels / 100) * 0.10;
      effectiveWithOptimizers = totalShadingLoss * (1 - mitigationFactor);
    }
  }

  return {
    obstacles,
    totalShadingLoss,
    effectiveWithOptimizers,
    monthlyLosses,
    hourlyPattern,
    perArrayLosses: perArrayLosses.size > 0 ? perArrayLosses : undefined
  };
}

export function createObstacle(
  type: ObstacleType,
  direction: ShadingDirection,
  distance: number,
  height: number,
  width: number,
  affectedPanelsPercentage: number
): ShadingObstacle {
  const elevationAngle = calculateElevationAngle(height, distance);
  const widthAngle = calculateWidthAngle(width, distance);

  let period: ShadingPeriod;
  const dirAz = DIRECTION_AZIMUTH[direction];

  if (dirAz >= 45 && dirAz <= 135) {
    period = 'morning';
  } else if (dirAz >= 135 && dirAz <= 225) {
    period = 'midday';
  } else if (dirAz >= 225 && dirAz <= 315) {
    period = 'afternoon';
  } else {
    period = 'all_day';
  }

  return {
    id: `${type}-${direction}-${Date.now()}-${Math.random()}`,
    type,
    direction,
    period,
    elevationAngle,
    widthAngle,
    distance,
    height,
    affectedPanelsPercentage
  };
}

export function getObstacleTypeLabel(type: ObstacleType): string {
  const labels: Record<ObstacleType, string> = {
    'building': 'Edificio',
    'tree_deciduous': 'Albero Caducifoglie',
    'tree_evergreen': 'Albero Sempreverde',
    'chimney': 'Camino/Antenna',
    'parapet': 'Parapetto/Muro',
    'other': 'Altro'
  };
  return labels[type];
}

export function getDirectionLabel(direction: ShadingDirection): string {
  const labels: Record<ShadingDirection, string> = {
    'N': 'Nord',
    'NE': 'Nord-Est',
    'E': 'Est',
    'SE': 'Sud-Est',
    'S': 'Sud',
    'SW': 'Sud-Ovest',
    'W': 'Ovest',
    'NW': 'Nord-Ovest'
  };
  return labels[direction];
}

export function getPeriodLabel(period: ShadingPeriod): string {
  const labels: Record<ShadingPeriod, string> = {
    'morning': 'Mattina',
    'midday': 'Mezzogiorno',
    'afternoon': 'Pomeriggio',
    'all_day': 'Tutto il giorno'
  };
  return labels[period];
}

// Combina le perdite di più falde pesandole in base alla produzione
export function combineArrayShadingLosses(
  perArrayLosses: Map<string, { loss: number; lossWithOptimizers: number }>,
  arrayProductions: Map<string, number> // kWh/anno per falda
): { totalLoss: number; totalLossWithOptimizers: number } {
  let totalProduction = 0;
  let weightedLoss = 0;
  let weightedLossWithOptimizers = 0;

  // Calcola la produzione totale
  for (const [arrayId, production] of arrayProductions.entries()) {
    totalProduction += production;
  }

  if (totalProduction === 0) {
    return { totalLoss: 0, totalLossWithOptimizers: 0 };
  }

  // Calcola la media pesata delle perdite
  for (const [arrayId, losses] of perArrayLosses.entries()) {
    const production = arrayProductions.get(arrayId) || 0;
    const weight = production / totalProduction;

    weightedLoss += losses.loss * weight;
    weightedLossWithOptimizers += losses.lossWithOptimizers * weight;
  }

  return {
    totalLoss: weightedLoss,
    totalLossWithOptimizers: weightedLossWithOptimizers
  };
}
