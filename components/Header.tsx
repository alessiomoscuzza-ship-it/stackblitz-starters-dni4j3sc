import React, { useState, useEffect } from 'react';
import Logo from './Logo';
import { SupportRequestModal } from './SupportRequestModal';
import { authService } from '../services/authService';
import UserProfile from './UserProfile';

interface HeaderProps {
  user?: any;
}

const Header: React.FC<HeaderProps> = ({ user }) => {
  const [showSupportModal, setShowSupportModal] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [profile, setProfile] = useState<any>(null);

  useEffect(() => {
    if (user) {
      loadProfile();
    }
  }, [user]);

  const loadProfile = async () => {
    try {
      const userProfile = await authService.getProfile();
      setProfile(userProfile);
    } catch (error) {
      console.error('Error loading profile:', error);
    }
  };

  return (
    <>
      <header className="bg-brand-blue text-white shadow-lg py-5 px-4">
        <div className="container mx-auto flex items-center justify-between max-w-7xl">
          <div className="flex flex-col">
            <div className="flex items-center space-x-3">
              <Logo className="h-12 w-auto" variant="white" />
              <div>
                <h1 className="text-2xl md:text-3xl font-bold">PV Planner PRO</h1>
                <p className="text-xs text-blue-200 mt-0.5">Analisi tecnico-economica fotovoltaica</p>
              </div>
            </div>
          </div>

          {user && (
            <div className="flex items-center gap-2 md:gap-3">
              <button
                onClick={() => setShowSupportModal(true)}
                className="px-4 py-2.5 text-sm font-medium text-white bg-brand-green border border-brand-green rounded-xl hover:bg-emerald-600 transition-all duration-200 shadow-sm"
              >
                💬 Supporto
              </button>
              <button
                onClick={() => setShowProfile(true)}
                className="px-4 py-2.5 text-sm font-medium text-white border border-blue-300 rounded-xl hover:bg-brand-blue-light transition-all duration-200"
              >
                👤 Profilo
              </button>
            </div>
          )}
        </div>
      </header>

      {user && profile && (
        <SupportRequestModal
          isOpen={showSupportModal}
          onClose={() => setShowSupportModal(false)}
          userEmail={user.email || ''}
          userName={profile.company_name || profile.full_name || 'Utente'}
        />
      )}

      {showProfile && <UserProfile onClose={() => setShowProfile(false)} />}
    </>
  );
};

export default Header;
