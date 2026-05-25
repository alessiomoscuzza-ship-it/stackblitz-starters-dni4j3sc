import React, { useEffect, useRef, useState } from 'react';

interface StaticMapImageProps {
  latitude: number;
  longitude: number;
  zoom?: number;
  width?: number;
  height?: number;
  markerColor?: string;
}

const StaticMapImage: React.FC<StaticMapImageProps> = ({
  latitude,
  longitude,
  zoom = 13,
  width = 600,
  height = 300,
  markerColor = 'red',
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    setIsLoading(true);
    setError(false);

    // Calcola il numero di tiles necessarie per coprire l'area
    const tileSize = 256;
    const tilesX = Math.ceil(width / tileSize) + 1;
    const tilesY = Math.ceil(height / tileSize) + 1;

    const lon2tile = (lon: number, zoom: number) => ((lon + 180) / 360) * Math.pow(2, zoom);
    const lat2tile = (lat: number, zoom: number) => {
      const latRad = (lat * Math.PI) / 180;
      return ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * Math.pow(2, zoom);
    };

    const centerTileX = lon2tile(longitude, zoom);
    const centerTileY = lat2tile(latitude, zoom);

    const startTileX = Math.floor(centerTileX - tilesX / 2);
    const startTileY = Math.floor(centerTileY - tilesY / 2);

    let tilesLoaded = 0;
    const totalTiles = tilesX * tilesY;
    let hasError = false;

    // Sfondo grigio iniziale
    ctx.fillStyle = '#e5e7eb';
    ctx.fillRect(0, 0, width, height);

    const offsetX = (width / 2) - (centerTileX - startTileX) * tileSize;
    const offsetY = (height / 2) - (centerTileY - startTileY) * tileSize;

    // Timeout di sicurezza aumentato per caricare tutte le tiles
    const loadTimeout = setTimeout(() => {
      if (tilesLoaded < totalTiles && !hasError) {
        hasError = true;
        setError(true);
        setIsLoading(false);
      }
    }, 20000); // 20 secondi

    for (let x = 0; x < tilesX; x++) {
      for (let y = 0; y < tilesY; y++) {
        const tileX = startTileX + x;
        const tileY = startTileY + y;

        const img = new Image();
        img.crossOrigin = 'anonymous';

        img.onload = () => {
          if (!hasError) {
            ctx.drawImage(img, offsetX + x * tileSize, offsetY + y * tileSize, tileSize, tileSize);
            tilesLoaded++;

            if (tilesLoaded === totalTiles) {
              clearTimeout(loadTimeout);

              // Disegna il marker
              const markerX = width / 2;
              const markerY = height / 2;

              ctx.fillStyle = '#ef4444';
              ctx.beginPath();
              ctx.arc(markerX, markerY, 8, 0, 2 * Math.PI);
              ctx.fill();
              ctx.strokeStyle = '#ffffff';
              ctx.lineWidth = 2;
              ctx.stroke();

              setIsLoading(false);
            }
          }
        };

        img.onerror = () => {
          if (!hasError) {
            hasError = true;
            clearTimeout(loadTimeout);
            setError(true);
            setIsLoading(false);
          }
        };

        // Usa Esri World Imagery per vista satellitare
        setTimeout(() => {
          // Esri World Imagery tiles (satellitare)
          img.src = `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${zoom}/${tileY}/${tileX}`;
        }, (x * tilesY + y) * 30); // 30ms di delay tra ogni tile
      }
    }

    return () => {
      clearTimeout(loadTimeout);
    };
  }, [latitude, longitude, zoom, width, height]);

  return (
    <div
      className="relative w-full bg-gray-100 rounded-lg overflow-hidden border border-gray-300"
      style={{ width: '100%', height: `${height}px` }}
    >
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-100 text-gray-500 text-sm">
          <div className="text-center">
            <div className="mb-2">Caricamento mappa...</div>
            <div className="text-xs">Lat: {latitude.toFixed(4)}, Lon: {longitude.toFixed(4)}</div>
          </div>
        </div>
      )}
      {error && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-100 text-gray-500 text-sm">
          <div className="text-center">
            <div className="mb-2">Errore caricamento mappa</div>
            <div className="text-xs">Lat: {latitude.toFixed(4)}, Lon: {longitude.toFixed(4)}</div>
          </div>
        </div>
      )}
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        className="w-full h-full"
        style={{ display: isLoading || error ? 'none' : 'block' }}
      />
      <div className="absolute bottom-2 right-2 bg-white bg-opacity-90 px-2 py-1 rounded text-xs text-gray-600">
        © Esri
      </div>
    </div>
  );
};

export default StaticMapImage;
