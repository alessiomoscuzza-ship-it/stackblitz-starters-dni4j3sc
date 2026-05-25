import React, { useState, useEffect, useRef } from 'react';
import { useReactToPrint } from 'react-to-print';
import type { InstallationItem } from './InstallationDetails';
import { authService, UserProfile } from '../services/authService';
import LoadingSpinner from './LoadingSpinner';

interface PrintableQuoteProps {
  customerName: string;
  quoteTitle: string;
  installationDetails: InstallationItem[];
  onClose: () => void;
}

const CATEGORIES = [
  'Moduli fotovoltaici',
  'Strutture di montaggio',
  'Inverter',
  'Ottimizzatori',
  'Batterie',
  'Quadri e protezioni',
  'Cablaggi e accessori',
  'Monitoraggio',
  'Manodopera e servizi',
  'Spese accessorie',
];

const PrintableQuote: React.FC<PrintableQuoteProps> = ({ customerName, quoteTitle, installationDetails, onClose }) => {
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const reportRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const loadUserProfile = async () => {
      try {
        const user = await authService.getCurrentUser();
        if (user) {
          const profile = await authService.getProfile(user.id);
          setUserProfile(profile);
        }
      } catch (error) {
        console.error('Error loading user profile:', error);
      } finally {
        setTimeout(() => setLoading(false), 800);
      }
    };

    loadUserProfile();
  }, []);

  const handlePrint = useReactToPrint({
    contentRef: reportRef,
    documentTitle: `Preventivo_${customerName.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}`,
    onBeforePrint: () => {
      console.log('Starting print...');
      return Promise.resolve();
    },
  });

  const formatCurrency = (value: number): string => {
    return new Intl.NumberFormat('it-IT', {
      style: 'currency',
      currency: 'EUR',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  };

  const calculateCategoryTotal = (category: string): number => {
    return installationDetails
      .filter((item) => item.category === category)
      .reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
  };

  const calculateGrandTotal = (): number => {
    return installationDetails.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
  };

  const groupedItems = installationDetails.reduce((acc, item) => {
    if (!acc[item.category]) acc[item.category] = [];
    acc[item.category].push(item);
    return acc;
  }, {} as Record<string, InstallationItem[]>);

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white p-8 rounded-lg">
          <LoadingSpinner />
          <p className="text-center mt-4 text-gray-600">Caricamento preventivo...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <style>{`
        .no-page-break {
          page-break-inside: avoid;
          break-inside: avoid;
        }

        @media print {
          @page {
            size: A4 portrait;
            margin: 1cm;
          }

          body {
            margin: 0;
            padding: 0;
            background: white !important;
            background-image: none !important;
          }

          * {
            background: white !important;
          }

          .print-hide {
            display: none !important;
          }

          .print-area {
            width: 100% !important;
            max-width: 100% !important;
            margin: 0 !important;
            padding: 0.5cm !important;
          }

          .fixed {
            position: static !important;
          }

          .shadow-xl {
            box-shadow: none !important;
          }

          .rounded-lg {
            border-radius: 0 !important;
          }

          .bg-black {
            background-color: white !important;
          }

          table {
            page-break-inside: auto;
          }

          tr {
            page-break-inside: avoid;
            page-break-after: auto;
          }

          thead {
            display: table-header-group;
          }

          tfoot {
            display: table-footer-group;
          }
        }
      `}</style>
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 overflow-auto p-4">
        <div className="bg-white rounded-lg shadow-xl max-w-5xl w-full max-h-[90vh] overflow-auto">
          <div className="sticky top-0 bg-white border-b border-gray-200 p-4 flex justify-between items-center z-10 print-hide">
            <h2 className="text-xl font-bold text-gray-800">Anteprima Preventivo</h2>
            <div className="flex space-x-3">
              <button
                onClick={handlePrint}
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
              >
                Stampa / Salva PDF
              </button>
              <button
                onClick={onClose}
                className="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors"
              >
                Chiudi
              </button>
            </div>
          </div>

          <div ref={reportRef} className="bg-white print-area" style={{ fontFamily: 'Arial, sans-serif', padding: '1.5cm 1cm' }}>
            <div className="mb-3 pb-2" style={{ borderBottom: '2px solid #1e40af' }}>
              <div className="flex justify-between items-start">
                <div>
                  <h1 className="text-2xl font-bold mb-1" style={{ color: '#1e40af' }}>PREVENTIVO IMPIANTO FOTOVOLTAICO</h1>
                  <p className="text-base text-gray-700 mb-1">Cliente: <span className="font-semibold">{customerName}</span></p>
                  <p className="text-sm text-gray-600">{quoteTitle}</p>
                </div>
                {userProfile && (
                  <div className="text-right text-sm text-gray-600">
                    <p className="font-semibold" style={{ color: '#1e40af' }}>{userProfile.company_name || userProfile.full_name}</p>
                    {userProfile.phone && <p>Tel: {userProfile.phone}</p>}
                    {userProfile.email && <p>Email: {userProfile.email}</p>}
                    {userProfile.vat_number && <p>P.IVA: {userProfile.vat_number}</p>}
                  </div>
                )}
              </div>
              <p className="text-xs text-gray-500 mt-2">Data: {new Date().toLocaleDateString('it-IT')}</p>
            </div>

            {CATEGORIES.map((category) => {
              const items = groupedItems[category] || [];
              if (items.length === 0) return null;

              const categoryTotal = calculateCategoryTotal(category);

              return (
                <div key={category} className="mb-2 no-page-break">
                  <h2 className="text-base font-bold p-2" style={{ color: '#1e40af', backgroundColor: '#f5f5f5', borderBottom: '2px solid #1e40af' }}>
                    {category}
                  </h2>
                  <table className="w-full border-collapse border border-gray-300">
                    <thead>
                      <tr style={{ backgroundColor: '#f5f5f5' }}>
                        <th className="border border-gray-300 p-1 text-left text-xs">Descrizione</th>
                        <th className="border border-gray-300 p-1 text-center text-xs w-16">Q.tà</th>
                        <th className="border border-gray-300 p-1 text-center text-xs w-20">Unità</th>
                        <th className="border border-gray-300 p-1 text-right text-xs w-28">Prezzo Unit.</th>
                        <th className="border border-gray-300 p-1 text-right text-xs w-28">Totale</th>
                      </tr>
                    </thead>
                    <tbody>
                      {items.map((item) => (
                        <tr key={item.id}>
                          <td className="border border-gray-300 p-1 text-xs">
                            {item.description}
                            {item.power && category === 'Moduli fotovoltaici' && (
                              <span className="text-gray-500 text-xs ml-2">({item.power} Wp)</span>
                            )}
                            {item.power && category === 'Inverter' && (
                              <span className="text-gray-500 text-xs ml-2">({item.power} kW)</span>
                            )}
                            {item.power && category === 'Batterie' && (
                              <span className="text-gray-500 text-xs ml-2">({item.power} kWh)</span>
                            )}
                            {item.power && category === 'Strutture di montaggio' && (
                              <span className="text-gray-500 text-xs ml-2">(Materiale: {item.power})</span>
                            )}
                          </td>
                          <td className="border border-gray-300 p-1 text-center text-xs">{item.quantity}</td>
                          <td className="border border-gray-300 p-1 text-center text-xs">{item.unit}</td>
                          <td className="border border-gray-300 p-1 text-right text-xs">{formatCurrency(item.unitPrice)}</td>
                          <td className="border border-gray-300 p-1 text-right text-xs font-semibold">
                            {formatCurrency(item.quantity * item.unitPrice)}
                          </td>
                        </tr>
                      ))}
                      <tr className="font-semibold" style={{ backgroundColor: '#f5f5f5' }}>
                        <td colSpan={4} className="border border-gray-300 p-1 text-right text-xs">
                          Subtotale {category}:
                        </td>
                        <td className="border border-gray-300 p-1 text-right text-xs font-bold" style={{ color: '#1e40af' }}>
                          {formatCurrency(categoryTotal)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              );
            })}

            <div className="mt-8 pt-6 border-t-2 border-brand-blue">
              <div className="flex justify-end">
                <div className="w-80 bg-gradient-to-r from-blue-50 to-blue-100 border-2 border-brand-blue rounded-lg p-4">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-xl font-bold text-gray-800">TOTALE COMPLESSIVO:</span>
                    <span className="text-2xl font-bold text-brand-blue">{formatCurrency(calculateGrandTotal())}</span>
                  </div>
                  <p className="text-xs text-gray-600 text-right">IVA esclusa</p>
                </div>
              </div>
            </div>

            <div className="mt-8 p-4 bg-yellow-50 border border-yellow-200 rounded text-sm text-gray-700">
              <p className="font-semibold mb-2">Note:</p>
              <ul className="list-disc ml-5 space-y-1">
                <li>Il presente preventivo è valido per 30 giorni dalla data di emissione</li>
                <li>I prezzi si intendono IVA esclusa</li>
                <li>L'installazione sarà effettuata secondo le normative vigenti</li>
                <li>Sono incluse tutte le pratiche amministrative necessarie</li>
              </ul>
            </div>

            <div className="mt-8 text-center text-xs text-gray-500">
              <p>Preventivo generato da PV Planner PRO - {new Date().toLocaleDateString('it-IT')}</p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default PrintableQuote;
