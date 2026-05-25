import { getTemperatureForCoordinates } from './temperatureData';

interface GeocodeResult {
  latitude: number;
  longitude: number;
  displayName: string;
  avgTemp?: number;
}

const geocodeCache = new Map<string, { result: GeocodeResult; timestamp: number }>();
const CACHE_DURATION = 30 * 24 * 60 * 60 * 1000;

let lastRequestTime = 0;
const MIN_REQUEST_INTERVAL = 1000;

export async function geocodeAddress(address: string): Promise<GeocodeResult> {
  const cacheKey = address.toLowerCase().trim();
  const cached = geocodeCache.get(cacheKey);

  if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
    return cached.result;
  }

  const now = Date.now();
  const timeSinceLastRequest = now - lastRequestTime;
  if (timeSinceLastRequest < MIN_REQUEST_INTERVAL) {
    await new Promise(resolve => setTimeout(resolve, MIN_REQUEST_INTERVAL - timeSinceLastRequest));
  }

  try {
    const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/nominatim-proxy?q=${encodeURIComponent(address)}`;

    const response = await fetch(apiUrl, {
      headers: {
        'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json',
      }
    });

    lastRequestTime = Date.now();

    if (!response.ok) {
      throw new Error('Errore nella risposta del servizio di geocoding');
    }

    const data = await response.json();

    if (!data || data.length === 0) {
      throw new Error('Indirizzo non trovato. Verifica l\'indirizzo inserito.');
    }

    const latitude = parseFloat(data[0].lat);
    const longitude = parseFloat(data[0].lon);
    const avgTemp = getTemperatureForCoordinates(latitude, longitude);

    const result: GeocodeResult = {
      latitude,
      longitude,
      displayName: data[0].display_name,
      avgTemp
    };

    geocodeCache.set(cacheKey, { result, timestamp: Date.now() });

    return result;
  } catch (error) {
    if (error instanceof Error) {
      throw error;
    }
    throw new Error('Errore durante la geocodifica dell\'indirizzo');
  }
}
