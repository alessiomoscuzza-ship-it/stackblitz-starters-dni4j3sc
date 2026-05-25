import React, { useEffect, useRef, useState } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

const customIcon = new L.Icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

interface LocationMapSelectorProps {
  latitude: number | null;
  longitude: number | null;
  onLocationSelect: (lat: number, lon: number) => void;
}

const MapClickHandler: React.FC<{ onLocationSelect: (lat: number, lon: number) => void }> = ({ onLocationSelect }) => {
  useMapEvents({
    click: (e) => {
      onLocationSelect(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
};

const MapUpdater: React.FC<{ center: [number, number] }> = ({ center }) => {
  const map = useMap();
  useEffect(() => {
    map.setView(center, map.getZoom());
  }, [center, map]);
  return null;
};

const MapResizeHandler: React.FC = () => {
  const map = useMap();
  useEffect(() => {
    const timer = setTimeout(() => {
      map.invalidateSize();
    }, 100);
    return () => clearTimeout(timer);
  }, [map]);
  return null;
};

const LocationMapSelector: React.FC<LocationMapSelectorProps> = ({
  latitude,
  longitude,
  onLocationSelect,
}) => {
  const [isLoading, setIsLoading] = useState(true);
  const defaultCenter: [number, number] = [41.9028, 12.4964];
  const center: [number, number] = latitude !== null && longitude !== null
    ? [latitude, longitude]
    : defaultCenter;

  return (
    <div className="w-full h-[400px] rounded-lg overflow-hidden border-2 border-gray-400 shadow-md">
      <div className="relative w-full h-full">
        {isLoading && (
          <div className="absolute inset-0 bg-gray-100 flex items-center justify-center z-[2000]">
            <div className="text-center">
              <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-brand-blue"></div>
              <p className="mt-2 text-sm text-gray-600">Caricamento mappa...</p>
            </div>
          </div>
        )}
        <div className="absolute top-2 left-2 bg-white px-3 py-1.5 rounded shadow-md z-[1000] text-sm font-medium text-gray-700">
          👆 Clicca sulla mappa per selezionare la posizione
        </div>
        <MapContainer
          center={center}
          zoom={latitude !== null && longitude !== null ? 13 : 6}
          style={{ height: '100%', width: '100%', cursor: 'crosshair', zIndex: 1 }}
          scrollWheelZoom={true}
          zoomControl={true}
          whenReady={(map) => {
            setTimeout(() => {
              map.target.invalidateSize();
              setIsLoading(false);
            }, 500);
          }}
        >
          <TileLayer
            url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
            attribution='&copy; Esri'
            maxZoom={22}
            maxNativeZoom={19}
            eventHandlers={{
              load: () => setIsLoading(false),
            }}
          />
          <MapClickHandler onLocationSelect={onLocationSelect} />
          <MapResizeHandler />
          {latitude !== null && longitude !== null && (
            <>
              <Marker position={[latitude, longitude]} icon={customIcon} />
              <MapUpdater center={[latitude, longitude]} />
            </>
          )}
        </MapContainer>
      </div>
    </div>
  );
};

export default LocationMapSelector;
