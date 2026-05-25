import React, { useState, useEffect } from 'react';

const MobileViewToggle: React.FC = () => {
  const [forceMobile, setForceMobile] = useState(() => {
    return localStorage.getItem('forceMobileView') === 'true';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (forceMobile) {
      root.style.maxWidth = '414px';
      root.style.margin = '0 auto';
      root.style.boxShadow = '0 0 30px rgba(0,0,0,0.3)';
      localStorage.setItem('forceMobileView', 'true');
    } else {
      root.style.maxWidth = '';
      root.style.margin = '';
      root.style.boxShadow = '';
      localStorage.removeItem('forceMobileView');
    }
  }, [forceMobile]);

  if (window.innerWidth <= 768) {
    return null;
  }

  return (
    <div className="fixed bottom-4 left-4 z-[9999]">
      <button
        onClick={() => setForceMobile(!forceMobile)}
        className="bg-white border-2 border-gray-300 rounded-full p-3 shadow-lg hover:shadow-xl transition-all flex items-center gap-2 text-sm font-medium"
        title={forceMobile ? 'Visualizza Desktop' : 'Visualizza Mobile'}
      >
        {forceMobile ? (
          <>
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
              />
            </svg>
            <span className="hidden md:inline">Desktop</span>
          </>
        ) : (
          <>
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z"
              />
            </svg>
            <span className="hidden md:inline">Mobile</span>
          </>
        )}
      </button>
    </div>
  );
};

export default MobileViewToggle;
