import React, { useState } from 'react';
import type { ScenarioInput } from '../../types';
import ArrayConfigurationSection from '../ArrayConfigurationSection';
import SystemLossesSection from '../SystemLossesSection';
import LocationMapSelector from '../LocationMapSelector';
import { PROVINCES } from '../../services/pvProductionService';
import { geocodeAddress } from '../../services/geocodingService';

interface Page3ArraySystemProps {
  inputData: ScenarioInput;
  onChange: (updates: Partial<ScenarioInput>) => void;
}

const Page3ArraySystem: React.FC<Page3ArraySystemProps> = ({ inputData, onChange }) => {
  const [geocoding, setGeocoding] = useState(false);
  const [geocodeError, setGeocodeError] = useState<string | null>(null);

  const provinceOptions = PROVINCES.map(p => ({ value: p.code, label: `${p.code} - ${p.name}` }));

  const handleGeocodeAddress = async () => {
    if (!inputData.installationAddress.trim()) {
      setGeocodeError('Inserisci un indirizzo');
      return;
    }

    setGeocoding(true);
    setGeocodeError(null);

    try {
      const result = await geocodeAddress(inputData.installationAddress);
      if (result) {
        onChange({
          latitude: result.latitude,
          longitude: result.longitude,
        });
        setGeocodeError(null);
      } else {
        setGeocodeError('Indirizzo non trovato. Riprova con un indirizzo più specifico.');
      }
    } catch (error) {
      console.error('Geocoding error:', error);
      setGeocodeError('Errore nella ricerca. Riprova.');
    } finally {
      setGeocoding(false);
    }
  };

  return (
    <div className="p-4 md:p-6 space-y-4 md:space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-800 mb-2">Configurazione Impianto</h2>
        <p className="text-gray-600">Imposta le falde fotovoltaiche, sistema e perdite</p>
      </div>

      <div className="bg-white border border-gray-300 rounded-lg p-6 space-y-6">
        <h3 className="text-lg font-semibold text-gray-800">Località Installazione</h3>

        <div className="max-w-md">
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Provincia Installazione *
          </label>
          <select
            value={inputData.location}
            onChange={(e) => onChange({ location: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-brand-blue focus:border-transparent"
          >
            {provinceOptions.map(opt => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center">
            Indirizzo Installazione (opzionale)
            <span className="ml-2 text-gray-400 cursor-help" title="Inserisci l'indirizzo completo per calcoli più precisi. Se lasciato vuoto, verrà usato il capoluogo di provincia.">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </span>
          </label>
          <div className="flex gap-2 mb-4">
            <input
              type="text"
              value={inputData.installationAddress}
              onChange={(e) => onChange({ installationAddress: e.target.value })}
              placeholder="es. Via Roma 123, Milano"
              className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-brand-blue focus:border-transparent"
            />
            <button
              type="button"
              onClick={handleGeocodeAddress}
              disabled={geocoding || !inputData.installationAddress.trim()}
              className="px-4 py-2 bg-brand-blue text-white rounded-md hover:bg-opacity-90 disabled:bg-gray-300 disabled:cursor-not-allowed whitespace-nowrap"
            >
              {geocoding ? 'Cercando...' : 'Localizza'}
            </button>
          </div>
          {geocodeError && (
            <p className="mt-1 mb-2 text-sm text-red-600">{geocodeError}</p>
          )}

          <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-md">
            <p className="text-sm font-medium text-gray-700 mb-2">
              {inputData.latitude != null && inputData.longitude != null ? (
                <>
                  <span className="text-green-600 font-semibold">✓ Posizione selezionata:</span>
                  <br />
                  Coordinate: {inputData.latitude.toFixed(4)}°N, {inputData.longitude.toFixed(4)}°E
                </>
              ) : (
                <>
                  <span className="text-orange-600 font-semibold">⚠ Nessuna posizione selezionata</span>
                  <br />
                  Clicca sulla mappa qui sotto per selezionare la posizione esatta dell'installazione
                </>
              )}
            </p>
          </div>

          <div className="mt-4">
            <LocationMapSelector
              latitude={inputData.latitude}
              longitude={inputData.longitude}
              onLocationSelect={(lat, lon) => {
                onChange({
                  latitude: lat,
                  longitude: lon,
                });
              }}
            />
          </div>
        </div>
      </div>

      <ArrayConfigurationSection
        arrays={inputData.pvArrays.length > 0 ? inputData.pvArrays : [{
          id: 'array-default',
          name: 'Falda 1',
          pvSize: inputData.pvSize,
          tilt: inputData.tilt,
          azimuth: inputData.azimuth,
          installationType: inputData.installationType,
          pvProduction: 0,
        }]}
        onChange={(arrays) => {
          const totalPower = arrays.reduce((sum, arr) => sum + arr.pvSize, 0);
          const updates: Partial<ScenarioInput> = {
            pvArrays: arrays,
            pvSize: totalPower,
          };

          if (arrays.length === 1) {
            updates.tilt = arrays[0].tilt;
            updates.azimuth = arrays[0].azimuth;
            updates.installationType = arrays[0].installationType;
          }

          onChange(updates);
        }}
        location={inputData.location}
        latitude={inputData.latitude}
        longitude={inputData.longitude}
        installationAddress={inputData.installationAddress}
      />

      <div className="mt-6">
        <SystemLossesSection
          inputData={inputData}
          onChange={(updates) => onChange(updates)}
        />
      </div>
    </div>
  );
};

export default Page3ArraySystem;
