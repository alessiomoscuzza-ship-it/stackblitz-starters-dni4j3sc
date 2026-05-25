import React, { useEffect, useState, useRef } from 'react';
import type { ShadingObstacle } from '../services/shadingService';
import { calculateDetailedShading, createObstacle } from '../services/shadingService';
import { calculateDistance, formatDistance, getMidpoint, getOffsetPosition, type MeasurementSegment } from '../services/measurementService';

interface MapShadingEditorProps {
  obstacles: ShadingObstacle[];
  onChange: (obstacles: ShadingObstacle[]) => void;
  latitude: number;
  longitude: number;
  panelAzimuth: number;
  hasOptimizers: boolean;
  mapData?: {
    drawnObstacles: DrawnObstacle[];
    pvSystems: PVSystem[];
  };
  onMapDataChange?: (mapData: { drawnObstacles: DrawnObstacle[]; pvSystems: PVSystem[] }) => void;
  pvArrays?: Array<{ id: string; name: string; azimuth: number; power?: number }>; // Falde configurate
}

interface DrawnObstacle {
  id: string;
  latlngs: [number, number][];
  obstacleHeight: number;
  name: string;
  arrayId?: string; // ID della falda associata
}

interface PVSystem {
  id: string; // ID della falda
  name: string; // Nome della falda
  latlngs: [number, number][];
  center: [number, number];
}

