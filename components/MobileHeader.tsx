import React from 'react';
import Logo from './Logo';

interface MobileHeaderProps {
  user?: any;
  title?: string;
  onMenuClick?: () => void;
}

const MobileHeader: React.FC<MobileHeaderProps> = ({ user, title = 'PV Planner PRO', onMenuClick }) => {
  return (
    <>
      <header className="mobile-header">
        <button
          onClick={onMenuClick}
          className="flex items-center justify-center w-11 h-11 rounded-lg hover:bg-white/10 transition-colors"
          aria-label="Menu"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>

        <div className="flex items-center gap-2">
          <Logo className="h-8 w-auto" variant="white" />
          <h1 className="text-lg font-bold truncate max-w-[180px]">{title}</h1>
        </div>

        <div className="w-11" />
      </header>
    </>
  );
};

export default MobileHeader;
