export interface MeasurementSegment {
  id: string;
  start: { lat: number; lng: number };
  end: { lat: number; lng: number };
  distance: number;
}

export function calculateDistance(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371000;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) *
    Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLng / 2) *
    Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function formatDistance(meters: number): string {
  if (meters < 0.2) {
    return '~0 m';
  }

  if (meters < 1) {
    return `${meters.toFixed(1)} m`;
  }

  if (meters < 10) {
    return `${meters.toFixed(1)} m`;
  }

  if (meters < 1000) {
    return `${Math.round(meters)} m`;
  }

  return `${(meters / 1000).toFixed(2)} km`;
}

export function getMidpoint(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): { lat: number; lng: number } {
  return {
    lat: (lat1 + lat2) / 2,
    lng: (lng1 + lng2) / 2
  };
}

export function getOffsetPosition(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
  offsetMeters: number = 10
): { lat: number; lng: number } {
  const mid = getMidpoint(lat1, lng1, lat2, lng2);

  const dx = lng2 - lng1;
  const dy = lat2 - lat1;
  const length = Math.sqrt(dx * dx + dy * dy);

  if (length === 0) return mid;

  const normalX = -dy / length;
  const normalY = dx / length;

  const metersPerDegree = 111320;
  const offsetDegrees = offsetMeters / metersPerDegree;

  return {
    lat: mid.lat + normalY * offsetDegrees,
    lng: mid.lng + normalX * offsetDegrees
  };
}
