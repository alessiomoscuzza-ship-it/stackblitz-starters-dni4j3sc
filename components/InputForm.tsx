import React, { useMemo, useState } from 'react';
import type { ScenarioInput, ConsumptionProfileDetails, CustomerData, DetailedSystemLosses, PVArray } from '../types';
import { PROVINCES } from '../services/pvProductionService';
import AdvancedShadingEditor from './AdvancedShadingEditor';
import MapShadingEditor from './MapShadingEditor';
import DetailedLossesEditor from './DetailedLossesEditor';
import LocationMapSelector from './LocationMapSelector';
import ArrayConfigurationSection from './ArrayConfigurationSection';
import SystemLossesSection from './SystemLossesSection';
import type { ShadingObstacle } from '../services/shadingService';
import { geocodeAddress } from '../services/geocodingService';
import { getTemperatureForLocation } from '../services/temperatureData';

interface InputFormProps {
  inputData: ScenarioInput;
  setInputData: React.Dispatch<React.SetStateAction<ScenarioInput>>;
  onCalculate: () => void;
  isLoading: boolean;
}

const TextField: React.FC<{
  label: string;
  id: keyof CustomerData;
  value: string;
  onChange: (id: keyof CustomerData, value: string) => void;
  type?: 'text' | 'email' | 'tel';
  placeholder?: string;
}> = ({ label, id, value, onChange, type = 'text', placeholder }) => {
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onChange(id, e.target.value);
  };
  return (
    <div className="flex flex-col">
      <label htmlFor={id} className="mb-1 text-sm font-medium text-gray-700">{label}</label>
      <input
        type={type}
        id={id}
        name={id}
        value={value}
        onChange={handleInputChange}
        placeholder={placeholder}
        className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-brand-blue focus:border-brand-blue"
      />
    </div>
  );
};


const InputField: React.FC<{
  label: string;
  id: keyof ScenarioInput;
  value: number;
  onChange: (id: keyof ScenarioInput, value: number) => void;
  type?: 'number' | 'percentage';
  step?: number;
  tooltip?: string;
}> = ({ label, id, value, onChange, type = 'number', step = 0.01, tooltip }) => {
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onChange(id, parseFloat(e.target.value) || 0);
  };
  const unit = type === 'percentage' ? '%' : '';
  return (
    <div className="flex flex-col">
      <label htmlFor={id.toString()} className="mb-1 text-sm font-medium text-gray-700 flex items-center">
        {label}
        {tooltip && (
          <span className="ml-2 text-gray-400 cursor-help" title={tooltip}>
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </span>
        )}
      </label>
      <div className="relative">
        <input
          type="number"
          id={id.toString()}
          name={id.toString()}
          value={value}
          onChange={handleInputChange}
          step={step}
          className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-brand-blue focus:border-brand-blue"
        />
        {unit && <span className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-500">{unit}</span>}
      </div>
    </div>
  );
};

const SelectField: React.FC<{
  label: string;
  id: keyof ScenarioInput | keyof ConsumptionProfileDetails;
  value: string | number;
  onChange: (id: keyof ScenarioInput | keyof ConsumptionProfileDetails, value: string) => void;
  options: { value: string | number; label: string }[];
  tooltip?: string;
}> = ({ label, id, value, onChange, options, tooltip }) => {
  const handleSelectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    onChange(id, e.target.value);
  };
  return (
    <div className="flex flex-col">
      <label htmlFor={id.toString()} className="mb-1 text-sm font-medium text-gray-700 flex items-center">
        {label}
        {tooltip && (
            <span className="ml-2 text-gray-400 cursor-help" title={tooltip}>
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
            </span>
        )}
      </label>
      <select
        id={id.toString()}
        name={id.toString()}
        value={value}
        onChange={handleSelectChange}
        className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-brand-blue focus:border-brand-blue bg-white"
      >
        {options.map(opt => (
          <option key={opt.value} value={opt.value}>{opt.label}</option>
        ))}
      </select>
    </div>
  );
};

const CheckboxField: React.FC<{
    label: string;
    id: keyof ConsumptionProfileDetails;
    checked: boolean;
    onChange: (id: keyof ConsumptionProfileDetails, checked: boolean) => void;
}> = ({ label, id, checked, onChange }) => (
    <div className="flex items-center">
        <input
            type="checkbox"
            id={id}
            checked={checked}
            onChange={(e) => onChange(id, e.target.checked)}
            className="h-4 w-4 text-brand-blue rounded border-gray-300 focus:ring-brand-blue"
        />
        <label htmlFor={id} className="ml-2 block text-sm font-medium text-gray-900">{label}</label>
    </div>
);


