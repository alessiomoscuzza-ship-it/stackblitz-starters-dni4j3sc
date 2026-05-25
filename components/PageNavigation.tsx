import React from 'react';

interface PageNavigationProps {
  currentPage: number;
  totalPages: number;
  onNext: () => void;
  onPrevious: () => void;
  onPageChange: (page: number) => void;
  pageLabels: string[];
  canProceed?: boolean;
}

const PageNavigation: React.FC<PageNavigationProps> = ({
  currentPage,
  totalPages,
  onNext,
  onPrevious,
  onPageChange,
  pageLabels,
  canProceed = true,
}) => {
  return (
    <div className="bg-white border-t border-gray-200 px-6 py-4">
      <div className="flex items-center justify-between mb-4">
        <button
          onClick={onPrevious}
          disabled={currentPage === 1}
          className={`px-4 py-2 rounded-lg font-medium transition-colors ${
            currentPage === 1
              ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
              : 'bg-gray-300 text-gray-700 hover:bg-gray-400'
          }`}
        >
          Indietro
        </button>

        <div className="flex items-center space-x-2">
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
            <button
              key={page}
              onClick={() => onPageChange(page)}
              className={`w-10 h-10 rounded-full font-medium transition-all ${
                page === currentPage
                  ? 'bg-brand-blue text-white scale-110'
                  : page < currentPage
                  ? 'bg-green-500 text-white hover:bg-green-600'
                  : 'bg-gray-200 text-gray-600 hover:bg-gray-300'
              }`}
              title={pageLabels[page - 1]}
            >
              {page}
            </button>
          ))}
        </div>

        {currentPage < totalPages && (
          <button
            onClick={onNext}
            disabled={!canProceed}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              !canProceed
                ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                : 'bg-brand-blue text-white hover:bg-opacity-90'
            }`}
          >
            Avanti
          </button>
        )}
        {currentPage === totalPages && (
          <div className="w-20"></div>
        )}
      </div>

      <div className="text-center">
        <p className="text-sm text-gray-600">
          Pagina {currentPage} di {totalPages}: <span className="font-medium">{pageLabels[currentPage - 1]}</span>
        </p>
      </div>
    </div>
  );
};

export default PageNavigation;
