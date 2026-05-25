interface PVGISResponse {
  outputs: {
    totals: {
      fixed: {
        'E_y': number;
      };
    };
    monthly?: {
      fixed: Array<{
        month: number;
        'T2m': number;
      }>;
    };
  };
}

interface PVGISParams {
  latitude: number;
  longitude: number;
  tilt: number;
  azimuth: number;
  peakPower?: number;
}

export interface PVGISResult {
  yearlyProduction: number;
  avgTemp?: number;
}

const DEFAULT_PEAK_POWER = 1;

const cache = new Map<string, { data: PVGISResult; timestamp: number }>();
const CACHE_DURATION = 7 * 24 * 60 * 60 * 1000;

function getCacheKey(params: PVGISParams): string {
  return `${params.latitude.toFixed(2)}_${params.longitude.toFixed(2)}_${params.tilt}_${params.azimuth}`;
}

export async function getYearlyProduction(params: PVGISParams): Promise<PVGISResult> {
  const cacheKey = getCacheKey(params);
  console.log(`🔑 Cache key: ${cacheKey} (lat: ${params.latitude}, lon: ${params.longitude})`);

  const cached = cache.get(cacheKey);

  if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
    console.log('🔄 Using cached PVGIS data:', cached.data);
    return cached.data;
  }

  console.log('🆕 Making new PVGIS request for:', params);

  let data: PVGISResponse | null = null;

  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;

  if (supabaseUrl) {
    try {
      const edgeFunctionUrl = `${supabaseUrl}/functions/v1/pvgis-proxy`;
      const url = new URL(edgeFunctionUrl);
      url.searchParams.append('lat', params.latitude.toString());
      url.searchParams.append('lon', params.longitude.toString());
      url.searchParams.append('peakpower', (params.peakPower || DEFAULT_PEAK_POWER).toString());
      url.searchParams.append('loss', '0');
      url.searchParams.append('angle', params.tilt.toString());
      url.searchParams.append('aspect', params.azimuth.toString());
      url.searchParams.append('usehorizon', '1');
      url.searchParams.append('raddatabase', 'PVGIS-SARAH3');

      console.log('🌐 Trying PVGIS via Supabase Edge Function');

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000);

      const response = await fetch(url.toString(), {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
        },
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (response.ok) {
        data = await response.json();
        console.log('✅ Edge Function succeeded');
      } else {
        throw new Error(`Edge function returned ${response.status}`);
      }
    } catch (edgeError) {
      console.warn('⚠️ Edge Function failed, using fallback calculation');
    }
  }

  if (!data) {
    console.warn('⚠️ PVGIS data unavailable, will use fallback calculation');
    throw new Error('PVGIS service temporarily unavailable');
  }

  if (!data || !data.outputs?.totals?.fixed?.['E_y']) {
    console.error('❌ Invalid PVGIS response structure:', data);
    throw new Error('Risposta PVGIS non valida: dati di produzione mancanti');
  }

  const yearlyProduction = data.outputs.totals.fixed['E_y'];

  let avgTemp: number | undefined;
  if (data.outputs.monthly?.fixed) {
    const temps = data.outputs.monthly.fixed.map(m => m['T2m']).filter(t => !isNaN(t));
    if (temps.length > 0) {
      avgTemp = temps.reduce((sum, t) => sum + t, 0) / temps.length;
    }
  }

  console.log('✅ PVGIS success:', yearlyProduction, 'kWh/kWp/year');

  const result: PVGISResult = {
    yearlyProduction,
    avgTemp
  };

  cache.set(cacheKey, {
    data: result,
    timestamp: Date.now()
  });

  return result;
}

export function clearCache(): void {
  cache.clear();
  console.log('🗑️ PVGIS cache cleared');
}