const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
    <div className="bg-white p-6 rounded-lg shadow-md mb-6">
        <h3 className="text-xl font-semibold text-brand-blue border-b border-gray-200 pb-2 mb-4">{title}</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">{children}</div>
    </div>
)

const CustomProfileInput: React.FC<{
    percentages: number[];
    setPercentages: (percentages: number[]) => void;
}> = ({ percentages, setPercentages }) => {
    const handlePercentageChange = (hour: number, value: string) => {
        const newPercentages = [...percentages];
        newPercentages[hour] = parseFloat(value) || 0;
        setPercentages(newPercentages);
    };

    const total = useMemo(() => percentages.reduce((sum, p) => sum + p, 0), [percentages]);

    return (
        <div className="md:col-span-2 p-4 border rounded-md bg-gray-50">
            <div className="flex justify-between items-center mb-2">
                <h4 className="text-sm font-medium text-gray-800">Profilo Orario Personalizzato (% consumo)</h4>
                <p className={`text-sm font-bold ${Math.abs(total - 100) < 0.1 ? 'text-green-600' : 'text-red-600'}`}>
                    Totale: {total.toFixed(1)}%
                </p>
            </div>
            <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-12 gap-2">
                {percentages.map((p, hour) => (
                    <div key={hour} className="flex flex-col items-center">
                        <label className="text-xs text-gray-500">{hour}:00</label>
                        <input
                            type="number"
                            value={p}
                            onChange={(e) => handlePercentageChange(hour, e.target.value)}
                            className="w-full text-center p-1 border border-gray-300 rounded-md text-sm"
                            step="0.1"
                        />
                    </div>
                ))}
            </div>
             {Math.abs(total - 100) > 0.1 && (
                <p className="text-xs text-center text-red-600 mt-2">La somma delle percentuali deve essere 100%.</p>
            )}
        </div>
    );
};