const MapShadingEditor: React.FC<MapShadingEditorProps> = ({
  obstacles,
  onChange,
  latitude,
  longitude,
  panelAzimuth,
  hasOptimizers,
  mapData,
  onMapDataChange,
  pvArrays
}) => {
  const [zoom, setZoom] = useState(20);
  const [loadError, setLoadError] = useState(false);
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [drawnObstacles, setDrawnObstacles] = useState<DrawnObstacle[]>(mapData?.drawnObstacles || []);
  const [pvSystems, setPvSystems] = useState<PVSystem[]>(mapData?.pvSystems || []);
  const [selectedObstacle, setSelectedObstacle] = useState<string | null>(null);
  const [selectedPvSystemId, setSelectedPvSystemId] = useState<string | null>(null);
  const [drawingPoints, setDrawingPoints] = useState<[number, number][]>([]);
  const [mode, setMode] = useState<'select' | 'draw-pv' | 'draw-obstacle' | 'edit-pv' | 'edit-obstacle'>('select');
  const [selectedArrayId, setSelectedArrayId] = useState<string | null>(
    pvArrays && pvArrays.length > 0 ? pvArrays[0].id : null
  );

  // Simulation controls
  const [selectedMonth, setSelectedMonth] = useState(5);
  const [selectedHour, setSelectedHour] = useState(12);

  // Measurement visibility toggle
  const [measurementsVisible, setMeasurementsVisible] = useState(true);
  const [currentMousePos, setCurrentMousePos] = useState<{ lat: number; lng: number } | null>(null);

  // Sync local state with mapData prop when it changes from outside
  useEffect(() => {
    if (mapData?.pvSystems) {
      setPvSystems(mapData.pvSystems);
    }
    if (mapData?.drawnObstacles) {
      setDrawnObstacles(mapData.drawnObstacles);
    }
  }, [mapData]);

  // Update selectedArrayId when pvArrays changes
  useEffect(() => {
    if (pvArrays && pvArrays.length > 0 && !selectedArrayId) {
      setSelectedArrayId(pvArrays[0].id);
    }
  }, [pvArrays]);

  // Reset pan offset when zoom changes
  useEffect(() => {
    setPanOffset({ x: 0, y: 0 });
  }, [zoom]);

  // Validate coordinates
  const validLat = !isNaN(latitude) && latitude !== 0 ? latitude : 41.9028;
  const validLng = !isNaN(longitude) && longitude !== 0 ? longitude : 12.4964;

  // Calculate sun position function
  const calculateSolarPosition = (month: number, hour: number, lat: number) => {
    try {
      const dayOfYear = [15, 45, 74, 105, 135, 166, 196, 227, 258, 288, 319, 349][month];
      const declination = 23.45 * Math.sin((360 / 365) * (dayOfYear - 81) * (Math.PI / 180));
      const hourAngle = (hour - 12) * 15;

      const latRad = lat * (Math.PI / 180);
      const declRad = declination * (Math.PI / 180);
      const hourAngleRad = hourAngle * (Math.PI / 180);

      const sinElevation = Math.sin(latRad) * Math.sin(declRad) +
        Math.cos(latRad) * Math.cos(declRad) * Math.cos(hourAngleRad);
      const elevationRad = Math.asin(Math.max(-1, Math.min(1, sinElevation)));
      const elevation = (elevationRad * 180) / Math.PI;

      // Calcolo azimuth: convenzione geografica 0°=Nord, 90°=Est, 180°=Sud, 270°=Ovest
      // Formula NOAA (National Oceanic and Atmospheric Administration)
      // Azimuth dall'equazione orizzontale
      const cosZenith = Math.sin(elevationRad);
      const sinAzimuth = Math.cos(declRad) * Math.sin(hourAngleRad) / Math.cos(elevationRad);
      const cosAzimuth = (Math.sin(declRad) - Math.sin(latRad) * cosZenith) /
                         (Math.cos(latRad) * Math.cos(elevationRad));

      // atan2(sin, cos) dà l'angolo in radianti
      // Questa formula dà azimuth con Nord=0°, positivo verso Est
      let azimuth = Math.atan2(sinAzimuth, cosAzimuth) * (180 / Math.PI);

      // Normalizza tra 0 e 360
      if (azimuth < 0) azimuth += 360;
      if (azimuth >= 360) azimuth -= 360;

      return { elevation, azimuth };
    } catch (e) {
      return { elevation: 0, azimuth: 180 };
    }
  };

  // Calculate current sun position
  const sunPosition = calculateSolarPosition(selectedMonth, selectedHour, validLat);

  // Determine if sun is visible
  const getSunriseSunsetHours = (month: number, lat: number) => {
    const daylightHours = [10, 11, 12, 13, 14, 15, 14, 13, 12, 11, 10, 9][month];
    const sunrise = 12 - daylightHours / 2;
    const sunset = 12 + daylightHours / 2;
    return { sunrise, sunset };
  };

  const { sunrise, sunset } = getSunriseSunsetHours(selectedMonth, validLat);
  const isDaytime = selectedHour >= sunrise && selectedHour <= sunset;
  const sunVisible = sunPosition.elevation > 0 && isDaytime && !isNaN(sunPosition.azimuth) && !isNaN(sunPosition.elevation);

  // Calculate distance between two lat/lng points in meters
  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371000;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  // Calculate bearing between two points
  const calculateBearing = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const lat1Rad = lat1 * Math.PI / 180;
    const lat2Rad = lat2 * Math.PI / 180;
    const y = Math.sin(dLon) * Math.cos(lat2Rad);
    const x = Math.cos(lat1Rad) * Math.sin(lat2Rad) -
      Math.sin(lat1Rad) * Math.cos(lat2Rad) * Math.cos(dLon);
    let bearing = Math.atan2(y, x) * 180 / Math.PI;
    return (bearing + 360) % 360;
  };

  // Convex Hull algorithm (Graham Scan) per trovare il perimetro esterno
  const convexHull = (points: [number, number][]): [number, number][] => {
    if (points.length < 3) return points;

    // Ordina punti per longitudine, poi latitudine
    const sorted = [...points].sort((a, b) => a[1] === b[1] ? a[0] - b[0] : a[1] - b[1]);

    // Prodotto vettoriale per determinare la direzione della curva
    const cross = (o: [number, number], a: [number, number], b: [number, number]) => {
      return (a[1] - o[1]) * (b[0] - o[0]) - (a[0] - o[0]) * (b[1] - o[1]);
    };

    // Costruisci lower hull
    const lower: [number, number][] = [];
    for (const point of sorted) {
      while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], point) <= 0) {
        lower.pop();
      }
      lower.push(point);
    }

    // Costruisci upper hull
    const upper: [number, number][] = [];
    for (let i = sorted.length - 1; i >= 0; i--) {
      const point = sorted[i];
      while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], point) <= 0) {
        upper.pop();
      }
      upper.push(point);
    }

    // Rimuovi l'ultimo punto di ogni metà perché è ripetuto
    lower.pop();
    upper.pop();

    return lower.concat(upper);
  };

  // Calculate shadow projection as polygon
  const calculateShadowPolygon = (obstaclePoints: [number, number][], obstacleHeight: number, sun: { elevation: number, azimuth: number }): [number, number][] | null => {
    if (sun.elevation <= 0 || isNaN(sun.elevation) || isNaN(sun.azimuth)) return null;

    const shadowLength = obstacleHeight / Math.tan(sun.elevation * Math.PI / 180);
    const shadowLengthDegrees = shadowLength / 111320;

    // Direzione opposta al sole
    const shadowAzimuth = (sun.azimuth + 180) % 360;

    // Converti da azimuth geografico (0°=N, orario) a radianti matematici
    // Azimuth geografico: 0°=N, 90°=E, 180°=S, 270°=W (senso orario)
    // Per coordinate geografiche: Nord=+lat, Est=+lng
    // Formula: lat += cos(azimuth_geo), lng += sin(azimuth_geo)
    // Ma dobbiamo considerare che 0° è Nord (non Est), quindi:
    const shadowAzimuthRad = shadowAzimuth * Math.PI / 180;

    // Proietta ogni punto dell'ostacolo
    const shadowPoints = obstaclePoints.map(point => {
      // Coordinate geografiche: Nord=lat+, Sud=lat-, Est=lng+, Ovest=lng-
      // Azimuth geografico: 0°=Nord, 90°=Est, 180°=Sud, 270°=Ovest (senso orario)
      // Ma l'azimuth geografico va in senso ORARIO da Nord, mentre sin/cos vanno ANTIORARIO da Est!
      // Conversione: matematico = 90° - geografico
      // Quindi: lng = sin(90° - az_geo) = cos(az_geo), lat = cos(90° - az_geo) = sin(az_geo)
      // OPPURE: inverti il segno di sin per passare da antiorario a orario
      const deltaLat = shadowLengthDegrees * Math.cos(shadowAzimuthRad);
      const deltaLng = -shadowLengthDegrees * Math.sin(shadowAzimuthRad) / Math.cos(point[0] * Math.PI / 180);

      return [point[0] + deltaLat, point[1] + deltaLng] as [number, number];
    });

    // Combina tutti i punti (ostacolo + proiezione)
    const allPoints = [...obstaclePoints, ...shadowPoints];

    // Calcola il Convex Hull per ottenere il perimetro esterno senza auto-intersezioni
    const hull = convexHull(allPoints);

    return hull;
  };

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [satelliteImage, setSatelliteImage] = useState<HTMLImageElement | null>(null);
  const [canvasSize, setCanvasSize] = useState({ width: 1400, height: 800 });

  // Canvas dimensions - will be set dynamically
  const CANVAS_WIDTH = canvasSize.width;
  const CANVAS_HEIGHT = canvasSize.height;

  // Update canvas size when container resizes
  useEffect(() => {
    const updateSize = () => {
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        const width = Math.floor(rect.width) - 8; // Account for border and padding
        // Use much more vertical space since we're now fullscreen
        const height = Math.floor(Math.max(700, window.innerHeight * 0.70));
        if (width > 100 && height > 100) {
          setCanvasSize({ width, height });
        }
      }
    };

    // Wait for modal to be fully rendered
    const timer = setTimeout(updateSize, 100);

    window.addEventListener('resize', updateSize);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', updateSize);
    };
  }, []);

  // Meters per pixel at zoom 19 at equator
  const getMetersPerPixel = (latitude: number, zoom: number) => {
    const metersPerPixelAtEquator = 156543.03392 * Math.cos(latitude * Math.PI / 180) / Math.pow(2, zoom);
    return metersPerPixelAtEquator;
  };

  const ZOOM_LEVEL = zoom;
  const metersPerPixel = getMetersPerPixel(validLat, ZOOM_LEVEL);
  const SCALE = 1 / metersPerPixel; // pixels per meter
  const CENTER_X = CANVAS_WIDTH / 2;
  const CENTER_Y = CANVAS_HEIGHT / 2;

  // Tile calculation helpers
  const getTileCoords = (lat: number, lng: number, zoom: number) => {
    const lat_rad = lat * Math.PI / 180;
    const n = Math.pow(2, zoom);
    const xtile = (lng + 180) / 360 * n;
    const ytile = (1 - Math.log(Math.tan(lat_rad) + 1 / Math.cos(lat_rad)) / Math.PI) / 2 * n;
    return { xtile, ytile };
  };

  const tileToLatLng = (x: number, y: number, zoom: number) => {
    const n = Math.pow(2, zoom);
    const lng = x / n * 360 - 180;
    const lat_rad = Math.atan(Math.sinh(Math.PI * (1 - 2 * y / n)));
    const lat = lat_rad * 180 / Math.PI;
    return { lat, lng };
  };

  // Convert lat/lng to canvas coordinates
  const latLngToCanvas = (lat: number, lng: number): [number, number] => {
    const centerTile = getTileCoords(validLat, validLng, ZOOM_LEVEL);
    const pointTile = getTileCoords(lat, lng, ZOOM_LEVEL);

    // Calculate pixel offset from center tile
    const dx = (pointTile.xtile - centerTile.xtile) * 256;
    const dy = (pointTile.ytile - centerTile.ytile) * 256;

    // Tile is 256x256, canvas is larger, so we need to center it
    const x = CENTER_X + dx;
    const y = CENTER_Y + dy;

    return [x, y];
  };

  // Convert canvas coordinates to lat/lng
  const canvasToLatLng = (x: number, y: number): [number, number] => {
    const centerTile = getTileCoords(validLat, validLng, ZOOM_LEVEL);

    // Calculate tile coordinates from canvas position
    const dx = (x - CENTER_X) / 256;
    const dy = (y - CENTER_Y) / 256;

    const pointTile = {
      xtile: centerTile.xtile + dx,
      ytile: centerTile.ytile + dy
    };

    const { lat, lng } = tileToLatLng(pointTile.xtile, pointTile.ytile, ZOOM_LEVEL);
    return [lat, lng];
  };

  // Load and compose multiple satellite tiles
  useEffect(() => {
    setImageLoaded(false);
    setSatelliteImage(null);
    setLoadError(false);

    const zoom = ZOOM_LEVEL;
    const tileSize = 256;

    // Calculate center tile
    const centerTile = getTileCoords(validLat, validLng, zoom);
    const centerX = Math.floor(centerTile.xtile);
    const centerY = Math.floor(centerTile.ytile);

    // Calculate fractional offset within center tile
    const fracX = centerTile.xtile - centerX;
    const fracY = centerTile.ytile - centerY;

    // Calculate how many tiles we need - add 6 extra tiles per side for pan buffer
    const extraTiles = 6;
    const tilesX = Math.ceil(CANVAS_WIDTH / tileSize) + 2 + (extraTiles * 2);
    const tilesY = Math.ceil(CANVAS_HEIGHT / tileSize) + 2 + (extraTiles * 2);
    const startX = centerX - Math.floor(tilesX / 2);
    const startY = centerY - Math.floor(tilesY / 2);

    // Create composite canvas - much larger than viewport to handle pan
    const compositeWidth = tilesX * tileSize;
    const compositeHeight = tilesY * tileSize;
    const compositeCanvas = document.createElement('canvas');
    compositeCanvas.width = compositeWidth;
    compositeCanvas.height = compositeHeight;
    const ctx = compositeCanvas.getContext('2d');

    if (!ctx) {
      console.error('Could not get canvas context');
      return;
    }

    // Fill with gray background
    ctx.fillStyle = '#e5e7eb';
    ctx.fillRect(0, 0, compositeWidth, compositeHeight);

    let loadedTiles = 0;
    let failedTiles = 0;
    const totalTiles = tilesX * tilesY;

    // Calculate center position in the larger composite
    const compositeCenterX = compositeWidth / 2;
    const compositeCenterY = compositeHeight / 2;

    // Load all tiles
    for (let x = 0; x < tilesX; x++) {
      for (let y = 0; y < tilesY; y++) {
        const tileX = startX + x;
        const tileY = startY + y;

        const img = new Image();
        img.crossOrigin = 'anonymous';

        img.onload = () => {
          // Calculate position on composite canvas - center the tiles in the larger composite
          const offsetX = (x - Math.floor(tilesX / 2)) * tileSize + compositeCenterX - (fracX * tileSize);
          const offsetY = (y - Math.floor(tilesY / 2)) * tileSize + compositeCenterY - (fracY * tileSize);

          ctx.drawImage(img, offsetX, offsetY, tileSize, tileSize);

          loadedTiles++;
          if (loadedTiles === totalTiles) {
            // All tiles loaded, convert to image
            const finalImage = new Image();
            finalImage.src = compositeCanvas.toDataURL();
            finalImage.onload = () => {
              setSatelliteImage(finalImage);
              setImageLoaded(true);
              console.log(`Loaded ${totalTiles} satellite tiles successfully`);
            };
          }
        };

        img.onerror = () => {
          console.warn(`Failed to load tile ${tileX},${tileY}`);
          failedTiles++;
          loadedTiles++;
          if (loadedTiles === totalTiles) {
            // Check if too many tiles failed
            if (failedTiles > totalTiles * 0.5) {
              console.error(`Too many tiles failed to load: ${failedTiles}/${totalTiles}`);
              setLoadError(true);
              setImageLoaded(false);
              return;
            }
            // Some tiles failed but continue anyway
            const finalImage = new Image();
            finalImage.src = compositeCanvas.toDataURL();
            finalImage.onload = () => {
              setSatelliteImage(finalImage);
              setImageLoaded(true);
              console.log(`Loaded ${totalTiles - failedTiles}/${totalTiles} tiles`);
            };
          }
        };

        // Use Google Satellite tiles which support higher zoom levels (up to 22)
        img.src = `https://mt1.google.com/vt/lyrs=s&x=${tileX}&y=${tileY}&z=${zoom}`;
      }
    }
  }, [validLat, validLng, zoom, CANVAS_WIDTH, CANVAS_HEIGHT]);

  // Draw canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !satelliteImage) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear canvas
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Save context state
    ctx.save();

    // Calculate which portion of the larger composite image to display
    // The composite is larger than the canvas, centered
    const sourceX = (satelliteImage.width - CANVAS_WIDTH) / 2 - panOffset.x;
    const sourceY = (satelliteImage.height - CANVAS_HEIGHT) / 2 - panOffset.y;

    // Draw the visible portion of the satellite image (crop from larger composite)
    ctx.drawImage(
      satelliteImage,
      sourceX, sourceY, CANVAS_WIDTH, CANVAS_HEIGHT,  // source rectangle (crop)
      0, 0, CANVAS_WIDTH, CANVAS_HEIGHT                // destination rectangle (canvas)
    );

    // Now apply pan offset only for vector elements (PV systems, obstacles, etc)
    ctx.translate(panOffset.x, panOffset.y);

    // Draw shadows first
    if (sunVisible) {
      drawnObstacles.forEach(obs => {
        const shadowPolygon = calculateShadowPolygon(obs.latlngs, obs.obstacleHeight, sunPosition);
        if (shadowPolygon && shadowPolygon.length > 0) {
          ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
          ctx.beginPath();
          shadowPolygon.forEach((coord, i) => {
            const [x, y] = latLngToCanvas(coord[0], coord[1]);
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          });
          ctx.closePath();
          ctx.fill();
        }
      });
    }

    // Draw PV systems
    pvSystems.forEach(system => {
      ctx.fillStyle = selectedPvSystemId === system.id ? 'rgba(33, 150, 243, 0.6)' : 'rgba(33, 150, 243, 0.5)';
      ctx.strokeStyle = selectedPvSystemId === system.id ? '#ff9800' : '#2196f3';
      ctx.lineWidth = selectedPvSystemId === system.id ? 4 : 3;
      ctx.beginPath();
      system.latlngs.forEach((coord, i) => {
        const [x, y] = latLngToCanvas(coord[0], coord[1]);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Draw measurements on edges
      if (measurementsVisible && system.latlngs.length > 2) {
        for (let i = 0; i < system.latlngs.length; i++) {
          const [lat1, lng1] = system.latlngs[i];
          const [lat2, lng2] = system.latlngs[(i + 1) % system.latlngs.length];
          const [x1, y1] = latLngToCanvas(lat1, lng1);
          const [x2, y2] = latLngToCanvas(lat2, lng2);

          const distance = calculateDistance(lat1, lng1, lat2, lng2);
          const midX = (x1 + x2) / 2;
          const midY = (y1 + y2) / 2;

          const text = formatDistance(distance);
          ctx.font = '10px Arial';
          const textWidth = ctx.measureText(text).width;

          const padding = 4;
          const pillWidth = textWidth + padding * 2;
          const pillHeight = 16;

          ctx.fillStyle = '#ffffff';
          ctx.strokeStyle = '#2196f3';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.roundRect(midX - pillWidth / 2, midY - pillHeight / 2, pillWidth, pillHeight, 8);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#1565c0';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.font = 'bold 10px Arial';
          ctx.fillText(text, midX, midY);
        }
      }

      // Draw label
      const [centerX, centerY] = latLngToCanvas(system.center[0], system.center[1]);
      ctx.fillStyle = '#fff';
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 3;
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeText(system.name, centerX, centerY);
      ctx.fillText(system.name, centerX, centerY);
    });

    // Draw obstacles
    drawnObstacles.forEach(obs => {
      ctx.fillStyle = selectedObstacle === obs.id ? 'rgba(239, 68, 68, 0.7)' : 'rgba(239, 68, 68, 0.5)';
      ctx.strokeStyle = selectedObstacle === obs.id ? '#ff9800' : '#ef4444';
      ctx.lineWidth = selectedObstacle === obs.id ? 4 : 2;
      ctx.beginPath();
      obs.latlngs.forEach((coord, i) => {
        const [x, y] = latLngToCanvas(coord[0], coord[1]);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Draw measurements on edges
      if (measurementsVisible && obs.latlngs.length > 2) {
        for (let i = 0; i < obs.latlngs.length; i++) {
          const [lat1, lng1] = obs.latlngs[i];
          const [lat2, lng2] = obs.latlngs[(i + 1) % obs.latlngs.length];
          const [x1, y1] = latLngToCanvas(lat1, lng1);
          const [x2, y2] = latLngToCanvas(lat2, lng2);

          const distance = calculateDistance(lat1, lng1, lat2, lng2);
          const midX = (x1 + x2) / 2;
          const midY = (y1 + y2) / 2;

          const text = formatDistance(distance);
          ctx.font = '10px Arial';
          const textWidth = ctx.measureText(text).width;

          const padding = 4;
          const pillWidth = textWidth + padding * 2;
          const pillHeight = 16;

          ctx.fillStyle = '#ffffff';
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.roundRect(midX - pillWidth / 2, midY - pillHeight / 2, pillWidth, pillHeight, 8);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#c62828';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.font = 'bold 10px Arial';
          ctx.fillText(text, midX, midY);
        }
      }

      // Draw height label
      const centerLat = obs.latlngs.reduce((sum, p) => sum + p[0], 0) / obs.latlngs.length;
      const centerLng = obs.latlngs.reduce((sum, p) => sum + p[1], 0) / obs.latlngs.length;
      const [centerX, centerY] = latLngToCanvas(centerLat, centerLng);
      ctx.fillStyle = '#fff';
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 3;
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeText(`${obs.obstacleHeight}m`, centerX, centerY);
      ctx.fillText(`${obs.obstacleHeight}m`, centerX, centerY);

      // Draw name
      ctx.font = 'bold 11px sans-serif';
      const minLat = Math.max(...obs.latlngs.map(p => p[0]));
      const [nameX, nameY] = latLngToCanvas(minLat, centerLng);
      ctx.strokeText(obs.name, centerX, nameY - 8);
      ctx.fillText(obs.name, centerX, nameY - 8);
    });

    // Draw current drawing
    if (drawingPoints.length > 0) {
      const color = mode === 'draw-pv' ? '#2196f3' : '#ef4444';
      ctx.strokeStyle = color;
      ctx.fillStyle = color + '4D';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      drawingPoints.forEach((coord, i) => {
        const [x, y] = latLngToCanvas(coord[0], coord[1]);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
      ctx.setLineDash([]);

      // Draw points
      drawingPoints.forEach(coord => {
        const [x, y] = latLngToCanvas(coord[0], coord[1]);
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(x, y, 5, 0, Math.PI * 2);
        ctx.fill();
      });

      // Draw measurements between points while drawing
      if (measurementsVisible && drawingPoints.length > 1) {
        for (let i = 0; i < drawingPoints.length - 1; i++) {
          const [lat1, lng1] = drawingPoints[i];
          const [lat2, lng2] = drawingPoints[i + 1];
          const [x1, y1] = latLngToCanvas(lat1, lng1);
          const [x2, y2] = latLngToCanvas(lat2, lng2);

          const distance = calculateDistance(lat1, lng1, lat2, lng2);
          const midX = (x1 + x2) / 2;
          const midY = (y1 + y2) / 2;

          const text = formatDistance(distance);
          ctx.font = '11px Arial';
          const textWidth = ctx.measureText(text).width;

          // Background pill
          const padding = 5;
          const pillWidth = textWidth + padding * 2;
          const pillHeight = 18;

          ctx.fillStyle = '#ffffff';
          ctx.strokeStyle = color;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.roundRect(midX - pillWidth / 2, midY - pillHeight / 2, pillWidth, pillHeight, 9);
          ctx.fill();
          ctx.stroke();

          // Text
          ctx.fillStyle = color === '#2196f3' ? '#1565c0' : '#c62828';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(text, midX, midY);
        }
      }

      // Draw live segment from last point to current mouse position
      if (measurementsVisible && currentMousePos && drawingPoints.length > 0) {
        const lastPoint = drawingPoints[drawingPoints.length - 1];
        const [lat1, lng1] = lastPoint;
        const [lat2, lng2] = [currentMousePos.lat, currentMousePos.lng];
        const [x1, y1] = latLngToCanvas(lat1, lng1);
        const [x2, y2] = latLngToCanvas(lat2, lng2);

        // Draw dashed line to cursor
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Calculate and show live distance
        const distance = calculateDistance(lat1, lng1, lat2, lng2);
        const midX = (x1 + x2) / 2;
        const midY = (y1 + y2) / 2;

        const text = formatDistance(distance);
        ctx.font = 'bold 12px Arial';
        const textWidth = ctx.measureText(text).width;

        // Background pill with shadow for live measurement
        const padding = 6;
        const pillWidth = textWidth + padding * 2;
        const pillHeight = 20;

        ctx.shadowColor = 'rgba(0, 0, 0, 0.3)';
        ctx.shadowBlur = 4;
        ctx.shadowOffsetX = 2;
        ctx.shadowOffsetY = 2;

        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(midX - pillWidth / 2, midY - pillHeight / 2, pillWidth, pillHeight, 10);
        ctx.fill();
        ctx.stroke();

        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 0;

        // Text
        ctx.fillStyle = color === '#2196f3' ? '#1565c0' : '#c62828';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, midX, midY);
      }
    }

    // Draw center marker
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(CENTER_X, CENTER_Y, 4, 0, Math.PI * 2);
    ctx.fill();

    // Restore context state
    ctx.restore();

  }, [satelliteImage, pvSystems, drawnObstacles, selectedObstacle, selectedPvSystemId, drawingPoints, mode, sunPosition, sunVisible, panOffset, measurementsVisible, currentMousePos]);

  // Handle canvas clicks
  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = canvasRef.current!.getBoundingClientRect();
    const x = e.clientX - rect.left - panOffset.x;
    const y = e.clientY - rect.top - panOffset.y;
    const [lat, lng] = canvasToLatLng(x, y);

    if (mode === 'draw-pv' || mode === 'draw-obstacle') {
      setDrawingPoints([...drawingPoints, [lat, lng]]);
    } else if (mode === 'select') {
      // Check if clicked on PV system first
      let clickedPv: string | null = null;
      for (const system of pvSystems) {
        const [sysX, sysY] = latLngToCanvas(
          system.latlngs.reduce((sum, p) => sum + p[0], 0) / system.latlngs.length,
          system.latlngs.reduce((sum, p) => sum + p[1], 0) / system.latlngs.length
        );
        if (Math.abs(x - sysX) < 20 && Math.abs(y - sysY) < 20) {
          clickedPv = system.id;
          break;
        }
      }

      // If clicked on PV system, select it
      if (clickedPv) {
        setSelectedPvSystemId(clickedPv);
        setSelectedObstacle(null);
      } else {
        // Otherwise check if clicked on obstacle
        let clickedObs: string | null = null;
        for (const obs of drawnObstacles) {
          const [obsX, obsY] = latLngToCanvas(
            obs.latlngs.reduce((sum, p) => sum + p[0], 0) / obs.latlngs.length,
            obs.latlngs.reduce((sum, p) => sum + p[1], 0) / obs.latlngs.length
          );
          if (Math.abs(x - obsX) < 20 && Math.abs(y - obsY) < 20) {
            clickedObs = obs.id;
            break;
          }
        }
        setSelectedObstacle(clickedObs);
        setSelectedPvSystemId(null);
      }
    }
  };

  const handleCanvasMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if ((mode === 'draw-pv' || mode === 'draw-obstacle') && drawingPoints.length > 0) {
      const rect = canvasRef.current!.getBoundingClientRect();
      const x = e.clientX - rect.left - panOffset.x;
      const y = e.clientY - rect.top - panOffset.y;
      const [lat, lng] = canvasToLatLng(x, y);
      setCurrentMousePos({ lat, lng });
    } else {
      setCurrentMousePos(null);
    }
  };

  const completePV = () => {
    if (drawingPoints.length >= 3) {
      const centerLat = drawingPoints.reduce((sum, p) => sum + p[0], 0) / drawingPoints.length;
      const centerLng = drawingPoints.reduce((sum, p) => sum + p[1], 0) / drawingPoints.length;

      // Se non ci sono array multipli, usa un ID di default
      const arrayId = selectedArrayId || 'default-pv-system';
      const arrayInfo = pvArrays?.find(arr => arr.id === arrayId);

      const newSystem: PVSystem = {
        id: arrayId,
        name: arrayInfo?.name || 'Impianto FV',
        latlngs: [...drawingPoints],
        center: [centerLat, centerLng]
      };

      // Rimuovi sistema esistente per questa falda se presente, poi aggiungi il nuovo
      setPvSystems(prev => [...prev.filter(sys => sys.id !== arrayId), newSystem]);

      // Svuota i punti di disegno e torna in modalità select
      setDrawingPoints([]);
      setMode('select');
    }
  };

  const completeObstacle = () => {
    if (drawingPoints.length >= 3) {
      const newObs: DrawnObstacle = {
        id: `obs-${Date.now()}`,
        latlngs: drawingPoints,
        obstacleHeight: 5,
        name: `Ostacolo ${drawnObstacles.length + 1}`,
        arrayId: selectedArrayId || undefined
      };
      setDrawnObstacles([...drawnObstacles, newObs]);
      setSelectedObstacle(newObs.id);
    }
    setDrawingPoints([]);
    setMode('select');
  };

  const cancelDrawing = () => {
    setDrawingPoints([]);
    setMode('select');
  };

  const deleteSelectedObstacle = () => {
    if (!selectedObstacle) return;
    setDrawnObstacles(drawnObstacles.filter(obs => obs.id !== selectedObstacle));
    setSelectedObstacle(null);
  };

  const deleteSelectedPvSystem = () => {
    if (!selectedPvSystemId) return;
    setPvSystems(pvSystems.filter(sys => sys.id !== selectedPvSystemId));
    setSelectedPvSystemId(null);
  };

  const updateSelectedObstacle = (updates: Partial<DrawnObstacle>) => {
    if (!selectedObstacle) return;
    setDrawnObstacles(drawnObstacles.map(obs =>
      obs.id === selectedObstacle ? { ...obs, ...updates } : obs
    ));
  };

  // Save map data when it changes
  useEffect(() => {
    if (onMapDataChange) {
      onMapDataChange({ drawnObstacles, pvSystems });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drawnObstacles, pvSystems]);

  // Convert drawn obstacles to shading obstacles
  useEffect(() => {
    if (pvSystems.length === 0 || drawnObstacles.length === 0) {
      onChange([]);
      return;
    }

    const shadingObs: ShadingObstacle[] = drawnObstacles.map(obs => {
      // Trova il sistema PV associato alla falda di questo ostacolo
      const pvSystem = obs.arrayId
        ? pvSystems.find(sys => sys.id === obs.arrayId)
        : pvSystems[0]; // Usa il primo sistema se non specificato

      if (!pvSystem) return null;

      const centerLat = obs.latlngs.reduce((sum, p) => sum + p[0], 0) / obs.latlngs.length;
      const centerLng = obs.latlngs.reduce((sum, p) => sum + p[1], 0) / obs.latlngs.length;

      const distance = calculateDistance(
        pvSystem.center[0],
        pvSystem.center[1],
        centerLat,
        centerLng
      );

      const bearing = calculateBearing(
        pvSystem.center[0],
        pvSystem.center[1],
        centerLat,
        centerLng
      );

      let direction: any = 'S';
      if (bearing >= 337.5 || bearing < 22.5) direction = 'N';
      else if (bearing >= 22.5 && bearing < 67.5) direction = 'NE';
      else if (bearing >= 67.5 && bearing < 112.5) direction = 'E';
      else if (bearing >= 112.5 && bearing < 157.5) direction = 'SE';
      else if (bearing >= 157.5 && bearing < 202.5) direction = 'S';
      else if (bearing >= 202.5 && bearing < 247.5) direction = 'SW';
      else if (bearing >= 247.5 && bearing < 292.5) direction = 'W';
      else direction = 'NW';

      const maxDist = Math.max(...obs.latlngs.map(p =>
        calculateDistance(centerLat, centerLng, p[0], p[1])
      ));
      const width = (maxDist / distance) * 180 / Math.PI * 2;

      const obstacle = createObstacle(
        'building',
        direction,
        distance,
        obs.obstacleHeight,
        Math.min(width, 90),
        50
      );

      // Aggiungi l'arrayId se presente
      if (obs.arrayId) {
        obstacle.arrayId = obs.arrayId;
      }

      return obstacle;
    }).filter((obs): obs is ShadingObstacle => obs !== null);

    onChange(shadingObs);
  }, [drawnObstacles, pvSystems]);

  const selectedObs = drawnObstacles.find(obs => obs.id === selectedObstacle);

  // Calculate losses - nell'editor mostriamo sempre entrambi i valori (con e senza ottimizzatori)
  const analysis = pvSystems.length > 0 && drawnObstacles.length > 0
    ? (() => {
        // Prepara gli azimuth e le potenze delle falde se disponibili
        const arrayAzimuths = pvArrays && pvArrays.length > 0
          ? new Map(pvArrays.map(arr => [arr.id, arr.azimuth]))
          : undefined;

        const arrayPowers = pvArrays && pvArrays.length > 0
          ? new Map(pvArrays.map(arr => [arr.id, arr.power]))
          : undefined;

        // Prepara le posizioni delle falde se disponibili
        const arrayPositions = pvArrays && pvArrays.length > 0 && pvSystems.length > 0
          ? new Map(pvArrays.map((arr, idx) => {
              const system = pvSystems[idx];
              return system ? [arr.id, { lat: system.center[0], lng: system.center[1] }] : null;
            }).filter((item): item is [string, { lat: number; lng: number }] => item !== null))
          : undefined;

        // Prepara i dati raw degli ostacoli
        const obstacleRawData = drawnObstacles.map(obs => ({
          latlngs: obs.latlngs,
          height: obs.obstacleHeight,
          type: 'building'
        }));

        // Per la preview, non usiamo tempObstacles perché calculateDetailedShading
        // ricalcolerà tutto correttamente usando obstacleRawData e arrayPositions
        const tempObstacles: ShadingObstacle[] = [];

        return calculateDetailedShading(
          tempObstacles,
          validLat,
          panelAzimuth,
          true,  // Passa sempre true per calcolare il valore con ottimizzatori
          arrayAzimuths,
          arrayPowers,
          arrayPositions,
          obstacleRawData
        );
      })()
    : null;

  // Mouse handlers for pan
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (mode === 'select') {
      setIsDragging(true);
      setDragStart({ x: e.clientX - panOffset.x, y: e.clientY - panOffset.y });
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (isDragging && mode === 'select') {
      setPanOffset({
        x: e.clientX - dragStart.x,
        y: e.clientY - dragStart.y
      });
    }
    handleCanvasMouseMove(e);
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? -1 : 1;
    const newZoom = Math.max(15, Math.min(22, zoom + delta));
    if (newZoom !== zoom) {
      setZoom(newZoom);
    }
  };

  return (
    <div className="space-y-4">
      <div className="mb-4 bg-orange-50 p-3 rounded-md border border-orange-200">
        <div className="flex items-start space-x-2">
          <span className="text-orange-600 text-sm font-semibold">⚠️</span>
          <div className="text-sm text-orange-800">
            <span className="font-semibold">IMPORTANTE:</span> Le altezze degli ostacoli devono essere inserite <span className="font-bold underline">rispetto alle falde fotovoltaiche</span>, non rispetto al suolo. Un camino alto 2m sul tetto avrà altezza positiva (+2m) se supera i pannelli, o negativa se è sotto il livello dei pannelli.
          </div>
        </div>
      </div>

      <div className="flex justify-between items-start gap-4">
        <div className="flex-1">
          <h3 className="text-lg font-semibold text-gray-800 mb-2">Editor Ombreggiamento su Mappa</h3>
          <p className="text-sm text-gray-600">
            {mode === 'select' && 'Clicca sugli ostacoli per modificarli. Trascina per pan, usa rotella mouse per zoom'}
            {mode === 'draw-pv' && 'Clicca per aggiungere punti del perimetro impianto FV (minimo 3 punti)'}
            {mode === 'draw-obstacle' && 'Clicca per aggiungere punti dell\'ostacolo (minimo 3 punti)'}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setZoom(prev => Math.min(22, prev + 1))}
            disabled={zoom >= 22}
            className="px-3 py-1.5 rounded-md text-sm font-medium bg-gray-200 text-gray-700 hover:bg-gray-300 disabled:opacity-50 disabled:cursor-not-allowed"
            title="Zoom In"
          >
            +
          </button>
          <button
            onClick={() => setZoom(prev => Math.max(15, prev - 1))}
            disabled={zoom <= 15}
            className="px-3 py-1.5 rounded-md text-sm font-medium bg-gray-200 text-gray-700 hover:bg-gray-300 disabled:opacity-50 disabled:cursor-not-allowed"
            title="Zoom Out"
          >
            −
          </button>
          <span className="px-3 py-1.5 text-sm text-gray-600">Zoom: {zoom}</span>
          <button
            onClick={() => setPanOffset({ x: 0, y: 0 })}
            className="px-3 py-1.5 rounded-md text-sm font-medium bg-gray-200 text-gray-700 hover:bg-gray-300"
            title="Centra vista"
          >
            ⌖
          </button>
          <button
            onClick={() => setMode('select')}
            className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
              mode === 'select'
                ? 'bg-brand-blue text-white'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            Seleziona
          </button>
          {pvArrays && pvArrays.length > 0 ? (
            pvArrays.map(array => {
              const systemExists = pvSystems.some(sys => sys.id === array.id);
              const isDrawingThisArray = mode === 'draw-pv' && selectedArrayId === array.id;

              return (
                <button
                  key={array.id}
                  onClick={() => {
                    setSelectedArrayId(array.id);
                    setMode('draw-pv');
                    setDrawingPoints([]);
                  }}
                  className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                    isDrawingThisArray
                      ? 'bg-blue-600 text-white'
                      : systemExists
                        ? 'bg-green-100 text-green-800 hover:bg-green-200'
                        : 'bg-blue-100 text-blue-800 hover:bg-blue-200'
                  }`}
                >
                  {systemExists ? `✓ ${array.name}` : `Disegna ${array.name}`}
                </button>
              );
            })
          ) : (
            <button
              onClick={() => { setMode('draw-pv'); setDrawingPoints([]); }}
              className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                mode === 'draw-pv'
                  ? 'bg-blue-600 text-white'
                  : 'bg-blue-100 text-blue-800 hover:bg-blue-200'
              }`}
            >
              Disegna Impianto FV
            </button>
          )}
          <button
            onClick={() => { setMode('draw-obstacle'); setDrawingPoints([]); }}
            className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
              mode === 'draw-obstacle'
                ? 'bg-orange-600 text-white'
                : 'bg-orange-100 text-orange-800 hover:bg-orange-200'
            }`}
            disabled={pvSystems.length === 0}
          >
            Disegna Ostacolo
          </button>
          <div className="border-l border-gray-300 h-8"></div>
          <button
            onClick={() => setMeasurementsVisible(!measurementsVisible)}
            className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
              measurementsVisible
                ? 'bg-green-600 text-white'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
            title="Mostra/Nascondi misure sui lati"
          >
            {measurementsVisible ? '👁️ Nascondi' : '👁️ Mostra'} Misure
          </button>
        </div>
      </div>

      {mode === 'draw-pv' && drawingPoints.length > 0 && (
        <div className="bg-blue-50 border border-blue-200 rounded-md p-3 flex justify-between items-center">
          <p className="text-sm font-medium text-blue-900">
            {drawingPoints.length} punt{drawingPoints.length === 1 ? 'o' : 'i'} aggiunti (minimo 3)
          </p>
          <div className="flex gap-2">
            <button
              onClick={cancelDrawing}
              className="px-3 py-1 bg-gray-500 text-white rounded-md hover:bg-gray-600 text-sm"
            >
              Annulla
            </button>
            <button
              onClick={completePV}
              disabled={drawingPoints.length < 3}
              className="px-3 py-1 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:bg-gray-300 text-sm"
            >
              Completa Impianto FV
            </button>
          </div>
        </div>
      )}

      {mode === 'draw-obstacle' && drawingPoints.length > 0 && (
        <div className="bg-orange-50 border border-orange-200 rounded-md p-3 flex justify-between items-center">
          <p className="text-sm font-medium text-orange-900">
            {drawingPoints.length} punt{drawingPoints.length === 1 ? 'o' : 'i'} aggiunti (minimo 3)
          </p>
          <div className="flex gap-2">
            <button
              onClick={cancelDrawing}
              className="px-3 py-1 bg-gray-500 text-white rounded-md hover:bg-gray-600 text-sm"
            >
              Annulla
            </button>
            <button
              onClick={completeObstacle}
              disabled={drawingPoints.length < 3}
              className="px-3 py-1 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:bg-gray-300 text-sm"
            >
              Completa Ostacolo
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 mb-3">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Mese</label>
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
            className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
          >
            {['Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno',
              'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre'].map((m, i) => (
              <option key={i} value={i}>{m}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Ora</label>
          <input
            type="range"
            min="6"
            max="19"
            value={selectedHour}
            onChange={(e) => setSelectedHour(parseInt(e.target.value))}
            className="w-full"
          />
          <div className="text-center text-sm text-gray-600 mt-1">{selectedHour}:00</div>
        </div>
      </div>

      <div className="text-xs text-gray-500 mb-2">
        Sole: Elevazione {sunPosition.elevation.toFixed(1)}°, Azimuth {sunPosition.azimuth.toFixed(1)}°
        (0°=N, 90°=E, 180°=S, 270°=O)
      </div>

      <div ref={containerRef} className="border-2 border-gray-300 rounded-lg overflow-hidden bg-white shadow-lg" style={{ position: 'relative', width: '100%', height: 'auto' }}>
        {(mode === 'draw-pv' || mode === 'draw-obstacle') && (
          <div
            style={{
              position: 'absolute',
              top: '10px',
              left: '50%',
              transform: 'translateX(-50%)',
              zIndex: 1000,
              backgroundColor: 'rgba(0,0,0,0.8)',
              color: 'white',
              padding: '8px 16px',
              borderRadius: '4px',
              fontSize: '14px',
              fontWeight: 'bold',
              pointerEvents: 'none'
            }}
          >
            {mode === 'draw-pv' ? 'Modalità Disegno Impianto FV - Clicca per aggiungere punti' : 'Modalità Disegno Ostacolo - Clicca per aggiungere punti'}
          </div>
        )}
        {!imageLoaded && !loadError && (
          <div className="flex items-center justify-center" style={{ height: `${CANVAS_HEIGHT}px`, width: `${CANVAS_WIDTH}px` }}>
            <div className="text-gray-500">Caricamento immagine satellitare...</div>
          </div>
        )}
        {loadError && (
          <div className="flex items-center justify-center flex-col" style={{ height: `${CANVAS_HEIGHT}px`, width: `${CANVAS_WIDTH}px` }}>
            <div className="text-red-600 font-semibold mb-2">Errore caricamento mappa</div>
            <div className="text-gray-600 text-sm">Riduci lo zoom o riprova</div>
          </div>
        )}
        <canvas
          ref={canvasRef}
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          onClick={handleCanvasClick}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onWheel={handleWheel}
          className={mode === 'select' ? (isDragging ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-crosshair'}
          style={{ display: imageLoaded ? 'block' : 'none' }}
        />
      </div>

      {selectedObs && (
        <div className="bg-gray-50 border border-gray-300 rounded-lg p-4">
          <div className="flex justify-between items-center mb-3">
            <h4 className="text-md font-semibold text-gray-800">Modifica Ostacolo</h4>
            <button
              onClick={deleteSelectedObstacle}
              className="px-3 py-1 bg-red-500 text-white rounded-md hover:bg-red-600 text-sm"
            >
              Elimina
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Nome</label>
              <input
                type="text"
                value={selectedObs.name}
                onChange={(e) => updateSelectedObstacle({ name: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center">
                Altezza ostacolo (m)
                <span
                  className="ml-1 text-gray-400 cursor-help"
                  title="IMPORTANTE: Altezza dell'ostacolo RISPETTO alle falde FV, non rispetto al suolo. Se l'ostacolo è più alto dei pannelli, inserire un valore positivo; se è più basso o sotto i pannelli, un valore negativo."
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </span>
              </label>
              <input
                type="number"
                value={selectedObs.obstacleHeight}
                onChange={(e) => updateSelectedObstacle({ obstacleHeight: parseFloat(e.target.value) || 0 })}
                min="0.5"
                step="0.5"
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
              />
              <p className="text-xs text-orange-600 font-medium mt-1">
                ⚠️ Altezza rispetto alle falde FV, non rispetto al suolo
              </p>
            </div>
          </div>
        </div>
      )}

      {selectedPvSystemId && pvSystems.find(sys => sys.id === selectedPvSystemId) && (
        <div className="bg-gray-50 border border-gray-300 rounded-lg p-4">
          <div className="flex justify-between items-center mb-3">
            <h4 className="text-md font-semibold text-gray-800">
              Impianto FV: {pvSystems.find(sys => sys.id === selectedPvSystemId)?.name}
            </h4>
            <button
              onClick={deleteSelectedPvSystem}
              className="px-3 py-1 bg-red-500 text-white rounded-md hover:bg-red-600 text-sm"
            >
              Elimina Impianto
            </button>
          </div>
          <p className="text-sm text-gray-600">
            Clicca su "Elimina Impianto" per rimuovere questa falda e ridisegnarla.
          </p>
        </div>
      )}

      {analysis && analysis.totalShadingLoss !== undefined && (
        <div className="bg-white border-2 border-orange-300 rounded-lg p-4">
          <h4 className="text-md font-semibold text-gray-800 mb-3">Analisi Perdite Ombreggiamento</h4>

          <div className="grid grid-cols-2 gap-4 mb-4">
            <div className="bg-orange-50 p-3 rounded-md">
              <p className="text-sm text-gray-600">Perdita Totale Annua {pvArrays && pvArrays.length > 1 ? '(Media Pesata)' : ''}</p>
              <p className="text-2xl font-bold text-orange-600">{analysis.totalShadingLoss.toFixed(1)}%</p>
            </div>
            <div className="bg-blue-50 p-3 rounded-md">
              <p className="text-sm text-gray-600">Con Ottimizzatori {pvArrays && pvArrays.length > 1 ? '(Media Pesata)' : ''}</p>
              <p className="text-2xl font-bold text-blue-600">{analysis.effectiveWithOptimizers.toFixed(1)}%</p>
            </div>
          </div>

          {analysis.perArrayLosses && analysis.perArrayLosses.size > 0 && (
            <div className="mb-4 p-3 bg-gray-50 rounded-md">
              <p className="text-sm font-semibold text-gray-700 mb-2">Perdite per Falda:</p>
              <div className="space-y-2">
                {Array.from(analysis.perArrayLosses.entries()).map(([arrayId, losses]) => {
                  const arrayInfo = pvArrays?.find(arr => arr.id === arrayId);
                  return (
                    <div key={arrayId} className="bg-white p-2 rounded border border-gray-200">
                      <p className="text-xs font-semibold text-gray-800 mb-1">{arrayInfo?.name || arrayId}</p>
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div>
                          <span className="text-gray-600">Senza Ottimizzatori: </span>
                          <span className="text-orange-600 font-semibold">{losses.loss.toFixed(1)}%</span>
                        </div>
                        <div>
                          <span className="text-gray-600">Con Ottimizzatori: </span>
                          <span className="text-blue-600 font-semibold">{losses.lossWithOptimizers.toFixed(1)}%</span>
                        </div>
                      </div>
                      <details className="mt-2">
                        <summary className="text-xs font-medium text-gray-600 cursor-pointer">Perdite mensili</summary>
                        <div className="grid grid-cols-3 gap-1 mt-2 text-xs">
                          {['Gen', 'Feb', 'Mar', 'Apr', 'Mag', 'Giu', 'Lug', 'Ago', 'Set', 'Ott', 'Nov', 'Dic'].map((month, idx) => (
                            <div key={month} className="flex justify-between bg-gray-100 px-1 py-0.5 rounded">
                              <span className="font-medium">{month}:</span>
                              <span className="text-orange-600 font-semibold">{losses.monthlyLosses[idx].toFixed(1)}%</span>
                            </div>
                          ))}
                        </div>
                      </details>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="space-y-2">
            <p className="text-sm font-semibold text-gray-700">Perdite Mensili {pvArrays && pvArrays.length > 1 ? '(Media Pesata)' : ''}:</p>
            <div className="grid grid-cols-3 gap-2 text-xs">
              {['Gen', 'Feb', 'Mar', 'Apr', 'Mag', 'Giu', 'Lug', 'Ago', 'Set', 'Ott', 'Nov', 'Dic'].map((month, idx) => (
                <div key={month} className="flex justify-between bg-gray-100 px-2 py-1 rounded">
                  <span className="font-medium">{month}:</span>
                  <span className="text-orange-600 font-semibold">{analysis.monthlyLosses && analysis.monthlyLosses[idx] !== undefined ? analysis.monthlyLosses[idx].toFixed(1) : '0.0'}%</span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded-md">
            <p className="text-xs text-blue-700">
              <strong>Nota:</strong> Ogni ostacolo viene analizzato rispetto a tutte le falde considerando l'azimuth specifico di ciascuna.
              {analysis.perArrayLosses && analysis.perArrayLosses.size > 1 && ' Le perdite complessive sono calcolate come media pesata in base alla potenza di ogni falda.'}
              {' '}Il valore "Con Ottimizzatori\" mostra le perdite ridotte del 40-60% grazie agli ottimizzatori di potenza.
            </p>
          </div>
        </div>
      )}

      {pvSystems.length === 0 && (
        <div className="bg-blue-50 border border-blue-200 rounded-md p-4 text-center">
          <p className="text-blue-900 font-medium mb-2">Inizia disegnando gli impianti fotovoltaici</p>
          <p className="text-sm text-blue-700">
            {pvArrays && pvArrays.length > 1
              ? `Clicca sui pulsanti per disegnare ogni falda sulla mappa (${pvArrays.map(a => a.name).join(', ')})`
              : 'Clicca "Disegna Impianto FV" poi clicca sulla mappa per creare il perimetro (minimo 3 punti)'}
          </p>
        </div>
      )}
    </div>
  );
};

export default MapShadingEditor;
