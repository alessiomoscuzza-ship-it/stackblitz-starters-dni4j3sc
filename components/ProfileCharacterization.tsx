import React from 'react';
import type { ConsumptionProfileDetails } from '../types';

const SelectField: React.FC<{
  label: string;
  id: string;
  value: string | number;
  onChange: (id: string, value: string) => void;
  options: { value: string | number; label: string }[];
}> = ({ label, id, value, onChange, options }) => (
  <div>
    <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
    <select
      value={value}
      onChange={(e) => onChange(id, e.target.value)}
      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-brand-blue focus:border-transparent"
    >
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  </div>
);

const CheckboxField: React.FC<{
  label: string;
  id: string;
  checked: boolean;
  onChange: (id: keyof ConsumptionProfileDetails, value: boolean) => void;
}> = ({ label, id, checked, onChange }) => (
  <label className="flex items-center space-x-2">
    <input
      type="checkbox"
      checked={checked}
      onChange={(e) => onChange(id as keyof ConsumptionProfileDetails, e.target.checked)}
      className="h-4 w-4 text-brand-blue rounded border-gray-300 focus:ring-brand-blue"
    />
    <span className="text-sm text-gray-700">{label}</span>
  </label>
);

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
              <SelectField
                label="Sottotipo Profilo"
                id="residentialSubtype"
                value={profile.residentialSubtype}
                onChange={(id, v) => handleProfileChange(id as keyof ConsumptionProfileDetails, v)}
                options={[
                  { value: 'serale', label: 'Prevalenza Serale' },
                  { value: 'diurno', label: 'Prevalenza Diurna' },
                  { value: 'distribuito', label: 'Distribuito' },
                ]}
              />
            )}
            <SelectField
              label="Ricarica Veicolo Elettrico"
              id="evCharging"
              value={profile.evCharging}
              onChange={(id, v) => handleProfileChange(id as keyof ConsumptionProfileDetails, v)}
              options={[
                { value: 'none', label: 'Nessuna' },
                { value: 'day', label: 'Diurna' },
                { value: 'night', label: 'Notturna' },
              ]}
            />
            <div className="md:col-span-2 flex space-x-4 items-center mt-2">
              <CheckboxField label="Pompa di Calore" id="hasHeatPump" checked={profile.hasHeatPump} onChange={handleProfileChange} />
              <CheckboxField label="Scaldacqua Elettrico" id="hasWaterHeater" checked={profile.hasWaterHeater} onChange={handleProfileChange} />
            </div>
          </>
        );
      case 'negozi':
        return (
          <>
            <SelectField
              label="Orario"
              id="shopSubtype"
              value={profile.shopSubtype}
              onChange={(id, v) => handleProfileChange(id as keyof ConsumptionProfileDetails, v)}
              options={[
                { value: 'continuato', label: 'Orario Continuato' },
                { value: 'spezzato', label: 'Orario Spezzato' },
              ]}
            />
            <div className="md:col-span-2 flex space-x-4 items-center mt-2">
              <CheckboxField label="Sabato Aperto" id="shopSaturdayOpen" checked={profile.shopSaturdayOpen} onChange={handleProfileChange} />
              <CheckboxField label="Domenica Aperto" id="shopSundayOpen" checked={profile.shopSundayOpen} onChange={handleProfileChange} />
            </div>
          </>
        );
      case 'ristorazione':
        return (
          <SelectField
            label="Servizi Offerti"
            id="restaurantSubtype"
            value={profile.restaurantSubtype}
            onChange={(id, v) => handleProfileChange(id as keyof ConsumptionProfileDetails, v)}
            options={[
              { value: 'pranzo_cena', label: 'Pranzo e Cena' },
              { value: 'tutti', label: 'Colazione, Pranzo e Cena' },
              { value: 'pranzo', label: 'Solo Pranzo' },
              { value: 'cena', label: 'Solo Cena' },
              { value: 'colazione_pranzo', label: 'Colazione e Pranzo' },
              { value: 'colazione', label: 'Solo Colazione' },
            ]}
          />
        );
      case 'industria':
        return (
          <SelectField
            label="Turni di Lavoro"
            id="industryShifts"
            value={String(profile.industryShifts)}
            onChange={(id, val) => handleProfileChange(id as keyof ConsumptionProfileDetails, parseInt(val, 10))}
            options={[
              { value: '1', label: '1 Turno (Diurno)' },
              { value: '2', label: '2 Turni (Diurno/Pomeridiano)' },
              { value: '3', label: '3 Turni (Continuo)' },
            ]}
          />
        );
      case 'agricolo':
        return (
          <SelectField
            label="Tipo di Utilizzo"
            id="agriSubtype"
            value={profile.agriSubtype}
            onChange={(id, v) => handleProfileChange(id as keyof ConsumptionProfileDetails, v)}
            options={[
              { value: 'diurno', label: 'Diurno (es. Pompe Irrigazione)' },
              { value: 'continuo', label: 'Continuo (es. Serre)' },
            ]}
          />
        );
      default:
        return null;
    }
  };

  if (profile.type === 'personalizzato') return null;

  return (
    <div className="md:col-span-2 mt-4 p-4 border-t">
      <h4 className="text-md font-semibold text-gray-800 mb-3">Caratterizzazione Profilo</h4>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">{renderOptions()}</div>
    </div>
  );
};

export default ProfileCharacterization;