const ProfileCharacterization: React.FC<{
    profile: ConsumptionProfileDetails;
    setProfile: (profile: ConsumptionProfileDetails) => void;
}> = ({ profile, setProfile }) => {
    const handleProfileChange = (id: keyof ConsumptionProfileDetails, value: string | number | boolean) => {
        setProfile({ ...profile, [id]: value });
    };

    const renderOptions = () => {
        switch (profile.type) {
            case 'residenziale':
            case 'ufficio':
                return (
                    <>
                        {profile.type === 'residenziale' && (
                             <SelectField label="Sottotipo Profilo" id="residentialSubtype" value={profile.residentialSubtype} onChange={(id, v) => handleProfileChange(id as keyof ConsumptionProfileDetails, v)} options={[
                                 {value: 'serale', label: 'Prevalenza Serale'},
                                 {value: 'diurno', label: 'Prevalenza Diurna'},
                                 {value: 'distribuito', label: 'Distribuito'},
                             ]} />
                        )}
                        <SelectField label="Ricarica Veicolo Elettrico" id="evCharging" value={profile.evCharging} onChange={(id, v) => handleProfileChange(id as keyof ConsumptionProfileDetails, v)} options={[
                            {value: 'none', label: 'Nessuna'},
                            {value: 'day', label: 'Diurna'},
                            {value: 'night', label: 'Notturna'},
                        ]} />
                        <div className="md:col-span-2 flex space-x-4 items-center mt-2">
                           <CheckboxField label="Pompa di Calore" id="hasHeatPump" checked={profile.hasHeatPump} onChange={handleProfileChange} />
                           <CheckboxField label="Scaldacqua Elettrico" id="hasWaterHeater" checked={profile.hasWaterHeater} onChange={handleProfileChange} />
                        </div>
                    </>
                );
            case 'negozi':
                return (
                    <>
                        <SelectField label="Orario" id="shopSubtype" value={profile.shopSubtype} onChange={(id, v) => handleProfileChange(id as keyof ConsumptionProfileDetails, v)} options={[
                            {value: 'continuato', label: 'Orario Continuato'},
                            {value: 'spezzato', label: 'Orario Spezzato'},
                        ]} />
                        <div className="md:col-span-2 flex space-x-4 items-center mt-2">
                           <CheckboxField label="Sabato Aperto" id="shopSaturdayOpen" checked={profile.shopSaturdayOpen} onChange={handleProfileChange} />
                           <CheckboxField label="Domenica Aperto" id="shopSundayOpen" checked={profile.shopSundayOpen} onChange={handleProfileChange} />
                        </div>
                    </>
                );
            case 'ristorazione':
                 return <SelectField label="Servizi Offerti" id="restaurantSubtype" value={profile.restaurantSubtype} onChange={(id, v) => handleProfileChange(id as keyof ConsumptionProfileDetails, v)} options={[
                            {value: 'pranzo_cena', label: 'Pranzo e Cena'},
                            {value: 'tutti', label: 'Colazione, Pranzo e Cena'},
                            {value: 'pranzo', label: 'Solo Pranzo'},
                            {value: 'cena', label: 'Solo Cena'},
                            {value: 'colazione_pranzo', label: 'Colazione e Pranzo'},
                            {value: 'colazione', label: 'Solo Colazione'},
                        ]} />;
            case 'industria':
                 return <SelectField label="Turni di Lavoro" id="industryShifts" value={String(profile.industryShifts)} onChange={(id, val) => handleProfileChange(id as keyof ConsumptionProfileDetails, parseInt(val, 10))} options={[
                            {value: '1', label: '1 Turno (Diurno)'},
                            {value: '2', label: '2 Turni (Diurno/Pomeridiano)'},
                            {value: '3', label: '3 Turni (Continuo)'},
                        ]} />;
            case 'agricolo':
                 return <SelectField label="Tipo di Utilizzo" id="agriSubtype" value={profile.agriSubtype} onChange={(id, v) => handleProfileChange(id as keyof ConsumptionProfileDetails, v)} options={[
                            {value: 'diurno', label: 'Diurno (es. Pompe Irrigazione)'},
                            {value: 'continuo', label: 'Continuo (es. Serre)'},
                        ]} />;
            default:
                return null;
        }
    }
    
    if (profile.type === 'personalizzato') return null;

    return (
      <div className="md:col-span-2 mt-4 p-4 border-t">
          <h4 className="text-md font-semibold text-gray-800 mb-3">Caratterizzazione Profilo</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {renderOptions()}
          </div>
      </div>
    );
};


