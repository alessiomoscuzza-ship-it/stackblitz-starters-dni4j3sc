import React from 'react';

interface LoadingSpinnerProps {
  message?: string;
  progress?: number;
}

const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({ message = 'Caricamento...', progress }) => {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-8 max-w-sm w-full shadow-2xl">
        <div className="flex flex-col items-center">
          <div className="relative w-20 h-20 mb-6">
            <div className="absolute inset-0 border-4 border-gray-200 rounded-full"></div>
            <div className="absolute inset-0 border-4 border-brand-blue border-t-transparent rounded-full animate-spin"></div>
            <div className="absolute inset-2 border-4 border-brand-yellow border-t-transparent rounded-full animate-spin" style={{ animationDirection: 'reverse', animationDuration: '1.5s' }}></div>
          </div>

          <h3 className="text-xl font-bold text-gray-800 mb-2">{message}</h3>

          {typeof progress === 'number' && (
            <div className="w-full mt-4">
              <div className="bg-gray-200 rounded-full h-2 overflow-hidden">
                <div
                  className="bg-gradient-to-r from-brand-blue to-brand-green h-full transition-all duration-300 ease-out"
                  style={{ width: `${progress}%` }}
                ></div>
              </div>
              <p className="text-sm text-gray-600 text-center mt-2">{progress}%</p>
            </div>
          )}

          <p className="text-sm text-gray-500 mt-4 text-center">
            Attendere prego...
          </p>
        </div>
      </div>
    </div>
  );
};

export default LoadingSpinner;
