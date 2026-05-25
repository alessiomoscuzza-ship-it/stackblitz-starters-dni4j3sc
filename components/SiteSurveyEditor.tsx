import React, { useState, useEffect } from 'react';
import { siteSurveyService, SiteSurvey } from '../services/siteSurveyService';
import { customersService } from '../services/customersService';

interface SiteSurveyEditorProps {
  customerId: string;
  onClose: () => void;
  onSave?: () => void;
}

const SiteSurveyEditor: React.FC<SiteSurveyEditorProps> = ({
  customerId,
  onClose,
  onSave,
}) => {
  const [formData, setFormData] = useState<Partial<SiteSurvey>>({
    survey_date: '',
    technician_name: '',
    site_address: '',
    gps_latitude: undefined,
    gps_longitude: undefined,
    vehicle_access: undefined,
    distance_panel_to_ground: undefined,
    scaffolding_needed: null,
    cable_obstacles: '',
    roof_type: undefined,
    roof_slope: undefined,
    azimuth: undefined,
    roof_condition: undefined,
    usable_area_sqm: undefined,
    obstacles: '',
    optimizers_needed: null,
    load_capacity_critical: null,
    supply_type: undefined,
    available_power_kw: undefined,
    inverter_position: '',
    cable_lengths: '',
    panel_space_for_spd: null,
    grounding_present: null,
    grounding_value: undefined,
    cable_route: '',
    meter_room_accessible: null,
    preliminary_config: '',
    optimizers_reason: '',
    battery_space_suitable: null,
    special_loads: '',
    bill_acquired: null,
    constraints_critical: null,
    constraints: '',
    aesthetic_preferences: '',
    work_date: '',
    general_notes: '',
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [surveyId, setSurveyId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'general' | 'roof' | 'electrical' | 'system'>('general');
  const [error, setError] = useState<string | null>(null);
  const [gettingLocation, setGettingLocation] = useState(false);

  useEffect(() => {
    loadData();
  }, [customerId]);

  const loadData = async () => {
    try {
      setLoading(true);
      const customer = await customersService.getById(customerId);
      if (customer) {
        setCustomerName(customer.name);
      }

      let existingSurvey = await siteSurveyService.getByCustomerId(customerId);
      if (!existingSurvey) {
        existingSurvey = await siteSurveyService.create(customerId);
      }

      setSurveyId(existingSurvey.id);

      // Convert survey_date to datetime-local format if needed
      let surveyDate = existingSurvey.survey_date || '';
      if (surveyDate && !surveyDate.includes('T')) {
        // If only date is present, add default time 09:00
        surveyDate = `${surveyDate}T09:00`;
      } else if (surveyDate && surveyDate.includes('T')) {
        // Ensure format is correct (remove seconds if present)
        surveyDate = surveyDate.substring(0, 16);
      }

      // Ensure work_date has only date part (no time)
      let workDate = existingSurvey.work_date || '';
      if (workDate && workDate.includes('T')) {
        // Remove time part if present
        workDate = workDate.split('T')[0];
      }

      setFormData({
        survey_date: surveyDate,
        technician_name: existingSurvey.technician_name || '',
        site_address: existingSurvey.site_address || '',
        gps_latitude: existingSurvey.gps_latitude || undefined,
        gps_longitude: existingSurvey.gps_longitude || undefined,
        vehicle_access: existingSurvey.vehicle_access || undefined,
        distance_panel_to_ground: existingSurvey.distance_panel_to_ground || undefined,
        scaffolding_needed: existingSurvey.scaffolding_needed ?? null,
        cable_obstacles: existingSurvey.cable_obstacles || '',
        roof_type: existingSurvey.roof_type || undefined,
        roof_slope: existingSurvey.roof_slope || undefined,
        azimuth: existingSurvey.azimuth || undefined,
        roof_condition: existingSurvey.roof_condition || undefined,
        usable_area_sqm: existingSurvey.usable_area_sqm || undefined,
        obstacles: existingSurvey.obstacles || '',
        optimizers_needed: existingSurvey.optimizers_needed ?? null,
        load_capacity_critical: existingSurvey.load_capacity_critical ?? null,
        supply_type: existingSurvey.supply_type || undefined,
        available_power_kw: existingSurvey.available_power_kw || undefined,
        inverter_position: existingSurvey.inverter_position || '',
        cable_lengths: existingSurvey.cable_lengths || '',
        panel_space_for_spd: existingSurvey.panel_space_for_spd ?? null,
        grounding_present: existingSurvey.grounding_present ?? null,
        grounding_value: existingSurvey.grounding_value || undefined,
        cable_route: existingSurvey.cable_route || '',
        meter_room_accessible: existingSurvey.meter_room_accessible ?? null,
        preliminary_config: existingSurvey.preliminary_config || '',
        optimizers_reason: existingSurvey.optimizers_reason || '',
        battery_space_suitable: existingSurvey.battery_space_suitable ?? null,
        special_loads: existingSurvey.special_loads || '',
        bill_acquired: existingSurvey.bill_acquired ?? null,
        constraints_critical: existingSurvey.constraints_critical ?? null,
        constraints: existingSurvey.constraints || '',
        aesthetic_preferences: existingSurvey.aesthetic_preferences || '',
        work_date: workDate,
        general_notes: existingSurvey.general_notes || '',
      });
    } catch (error) {
      console.error('Error loading survey:', error);
      setError('Errore nel caricamento del sopralluogo');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (field: keyof SiteSurvey, value: any) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleGetLocation = () => {
    if (!navigator.geolocation) {
      alert('La geolocalizzazione non è supportata dal tuo browser');
      return;
    }

    setGettingLocation(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setFormData((prev) => ({
          ...prev,
          gps_latitude: position.coords.latitude,
          gps_longitude: position.coords.longitude,
        }));
        setGettingLocation(false);
      },
      (error) => {
        console.error('Error getting location:', error);
        let message = 'Impossibile ottenere la posizione';
        if (error.code === error.PERMISSION_DENIED) {
          message = 'Permesso negato. Abilita la geolocalizzazione nelle impostazioni del browser';
        } else if (error.code === error.POSITION_UNAVAILABLE) {
          message = 'Posizione non disponibile';
        } else if (error.code === error.TIMEOUT) {
          message = 'Timeout nel recupero della posizione';
        }
        alert(message);
        setGettingLocation(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!surveyId) return;

    setSaving(true);
    setError(null);

    try {
      await siteSurveyService.update(surveyId, {
        ...formData,
        status: 'completed',
      });
      if (onSave) onSave();
      onClose();
    } catch (err) {
      console.error('Error saving survey:', err);
      setError('Errore durante il salvataggio del sopralluogo. Riprova.');
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[9999]">
        <div className="bg-white rounded-lg p-8">
          <p className="text-gray-700">Caricamento...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[9999] overflow-y-auto">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-6xl m-4 max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 z-10">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-gray-800">Checklist Sopralluogo</h2>
              <p className="text-sm text-gray-600 mt-1">Cliente: {customerName}</p>
            </div>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <span className="text-2xl">×</span>
            </button>
          </div>

          <div className="flex space-x-2 mt-4">
            <button
              onClick={() => setActiveTab('general')}
              className={`px-4 py-2 rounded-lg transition-colors ${
                activeTab === 'general'
                  ? 'bg-brand-blue text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Generale
            </button>
            <button
              onClick={() => setActiveTab('roof')}
              className={`px-4 py-2 rounded-lg transition-colors ${
                activeTab === 'roof'
                  ? 'bg-brand-blue text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Copertura
            </button>
            <button
              onClick={() => setActiveTab('electrical')}
              className={`px-4 py-2 rounded-lg transition-colors ${
                activeTab === 'electrical'
                  ? 'bg-brand-blue text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Elettrico
            </button>
            <button
              onClick={() => setActiveTab('system')}
              className={`px-4 py-2 rounded-lg transition-colors ${
                activeTab === 'system'
                  ? 'bg-brand-blue text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Sistema
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6">
          {error && (
            <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
              {error}
            </div>
          )}

          {activeTab === 'general' && (
            <div className="space-y-6">
              <h3 className="text-lg font-bold text-gray-800">Informazioni Generali</h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Data/Ora Sopralluogo
                  </label>
                  <input
                    type="datetime-local"
                    value={formData.survey_date || ''}
                    onChange={(e) => handleChange('survey_date', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-blue focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Nome Tecnico
                  </label>
                  <input
                    type="text"
                    value={formData.technician_name}
                    onChange={(e) => handleChange('technician_name', e.target.value)}
                    placeholder="Nome tecnico"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-blue focus:border-transparent"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Indirizzo Sito
                  </label>
                  <input
                    type="text"
                    value={formData.site_address}
                    onChange={(e) => handleChange('site_address', e.target.value)}
                    placeholder="Indirizzo completo del sito"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-blue focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Latitudine GPS
                  </label>
                  <input
                    type="number"
                    step="0.000001"
                    value={formData.gps_latitude || ''}
                    onChange={(e) => handleChange('gps_latitude', e.target.value ? parseFloat(e.target.value) : undefined)}
                    placeholder="es. 41.9028"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-blue focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Longitudine GPS
                  </label>
                  <input
                    type="number"
                    step="0.000001"
                    value={formData.gps_longitude || ''}
                    onChange={(e) => handleChange('gps_longitude', e.target.value ? parseFloat(e.target.value) : undefined)}
                    placeholder="es. 12.4964"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-blue focus:border-transparent"
                  />
                </div>

                <div className="md:col-span-2">
                  <button
                    type="button"
                    onClick={handleGetLocation}
                    disabled={gettingLocation}
                    className="w-full sm:w-auto px-4 py-2 bg-brand-blue text-white rounded-lg hover:bg-blue-700 transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    {gettingLocation ? (
                      <>
                        <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Rilevamento in corso...
                      </>
                    ) : (
                      <>
                        📍 Rileva Posizione Automaticamente
                      </>
                    )}
                  </button>
                  <p className="text-xs text-gray-500 mt-1">
                    Usa il GPS del tuo dispositivo per compilare automaticamente latitudine e longitudine
                  </p>
                </div>
              </div>

              <h3 className="text-lg font-bold text-gray-800 mt-6">Accessi e Logistica</h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Accesso Mezzi
                  </label>
                  <div className="space-y-2">
                    {['auto', 'furgone', 'camion', 'difficoltoso', 'impossibile'].map((option) => (
                      <label key={option} className="flex items-center space-x-2 cursor-pointer">
                        <input
                          type="radio"
                          name="vehicle_access"
                          checked={formData.vehicle_access === option}
                          onChange={() => handleChange('vehicle_access', option)}
                          className="w-4 h-4 text-brand-blue focus:ring-brand-blue"
                        />
                        <span className="text-sm text-gray-700 capitalize">{option}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Distanza Quadro-Tetto (m)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={formData.distance_panel_to_ground || ''}
                    onChange={(e) => handleChange('distance_panel_to_ground', e.target.value ? parseFloat(e.target.value) : undefined)}
                    placeholder="es. 15.5"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-blue focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Ponteggio Necessario
                  </label>
                  <div className="space-y-2">
                    <label className="flex items-center space-x-2 cursor-pointer">
                      <input
                        type="radio"
                        name="scaffolding_needed"
                        checked={formData.scaffolding_needed === false}
                        onChange={() => handleChange('scaffolding_needed', false)}
                        className="w-4 h-4 text-brand-blue focus:ring-brand-blue"
                      />
                      <span className="text-sm text-gray-700">No</span>
                    </label>
                    <label className="flex items-center space-x-2 cursor-pointer">
                      <input
                        type="radio"
                        name="scaffolding_needed"
                        checked={formData.scaffolding_needed === true}
                        onChange={() => handleChange('scaffolding_needed', true)}
                        className="w-4 h-4 text-brand-blue focus:ring-brand-blue"
                      />
                      <span className="text-sm text-gray-700">Sì</span>
                    </label>
                  </div>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Ostacoli Passaggio Cavi
                  </label>
                  <textarea
                    value={formData.cable_obstacles}
                    onChange={(e) => handleChange('cable_obstacles', e.target.value)}
                    placeholder="Descrizione ostacoli..."
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-blue focus:border-transparent"
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'roof' && (
            <div className="space-y-6">
              <h3 className="text-lg font-bold text-gray-800">Copertura</h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Tipo Copertura
                  </label>
                  <div className="space-y-2">
                    {['tegole', 'coppi', 'lamiera', 'guaina', 'altro'].map((option) => (
                      <label key={option} className="flex items-center space-x-2 cursor-pointer">
                        <input
                          type="radio"
                          name="roof_type"
                          checked={formData.roof_type === option}
                          onChange={() => handleChange('roof_type', option)}
                          className="w-4 h-4 text-brand-blue focus:ring-brand-blue"
                        />
                        <span className="text-sm text-gray-700 capitalize">{option}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Pendenza Tetto (°)
                  </label>
                  <input
                    type="number"
                    step="1"
                    value={formData.roof_slope ?? ''}
                    onChange={(e) => handleChange('roof_slope', e.target.value !== '' ? parseFloat(e.target.value) : undefined)}
                    placeholder="es. 30"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-blue focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Orientamento (Azimuth °)
                  </label>
                  <input
                    type="number"
                    step="1"
                    value={formData.azimuth ?? ''}
                    onChange={(e) => handleChange('azimuth', e.target.value !== '' ? parseFloat(e.target.value) : undefined)}
                    placeholder="es. 180 (Sud)"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-blue focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Condizioni Copertura
                  </label>
                  <div className="space-y-2">
                    {[
                      { value: 'ottimo', label: 'Ottimo' },
                      { value: 'buono', label: 'Buono' },
                      { value: 'discreto', label: 'Discreto' },
                      { value: 'da_ristrutturare', label: 'Da Ristrutturare' }
                    ].map((option) => (
                      <label key={option.value} className="flex items-center space-x-2 cursor-pointer">
                        <input
                          type="radio"
                          name="roof_condition"
                          checked={formData.roof_condition === option.value}
                          onChange={() => handleChange('roof_condition', option.value)}
                          className="w-4 h-4 text-brand-blue focus:ring-brand-blue"
                        />
                        <span className="text-sm text-gray-700">{option.label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Area Utile (m²)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={formData.usable_area_sqm || ''}
                    onChange={(e) => handleChange('usable_area_sqm', e.target.value ? parseFloat(e.target.value) : undefined)}
                    placeholder="es. 50"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-blue focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Portanza Critica
                  </label>
                  <div className="space-y-2">
                    <label className="flex items-center space-x-2 cursor-pointer">
                      <input
                        type="radio"
                        name="load_capacity_critical"
                        checked={formData.load_capacity_critical === false}
                        onChange={() => handleChange('load_capacity_critical', false)}
                        className="w-4 h-4 text-brand-blue focus:ring-brand-blue"
                      />
                      <span className="text-sm text-gray-700">No</span>
                    </label>
                    <label className="flex items-center space-x-2 cursor-pointer">
                      <input
                        type="radio"
                        name="load_capacity_critical"
                        checked={formData.load_capacity_critical === true}
                        onChange={() => handleChange('load_capacity_critical', true)}
                        className="w-4 h-4 text-brand-blue focus:ring-brand-blue"
                      />
                      <span className="text-sm text-gray-700">Sì - Tetto Fragile</span>
                    </label>
                  </div>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Ostacoli su Tetto
                  </label>
                  <textarea
                    value={formData.obstacles}
                    onChange={(e) => handleChange('obstacles', e.target.value)}
                    placeholder="Comignoli, antenne, lucernari..."
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-blue focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Ottimizzatori Necessari
                  </label>
                  <div className="space-y-2">
                    <label className="flex items-center space-x-2 cursor-pointer">
                      <input
                        type="radio"
                        name="optimizers_needed"
                        checked={formData.optimizers_needed === false}
                        onChange={() => handleChange('optimizers_needed', false)}
                        className="w-4 h-4 text-brand-blue focus:ring-brand-blue"
                      />
                      <span className="text-sm text-gray-700">No</span>
                    </label>
                    <label className="flex items-center space-x-2 cursor-pointer">
                      <input
                        type="radio"
                        name="optimizers_needed"
                        checked={formData.optimizers_needed === true}
                        onChange={() => handleChange('optimizers_needed', true)}
                        className="w-4 h-4 text-brand-blue focus:ring-brand-blue"
                      />
                      <span className="text-sm text-gray-700">Sì</span>
                    </label>
                  </div>
                </div>

                {formData.optimizers_needed && (
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Motivo Ottimizzatori
                    </label>
                    <textarea
                      value={formData.optimizers_reason}
                      onChange={(e) => handleChange('optimizers_reason', e.target.value)}
                      placeholder="Ombreggiamenti, orientamenti diversi..."
                      rows={2}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-blue focus:border-transparent"
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'electrical' && (
            <div className="space-y-6">
              <h3 className="text-lg font-bold text-gray-800">Impianto Elettrico</h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Tipo Fornitura
                  </label>
                  <div className="space-y-2">
                    {['monofase', 'trifase'].map((option) => (
                      <label key={option} className="flex items-center space-x-2 cursor-pointer">
                        <input
                          type="radio"
                          name="supply_type"
                          checked={formData.supply_type === option}
                          onChange={() => handleChange('supply_type', option)}
                          className="w-4 h-4 text-brand-blue focus:ring-brand-blue"
                        />
                        <span className="text-sm text-gray-700 capitalize">{option}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Potenza Disponibile (kW)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    value={formData.available_power_kw || ''}
                    onChange={(e) => handleChange('available_power_kw', e.target.value ? parseFloat(e.target.value) : undefined)}
                    placeholder="es. 3"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-blue focus:border-transparent"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Posizione Inverter
                  </label>
                  <input
                    type="text"
                    value={formData.inverter_position}
                    onChange={(e) => handleChange('inverter_position', e.target.value)}
                    placeholder="es. Garage, Cantina, Esterno..."
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-blue focus:border-transparent"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Lunghezze Cavi
                  </label>
                  <input
                    type="text"
                    value={formData.cable_lengths}
                    onChange={(e) => handleChange('cable_lengths', e.target.value)}
                    placeholder="DC: 20m, AC: 15m"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-blue focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Spazio in Quadro per SPD
                  </label>
                  <div className="space-y-2">
                    <label className="flex items-center space-x-2 cursor-pointer">
                      <input
                        type="radio"
                        name="panel_space_for_spd"
                        checked={formData.panel_space_for_spd === false}
                        onChange={() => handleChange('panel_space_for_spd', false)}
                        className="w-4 h-4 text-brand-blue focus:ring-brand-blue"
                      />
                      <span className="text-sm text-gray-700">No</span>
                    </label>
                    <label className="flex items-center space-x-2 cursor-pointer">
                      <input
                        type="radio"
                        name="panel_space_for_spd"
                        checked={formData.panel_space_for_spd === true}
                        onChange={() => handleChange('panel_space_for_spd', true)}
                        className="w-4 h-4 text-brand-blue focus:ring-brand-blue"
                      />
                      <span className="text-sm text-gray-700">Sì</span>
                    </label>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Messa a Terra Presente
                  </label>
                  <div className="space-y-2">
                    <label className="flex items-center space-x-2 cursor-pointer">
                      <input
                        type="radio"
                        name="grounding_present"
                        checked={formData.grounding_present === false}
                        onChange={() => handleChange('grounding_present', false)}
                        className="w-4 h-4 text-brand-blue focus:ring-brand-blue"
                      />
                      <span className="text-sm text-gray-700">No</span>
                    </label>
                    <label className="flex items-center space-x-2 cursor-pointer">
                      <input
                        type="radio"
                        name="grounding_present"
                        checked={formData.grounding_present === true}
                        onChange={() => handleChange('grounding_present', true)}
                        className="w-4 h-4 text-brand-blue focus:ring-brand-blue"
                      />
                      <span className="text-sm text-gray-700">Sì</span>
                    </label>
                  </div>
                </div>

                {formData.grounding_present && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Valore Resistenza Terra (Ω)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      value={formData.grounding_value || ''}
                      onChange={(e) => handleChange('grounding_value', e.target.value ? parseFloat(e.target.value) : undefined)}
                      placeholder="es. 15.5"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-blue focus:border-transparent"
                    />
                  </div>
                )}

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Percorso Cavi
                  </label>
                  <textarea
                    value={formData.cable_route}
                    onChange={(e) => handleChange('cable_route', e.target.value)}
                    placeholder="Descrizione del percorso dei cavi..."
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-blue focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Locale Contatore Accessibile
                  </label>
                  <div className="space-y-2">
                    <label className="flex items-center space-x-2 cursor-pointer">
                      <input
                        type="radio"
                        name="meter_room_accessible"
                        checked={formData.meter_room_accessible === false}
                        onChange={() => handleChange('meter_room_accessible', false)}
                        className="w-4 h-4 text-brand-blue focus:ring-brand-blue"
                      />
                      <span className="text-sm text-gray-700">No</span>
                    </label>
                    <label className="flex items-center space-x-2 cursor-pointer">
                      <input
                        type="radio"
                        name="meter_room_accessible"
                        checked={formData.meter_room_accessible === true}
                        onChange={() => handleChange('meter_room_accessible', true)}
                        className="w-4 h-4 text-brand-blue focus:ring-brand-blue"
                      />
                      <span className="text-sm text-gray-700">Sì</span>
                    </label>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'system' && (
            <div className="space-y-6">
              <h3 className="text-lg font-bold text-gray-800">Configurazione Sistema</h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Configurazione Preliminare
                  </label>
                  <textarea
                    value={formData.preliminary_config}
                    onChange={(e) => handleChange('preliminary_config', e.target.value)}
                    placeholder="es. 20 pannelli 400W, inverter 8kW..."
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-blue focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Spazio Batterie Idoneo
                  </label>
                  <div className="space-y-2">
                    <label className="flex items-center space-x-2 cursor-pointer">
                      <input
                        type="radio"
                        name="battery_space_suitable"
                        checked={formData.battery_space_suitable === false}
                        onChange={() => handleChange('battery_space_suitable', false)}
                        className="w-4 h-4 text-brand-blue focus:ring-brand-blue"
                      />
                      <span className="text-sm text-gray-700">No</span>
                    </label>
                    <label className="flex items-center space-x-2 cursor-pointer">
                      <input
                        type="radio"
                        name="battery_space_suitable"
                        checked={formData.battery_space_suitable === true}
                        onChange={() => handleChange('battery_space_suitable', true)}
                        className="w-4 h-4 text-brand-blue focus:ring-brand-blue"
                      />
                      <span className="text-sm text-gray-700">Sì</span>
                    </label>
                  </div>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Carichi Speciali
                  </label>
                  <textarea
                    value={formData.special_loads}
                    onChange={(e) => handleChange('special_loads', e.target.value)}
                    placeholder="Pompa di calore, colonnina EV, piscina..."
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-blue focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Bolletta Acquisita
                  </label>
                  <div className="space-y-2">
                    <label className="flex items-center space-x-2 cursor-pointer">
                      <input
                        type="radio"
                        name="bill_acquired"
                        checked={formData.bill_acquired === false}
                        onChange={() => handleChange('bill_acquired', false)}
                        className="w-4 h-4 text-brand-blue focus:ring-brand-blue"
                      />
                      <span className="text-sm text-gray-700">No</span>
                    </label>
                    <label className="flex items-center space-x-2 cursor-pointer">
                      <input
                        type="radio"
                        name="bill_acquired"
                        checked={formData.bill_acquired === true}
                        onChange={() => handleChange('bill_acquired', true)}
                        className="w-4 h-4 text-brand-blue focus:ring-brand-blue"
                      />
                      <span className="text-sm text-gray-700">Sì</span>
                    </label>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Vincoli Critici
                  </label>
                  <div className="space-y-2">
                    <label className="flex items-center space-x-2 cursor-pointer">
                      <input
                        type="radio"
                        name="constraints_critical"
                        checked={formData.constraints_critical === false}
                        onChange={() => handleChange('constraints_critical', false)}
                        className="w-4 h-4 text-brand-blue focus:ring-brand-blue"
                      />
                      <span className="text-sm text-gray-700">No</span>
                    </label>
                    <label className="flex items-center space-x-2 cursor-pointer">
                      <input
                        type="radio"
                        name="constraints_critical"
                        checked={formData.constraints_critical === true}
                        onChange={() => handleChange('constraints_critical', true)}
                        className="w-4 h-4 text-brand-blue focus:ring-brand-blue"
                      />
                      <span className="text-sm text-gray-700">Sì</span>
                    </label>
                  </div>
                </div>

                {formData.constraints_critical && (
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Descrizione Vincoli
                    </label>
                    <textarea
                      value={formData.constraints}
                      onChange={(e) => handleChange('constraints', e.target.value)}
                      placeholder="Vincoli paesaggistici, storici..."
                      rows={3}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-blue focus:border-transparent"
                    />
                  </div>
                )}

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Preferenze Estetiche
                  </label>
                  <textarea
                    value={formData.aesthetic_preferences}
                    onChange={(e) => handleChange('aesthetic_preferences', e.target.value)}
                    placeholder="Pannelli neri, invisibilità cavi..."
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-blue focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Data Lavori Prevista
                  </label>
                  <input
                    type="date"
                    value={formData.work_date}
                    onChange={(e) => handleChange('work_date', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-blue focus:border-transparent"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Note Generali
                  </label>
                  <textarea
                    value={formData.general_notes}
                    onChange={(e) => handleChange('general_notes', e.target.value)}
                    placeholder="Altre note sul sopralluogo..."
                    rows={4}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-blue focus:border-transparent"
                  />
                </div>
              </div>
            </div>
          )}

          <div className="flex justify-end space-x-3 pt-6 border-t border-gray-200 mt-6">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
            >
              Annulla
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2 bg-brand-blue text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
            >
              {saving ? 'Salvataggio...' : 'Completa Sopralluogo'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default SiteSurveyEditor;