const InputForm: React.FC<InputFormProps> = ({ inputData, setInputData, onCalculate, isLoading }) => {
  const [geocoding, setGeocoding] = useState(false);
  const [geocodeError, setGeocodeError] = useState<string | null>(null);
  const [useMapEditor, setUseMapEditor] = useState(false);
  const [showAdvancedFinancial, setShowAdvancedFinancial] = useState(false);

  const handleInputChange = (id: keyof ScenarioInput, value: number) => {
    setInputData(prev => ({ ...prev, [id]: value }));
  };

  const handleCustomerChange = (id: keyof CustomerData, value: string) => {
    setInputData(prev => ({
      ...prev,
      customer: {
        ...prev.customer,
        [id]: value
      }
    }));
  };

  const handleSelectChange = (id: keyof ScenarioInput, value: string) => {
    setInputData(prev => {
      const updated = { ...prev, [id]: value as any };

      if (id === 'location') {
        const avgTemp = getTemperatureForLocation(value);
        const newDetailedLosses = {
          ...prev.detailedLosses,
          averageAmbientTemp: avgTemp
        };

        if (prev.detailedLosses.useNOCT) {
          const irradiance = 800;
          const cellTemp = avgTemp + ((prev.detailedLosses.noct - 20) * (irradiance / 800));
          const tempDiff = cellTemp - 25;
          newDetailedLosses.temperatureLosses = Math.abs(tempDiff * (prev.detailedLosses.thermalCoefficient / 100));
        }

        updated.detailedLosses = newDetailedLosses;
      }

      return updated;
    });
  };

  const handleShadingObstaclesChange = (obstacles: ShadingObstacle[]) => {
    setInputData(prev => ({ ...prev, shadingObstacles: obstacles }));
  };

  const handlePanelPositionChange = (position: [number, number]) => {
    setInputData(prev => ({
      ...prev,
      latitude: position[0],
      longitude: position[1]
    }));
  };

  const handleDetailedLossesChange = (losses: DetailedSystemLosses) => {
    const totalLosses = calculateTotalLosses(losses);
    setInputData(prev => ({
      ...prev,
      detailedLosses: losses,
      systemLosses: totalLosses
    }));
  };

  const calculateTotalLosses = (losses: DetailedSystemLosses): number => {
    return (
      losses.inverterEfficiency +
      losses.cableResistance +
      losses.moduleMismatch +
      losses.soiling +
      losses.temperatureLosses +
      losses.otherLosses
    );
  };
  
  const handleProfileChange = (
      id: keyof ConsumptionProfileDetails, 
      value: string | number | boolean | number[]
  ) => {
      setInputData(prev => ({
          ...prev,
          consumptionProfile: {
              ...prev.consumptionProfile,
              [id]: value,
          }
      }));
  };

  const handleToggle = (id: 'hasBattery' | 'isCerMember') => {
    setInputData(prev => ({...prev, [id]: !prev[id]}));
  }

  const handleGeocodeAddress = async () => {
    if (!inputData.installationAddress.trim()) {
      setGeocodeError('Inserisci un indirizzo');
      return;
    }

    setGeocoding(true);
    setGeocodeError(null);

    try {
      const result = await geocodeAddress(inputData.installationAddress);
      setInputData(prev => {
        const avgTemp = result.avgTemp || prev.detailedLosses.averageAmbientTemp;
        const newDetailedLosses = {
          ...prev.detailedLosses,
          averageAmbientTemp: avgTemp
        };

        if (prev.detailedLosses.useNOCT) {
          const irradiance = 800;
          const cellTemp = avgTemp + ((prev.detailedLosses.noct - 20) * (irradiance / 800));
          const tempDiff = cellTemp - 25;
          newDetailedLosses.temperatureLosses = Math.abs(tempDiff * (prev.detailedLosses.thermalCoefficient / 100));
        }

        return {
          ...prev,
          latitude: result.latitude,
          longitude: result.longitude,
          detailedLosses: newDetailedLosses
        };
      });
    } catch (error) {
      setGeocodeError(error instanceof Error ? error.message : 'Errore durante la geocodifica');
    } finally {
      setGeocoding(false);
    }
  };

  const handleAddressChange = (value: string) => {
    setInputData(prev => ({
      ...prev,
      installationAddress: value,
      latitude: null,
      longitude: null
    }));
    setGeocodeError(null);
  };

  const provinceOptions = useMemo(() => PROVINCES.map(p => ({ value: p.code, label: p.name })), []);

  const numberOfPanels = inputData.panelWattage > 0 ? Math.ceil((inputData.pvSize * 1000) / inputData.panelWattage) : 0;
  const optimizerCost = inputData.hasOptimizers ? numberOfPanels * inputData.optimizerCostPerPanel : 0;
  const totalCapex = inputData.plantCapex + optimizerCost;

  return (
    <div className="p-4 md:p-6 lg:p-8">
      <form onSubmit={(e) => { e.preventDefault(); onCalculate(); }}>
        <Section title="Dati Cliente">
            <TextField label="Nome / Ragione Sociale" id="name" value={inputData.customer.name} onChange={handleCustomerChange} />
            <TextField label="Partita IVA / C.F." id="vatNumber" value={inputData.customer.vatNumber} onChange={handleCustomerChange} />
            <TextField label="Indirizzo" id="address" value={inputData.customer.address} onChange={handleCustomerChange} />
            <TextField label="Città" id="city" value={inputData.customer.city} onChange={handleCustomerChange} />
            <TextField label="CAP" id="zipCode" value={inputData.customer.zipCode} onChange={handleCustomerChange} />
            <TextField label="Email" id="email" type="email" value={inputData.customer.email} onChange={handleCustomerChange} />
            <TextField label="Telefono" id="phone" type="tel" value={inputData.customer.phone} onChange={handleCustomerChange} />
        </Section>
        
        <Section title="Dati di Consumo e Profilo">
          <SelectField
             label="Provincia Installazione"
             id="location"
             value={inputData.location}
             onChange={handleSelectChange as any}
             options={provinceOptions}
           />
          <div className="md:col-span-2">
            <label htmlFor="installationAddress" className="mb-1 text-sm font-medium text-gray-700 flex items-center">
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
                id="installationAddress"
                value={inputData.installationAddress}
                onChange={(e) => handleAddressChange(e.target.value)}
                placeholder="es. Via Roma 123, Milano"
                className="flex-1 px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-brand-blue focus:border-brand-blue"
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
            {inputData.latitude !== null && inputData.longitude !== null && (
              <p className="mt-1 mb-2 text-sm text-green-600">
                ✓ Coordinate: {inputData.latitude.toFixed(4)}°N, {inputData.longitude.toFixed(4)}°E
              </p>
            )}
            {geocodeError && (
              <p className="mt-1 mb-2 text-sm text-red-600">{geocodeError}</p>
            )}
            <div className="mt-2">
              <p className="text-sm font-medium text-gray-700 mb-2">Oppure seleziona la posizione sulla mappa:</p>
              <LocationMapSelector
                latitude={inputData.latitude}
                longitude={inputData.longitude}
                onLocationSelect={(lat, lon) => {
                  setInputData(prev => ({
                    ...prev,
                    latitude: lat,
                    longitude: lon
                  }));
                }}
              />
            </div>
          </div>
           <InputField label="Consumo Annuo (kWh)" id="annualConsumption" value={inputData.annualConsumption} onChange={handleInputChange} />
          <SelectField 
            label="Profilo di Consumo"
            id="type"
            value={inputData.consumptionProfile.type}
            onChange={(id, val) => handleProfileChange('type', val)}
            options={[
                { value: 'residenziale', label: 'Residenziale'},
                { value: 'ufficio', label: 'Ufficio'},
                { value: 'negozi', label: 'Negozi'},
                { value: 'ristorazione', label: 'Ristorazione'},
                { value: 'industria', label: 'Industria'},
                { value: 'agricolo', label: 'Agro/Serre/Pompe'},
                { value: 'personalizzato', label: 'Personalizzato'},
            ]}
           />
           <ProfileCharacterization 
             profile={inputData.consumptionProfile} 
             setProfile={(p) => setInputData(prev => ({...prev, consumptionProfile: p}))}
            />

           {inputData.consumptionProfile.type === 'personalizzato' && (
               <CustomProfileInput 
                  percentages={inputData.consumptionProfile.customPercentages} 
                  setPercentages={(p) => handleProfileChange('customPercentages', p)}
                />
           )}
        </Section>
        
        <Section title="Tariffa Energetica">
            <div className="md:col-span-2">
                 <SelectField 
                    label="Modello Tariffario"
                    id="pricingModel"
                    value={inputData.pricingModel}
                    onChange={handleSelectChange as any}
                    options={[
                        { value: 'tiers', label: 'A Fasce (F1, F2, F3)'},
                        { value: 'flat', label: 'Flat (Monoraria)'},
                        { value: 'package', label: 'A Pacchetto (Soglia kWh)'},
                    ]}
                />
            </div>
            {inputData.pricingModel === 'tiers' && (
                <>
                    <InputField label="Costo Energia F1 (€/kWh)" id="energyCostF1" value={inputData.energyCostF1} onChange={handleInputChange} />
                    <InputField label="Costo Energia F2 (€/kWh)" id="energyCostF2" value={inputData.energyCostF2} onChange={handleInputChange} />
                    <InputField label="Costo Energia F3 (€/kWh)" id="energyCostF3" value={inputData.energyCostF3} onChange={handleInputChange} />
                </>
            )}
             {inputData.pricingModel === 'flat' && (
                <InputField label="Costo Energia Unico (€/kWh)" id="energyCostFlat" value={inputData.energyCostFlat} onChange={handleInputChange} />
            )}
             {inputData.pricingModel === 'package' && (
                <>
                    <InputField label="Soglia kWh Inclusi/Anno" id="packageKwh" value={inputData.packageKwh} onChange={handleInputChange} step={1} />
                    <InputField label="Costo Pacchetto (€/Anno)" id="packageCost" value={inputData.packageCost} onChange={handleInputChange} step={1} />
                    <InputField label="Costo Extra-Soglia (€/kWh)" id="extraKwhCost" value={inputData.extraKwhCost} onChange={handleInputChange} />
                </>
            )}
        </Section>

        <div className="md:col-span-2">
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
              setInputData(prev => ({
                ...prev,
                pvArrays: arrays,
                pvSize: totalPower,
              }));
            }}
            location={inputData.location}
            latitude={inputData.latitude}
            longitude={inputData.longitude}
            installationAddress={inputData.installationAddress}
          />
        </div>

        <div className="md:col-span-2 mt-4">
          <SystemLossesSection
            inputData={inputData}
            onChange={(updates) => setInputData(prev => ({ ...prev, ...updates }))}
          />
        </div>

        <Section title="Sistema di Accumulo">
            <div className="flex items-center md:col-span-2">
                <input type="checkbox" id="hasBattery" checked={inputData.hasBattery} onChange={() => handleToggle('hasBattery')} className="h-4 w-4 text-brand-blue rounded border-gray-300 focus:ring-brand-blue"/>
                <label htmlFor="hasBattery" className="ml-2 block text-sm font-medium text-gray-900">Includi Sistema di Accumulo</label>
            </div>
            {inputData.hasBattery && (
                <>
                    <InputField label="Capacità Batteria (kWh)" id="batterySize" value={inputData.batterySize} onChange={handleInputChange} />
                    <InputField label="Efficienza Round-trip" id="batteryEfficiency" value={inputData.batteryEfficiency} onChange={handleInputChange} type="percentage" />
                </>
            )}
        </Section>

        <Section title="Parametri Economici">
            <InputField label="Costo Impianto Base (€, IVA escl.)" id="plantCapex" value={inputData.plantCapex} onChange={handleInputChange} step={100} />
            <div className="md:col-span-2 mt-2 p-3 bg-gray-50 rounded-lg border">
                <h4 className="text-sm font-semibold text-gray-800 mb-2">Riepilogo Costi Impianto (IVA escl.)</h4>
                <div className="space-y-1 text-sm">
                    <div className="flex justify-between items-center">
                        <span className="text-gray-600">Costo Impianto Base:</span>
                        <span className="font-medium text-gray-800">{new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(inputData.plantCapex)}</span>
                    </div>
                    <div className="flex justify-between items-center">
                        <span className="text-gray-600">Costo Aggiuntivo Ottimizzatori:</span>
                        <span className={`font-medium ${inputData.hasOptimizers ? 'text-gray-800' : 'text-gray-400'}`}>{new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(optimizerCost)}</span>
                    </div>
                    <div className="flex justify-between items-center border-t mt-1 pt-1">
                        <span className="font-bold text-gray-700">Costo Totale Chiavi in Mano:</span>
                        <span className="font-bold text-brand-blue">{new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(totalCapex)}</span>
                    </div>
                </div>
            </div>

            <InputField label="Prezzo Ritiro Energia (€/kWh)" id="energySellPrice" value={inputData.energySellPrice} onChange={handleInputChange} />
            <SelectField
              label="Aliquota IVA"
              id="vatRate"
              value={inputData.vatRate}
              onChange={(id, v) => handleInputChange(id as keyof ScenarioInput, parseInt(v, 10))}
              options={[
                { value: 0, label: 'Esente (0%)' },
                { value: 10, label: 'Agevolata (10%)' },
                { value: 22, label: 'Ordinaria (22%)' },
              ]}
            />
            <InputField label="Costi Manutenzione Annui (% Impianto)" id="opexPercentage" value={inputData.opexPercentage} onChange={handleInputChange} type="percentage" step={0.1}/>
            <SelectField
              label="Tipo di Bonus"
              id="bonusType"
              value={inputData.bonusType}
              onChange={handleSelectChange as any}
              options={[
                { value: 'detrazione', label: 'Detrazione Fiscale' },
                { value: 'fondo_perduto', label: 'Contributo a Fondo Perduto' },
                { value: 'nessuno', label: 'Nessuno' },
              ]}
            />
            {inputData.bonusType === 'detrazione' && (
                <>
                    <InputField label="Aliquota Detrazione Fiscale" id="taxDeductionPercentage" value={inputData.taxDeductionPercentage} onChange={handleInputChange} type="percentage"/>
                    <InputField label="Anni Ripartizione Detrazione" id="taxDeductionYears" value={inputData.taxDeductionYears} onChange={handleInputChange} step={1} />
                </>
            )}
            {inputData.bonusType === 'fondo_perduto' && (
                <InputField label="Importo Contributo (€)" id="grantAmount" value={inputData.grantAmount} onChange={handleInputChange} step={1} />
            )}
        </Section>

        <Section title="Comunità Energetica Rinnovabile (CER)">
             <div className="flex items-center md:col-span-2">
                <input type="checkbox" id="isCerMember" checked={inputData.isCerMember} onChange={() => handleToggle('isCerMember')} className="h-4 w-4 text-brand-blue rounded border-gray-300 focus:ring-brand-blue"/>
                <label htmlFor="isCerMember" className="ml-2 block text-sm font-medium text-gray-900">Partecipa a una CER</label>
            </div>
            {inputData.isCerMember && (
                <>
                    <InputField label="Incentivo CER (€/kWh)" id="cerIncentive" value={inputData.cerIncentive} onChange={handleInputChange} tooltip="Incentivo per l'energia condivisa nella CER."/>
                    <InputField label="Quota Energia Condivisa" id="sharedEnergyPercentage" value={inputData.sharedEnergyPercentage} onChange={handleInputChange} type="percentage" tooltip="Percentuale dell'energia immessa in rete che viene considerata 'condivisa'."/>
                </>
            )}
        </Section>

        <div className="mt-8 border-t pt-6">
          <button
            type="submit"
            className="w-full flex items-center justify-center px-8 py-4 border border-transparent text-lg font-bold rounded-lg text-white bg-brand-green hover:bg-opacity-90 disabled:bg-gray-400 shadow-lg transition-all"
            disabled={isLoading}
          >
            {isLoading ? (
                <>
                <svg className="animate-spin -ml-1 mr-3 h-6 w-6 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Calcolo in corso...
                </>
            ) : 'CALCOLA'}
          </button>
        </div>
      </form>

      <button
        type="button"
        onClick={() => setShowAdvancedFinancial(true)}
        className="fixed left-0 top-1/2 -translate-y-1/2 bg-gradient-to-r from-gray-700 to-gray-600 hover:from-gray-800 hover:to-gray-700 text-white py-6 px-3 rounded-r-lg shadow-lg z-30 transition-all hover:px-4"
        style={{ writingMode: 'vertical-rl', textOrientation: 'mixed' }}
      >
        <div className="flex items-center space-y-2">
          <svg className="w-5 h-5 rotate-90" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          <span className="font-bold text-sm whitespace-nowrap">PARAMETRI AVANZATI</span>
        </div>
      </button>

      {showAdvancedFinancial && (
        <>
          <div
            className="fixed inset-0 bg-black bg-opacity-50 z-40 transition-opacity"
            onClick={() => setShowAdvancedFinancial(false)}
          />
          <div className="fixed top-0 left-0 h-full w-full md:w-[500px] bg-white shadow-2xl z-50 transform transition-transform overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-gray-200 p-4 flex items-center justify-between z-10">
              <h2 className="text-xl font-bold text-gray-800">Parametri Finanziari Avanzati</h2>
              <button
                type="button"
                onClick={() => setShowAdvancedFinancial(false)}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors"
              >
                <svg className="w-6 h-6 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="p-6 space-y-4">
              <InputField label="Anni di Vita Utile" id="usefulLife" value={inputData.usefulLife} onChange={handleInputChange} step={1} />
              <InputField label="Crescita Prezzo Energia" id="energyPriceGrowth" value={inputData.energyPriceGrowth} onChange={handleInputChange} type="percentage" step={0.1} />
              <InputField label="Inflazione O&M" id="opexInflation" value={inputData.opexInflation} onChange={handleInputChange} type="percentage" step={0.1} />
              <InputField label="Tasso di Attualizzazione (per VAN)" id="discountRate" value={inputData.discountRate} onChange={handleInputChange} type="percentage" step={0.1} />
              <InputField label="Anno Sostituzione Inverter" id="inverterReplacementYear" value={inputData.inverterReplacementYear} onChange={handleInputChange} step={1}/>
              <InputField label="Costo Sostituzione Inverter (€)" id="inverterReplacementCost" value={inputData.inverterReplacementCost} onChange={handleInputChange} step={100}/>
              {inputData.hasBattery && (
                <>
                  <InputField label="Anno Sostituzione Batterie" id="batteryReplacementYear" value={inputData.batteryReplacementYear} onChange={handleInputChange} step={1}/>
                  <InputField label="Costo Sostituzione Batterie (€)" id="batteryReplacementCost" value={inputData.batteryReplacementCost} onChange={handleInputChange} step={100}/>
                </>
              )}
              <InputField label="Valore Residuo a Fine Vita" id="residualValuePercentage" value={inputData.residualValuePercentage} onChange={handleInputChange} type="percentage" step={0.1} tooltip="Percentuale del costo iniziale dell'impianto (ante-IVA)."/>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default InputForm;