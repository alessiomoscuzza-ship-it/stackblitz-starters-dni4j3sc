import React from 'react';

interface StaticMapForPDFProps {
  latitude: number;
  longitude: number;
  zoom?: number;
  width?: number;
  height?: number;
}

/**
 * Componente per mostrare una mappa statica ottimizzata per PDF
 * Usa l'API di StaticMap che restituisce un'immagine invece di tiles interattivi
 */
const StaticMapForPDF: React.FC<StaticMapForPDFProps> = ({
  latitude,
  longitude,
  zoom = 13,
  width = 800,
  height = 400,
}) => {
  // Usa MapBox Static Images API (alternativa più veloce)
  // Per OpenStreetMap, usiamo il servizio embed che è più leggero

  // Calcola il bounding box per centrare la mappa
  const delta = 0.02;
  const bbox = `${longitude - delta},${latitude - delta},${longitude + delta},${latitude + delta}`;

  // URL per la mappa statica embedded di OpenStreetMap
  const mapEmbedUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${latitude},${longitude}`;

  return (
    <div
      style={{
        width: `${width}px`,
        height: `${height}px`,
        backgroundColor: '#f3f4f6',
        borderRadius: '8px',
        overflow: 'hidden',
        border: '1px solid #d1d5db',
        position: 'relative',
      }}
    >
      <iframe
        width={width}
        height={height}
        frameBorder="0"
        scrolling="no"
        marginHeight={0}
        marginWidth={0}
        src={mapEmbedUrl}
        style={{
          border: 0,
          display: 'block',
        }}
        title="Mappa Localizzazione"
        loading="eager"
      />
      <div
        style={{
          position: 'absolute',
          bottom: '8px',
          right: '8px',
          backgroundColor: 'rgba(255, 255, 255, 0.9)',
          padding: '4px 8px',
          borderRadius: '4px',
          fontSize: '10px',
          color: '#6b7280',
        }}
      >
        © OpenStreetMap contributors
      </div>
    </div>
  );
};

export default StaticMapForPDF;
