import React, { useState, useEffect } from 'react';
import { authService, UserProfile as UserProfileType } from '../services/authService';

interface UserProfileProps {
  onClose: () => void;
}

const UserProfile: React.FC<UserProfileProps> = ({ onClose }) => {
  const [profile, setProfile] = useState<UserProfileType | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [formData, setFormData] = useState({
    company_name: '',
    vat_number: '',
    phone: '',
    address: '',
    city: '',
    zip_code: '',
    website: '',
    user_type: '',
  });

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      const user = await authService.getCurrentUser();
      if (user) {
        const userProfile = await authService.getProfile(user.id);
        if (userProfile) {
          setProfile(userProfile);
          setFormData({
            company_name: userProfile.company_name || '',
            vat_number: userProfile.vat_number || '',
            phone: userProfile.phone || '',
            address: userProfile.address || '',
            city: userProfile.city || '',
            zip_code: userProfile.zip_code || '',
            website: userProfile.website || '',
            user_type: userProfile.user_type || '',
          });
        }
      }
    } catch (error) {
      console.error('Error loading profile:', error);
      alert('Errore nel caricamento del profilo');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;

    setSaving(true);
    try {
      const updates = {
        ...formData,
        user_type: formData.user_type || null,
      };
      await authService.updateProfile(profile.id, updates);
      alert('Profilo aggiornato con successo!');
      onClose();
    } catch (error) {
      console.error('Error updating profile:', error);
      alert('Errore nell\'aggiornamento del profilo');
    } finally {
      setSaving(false);
    }
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !profile) return;

    if (file.size > 2 * 1024 * 1024) {
      alert('Il file è troppo grande. Massimo 2MB');
      return;
    }

    if (!file.type.startsWith('image/')) {
      alert('Seleziona un\'immagine valida');
      return;
    }

    setUploadingLogo(true);
    try {
      const logoUrl = await authService.uploadLogo(profile.id, file);
      await authService.updateProfile(profile.id, { logo_url: logoUrl });
      setProfile({ ...profile, logo_url: logoUrl });
      alert('Logo caricato con successo!');
    } catch (error) {
      console.error('Error uploading logo:', error);
      alert('Errore nel caricamento del logo');
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleDeleteLogo = async () => {
    if (!profile || !confirm('Sei sicuro di voler eliminare il logo?')) return;

    try {
      await authService.deleteLogo(profile.id);
      await authService.updateProfile(profile.id, { logo_url: null });
      setProfile({ ...profile, logo_url: null });
      alert('Logo eliminato con successo!');
    } catch (error) {
      console.error('Error deleting logo:', error);
      alert('Errore nell\'eliminazione del logo');
    }
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg p-8">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-blue mx-auto"></div>
          <p className="text-center mt-4 text-gray-600">Caricamento...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 overflow-y-auto">
      <div className="bg-white rounded-lg shadow-xl max-w-3xl w-full my-8">
        <div className="border-b border-gray-200 px-6 py-4">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-gray-800">Profilo Utente</h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 text-2xl"
            >
              ×
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          <div className="bg-gray-50 rounded-lg p-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">Logo Aziendale</h3>
            <div className="flex items-center space-x-6">
              {profile?.logo_url ? (
                <div className="relative">
                  <img
                    src={profile.logo_url}
                    alt="Logo aziendale"
                    className="w-32 h-32 object-contain border border-gray-300 rounded-lg bg-white"
                  />
                  <button
                    type="button"
                    onClick={handleDeleteLogo}
                    className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center hover:bg-red-600"
                  >
                    ×
                  </button>
                </div>
              ) : (
                <div className="w-32 h-32 border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center bg-white">
                  <span className="text-gray-400 text-sm">Nessun logo</span>
                </div>
              )}
              <div className="flex-1">
                <label className="block">
                  <span className="sr-only">Scegli logo</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleLogoUpload}
                    disabled={uploadingLogo}
                    className="block w-full text-sm text-gray-500
                      file:mr-4 file:py-2 file:px-4
                      file:rounded-lg file:border-0
                      file:text-sm file:font-medium
                      file:bg-brand-blue file:text-white
                      hover:file:bg-blue-700
                      file:cursor-pointer
                      disabled:opacity-50"
                  />
                </label>
                <p className="text-xs text-gray-500 mt-2">
                  PNG, JPG o GIF. Massimo 2MB.
                </p>
                {uploadingLogo && <p className="text-sm text-brand-blue mt-2">Caricamento in corso...</p>}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Email
              </label>
              <input
                type="email"
                value={profile?.email || ''}
                disabled
                className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-100 text-gray-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Nome Azienda / Professionista
              </label>
              <input
                type="text"
                value={formData.company_name}
                onChange={(e) => setFormData({ ...formData, company_name: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-blue focus:border-transparent"
                placeholder="Solar Energy Srl"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Partita IVA
              </label>
              <input
                type="text"
                value={formData.vat_number}
                onChange={(e) => setFormData({ ...formData, vat_number: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-blue focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Telefono
              </label>
              <input
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-blue focus:border-transparent"
                placeholder="+39 123 456 7890"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Sito Web
              </label>
              <input
                type="url"
                value={formData.website}
                onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-blue focus:border-transparent"
                placeholder="https://www.esempio.it"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Indirizzo
              </label>
              <input
                type="text"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-blue focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Città
              </label>
              <input
                type="text"
                value={formData.city}
                onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-blue focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                CAP
              </label>
              <input
                type="text"
                value={formData.zip_code}
                onChange={(e) => setFormData({ ...formData, zip_code: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-blue focus:border-transparent"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Tipologia Utente
            </label>
            <select
              value={formData.user_type}
              onChange={(e) => setFormData({ ...formData, user_type: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-blue focus:border-transparent"
            >
              <option value="">Seleziona tipologia</option>
              <optgroup label="Professionista tecnico">
                <option value="ingegnere">Ingegnere</option>
                <option value="architetto">Architetto</option>
                <option value="geometra">Geometra</option>
              </optgroup>
              <optgroup label="Installatore / Azienda impianti">
                <option value="installatore_fv">Installatore FV</option>
                <option value="elettricista">Elettricista</option>
                <option value="ditta_impianti">Ditta impianti</option>
              </optgroup>
              <optgroup label="Azienda / Ente">
                <option value="impresa_edile">Impresa edile</option>
                <option value="esco">ESCo</option>
                <option value="pa_ente">PA / Ente</option>
              </optgroup>
              <optgroup label="Consulente / Commerciale">
                <option value="agente_energetico">Agente energetico</option>
                <option value="cer_promoter">CER promoter</option>
              </optgroup>
              <optgroup label="Privato / Altro">
                <option value="privato_cittadino">Privato cittadino</option>
                <option value="studente">Studente</option>
                <option value="altro">Altro</option>
              </optgroup>
            </select>
          </div>

          <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
            >
              Annulla
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2 bg-brand-blue text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {saving ? 'Salvataggio...' : 'Salva Modifiche'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default UserProfile;
