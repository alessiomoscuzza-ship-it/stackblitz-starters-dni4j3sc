import React, { useState, useEffect } from 'react';
import { Quote } from '../../services/quotesService';
import type { DesignAssistData, SectionAData, SectionBData, SectionCData, SectionDResults, CableSegmentInput } from '../types';
import { runAllVerifications } from '../services/verificationService';
import { SectionA_Components } from './SectionA_Components';
import { SectionB_Cables } from './SectionB_Cables';
import { SectionC_Conditions } from './SectionC_Conditions';
import { SectionD_Results } from './SectionD_Results';

interface DesignAssistViewProps {
  quote: Quote;
  onClose: () => void;
}

export const DesignAssistView: React.FC<DesignAssistViewProps> = ({ quote, onClose }) => {
  const [data, setData] = useState<DesignAssistData>({
    sectionA: {
      modules: {
        make: '',
        model: '',
        Pmpp_W: 430,
        Vmpp_V: 41.2,
        Impp_A: 10.4,
        Voc_V: 49.5,
        Isc_A: 11.1,
        gamma_Vmp_perC: -0.32,
        gamma_Voc_perC: -0.33,
        quantity: 20,
      },
      inverters: [
        {
          id: 'inv_1',
          make: '',
          model: '',
          n_mppt: 2,
          inputs_per_mppt: 2,
          Vmp_min_V: 200,
          Vmp_max_V: 800,
          Vdc_max_V: 1000,
          Iin_max_A_per_mppt: 18,
          Pac_nom_W: 10000,
          hybrid: false,
        },
      ],
      batteries: [],
    },
    sectionB: {
      cable_segments: [],
    },
    sectionC: {
      site: {
        Tmin_C: -10,
        Tmax_C: 70,
      },
      dc_ac_ratio_target: 1.2,
      voc_margin_percent: 15,
    },
    sectionD: undefined,
  });

  const [activeSection, setActiveSection] = useState<'A' | 'B' | 'C' | 'D'>('A');
  const [loading, setLoading] = useState(false);

  const generateCableSegments = (sectionA: SectionAData): CableSegmentInput[] => {
    const segments: CableSegmentInput[] = [];
    let segmentId = 1;

    sectionA.inverters.forEach((inverter, invIdx) => {
      for (let mppt = 1; mppt <= inverter.n_mppt; mppt++) {
        segments.push({
          id: `cable_${segmentId++}`,
          name: `Campo FV MPPT${mppt} → Inverter ${invIdx + 1}`,
          from: `Campo FV MPPT${mppt}`,
          to: `Inverter ${invIdx + 1}`,
          length_m: 20,
          cable_type: 'FG16OR16',
          posing: 'canale',
          cables_in_conduit: 2,
        });
      }

      segments.push({
        id: `cable_${segmentId++}`,
        name: `Inverter ${invIdx + 1} → Quadro AC`,
        from: `Inverter ${invIdx + 1}`,
        to: 'Quadro AC',
        length_m: 15,
        cable_type: 'N1VV-K',
        posing: 'canale',
        cables_in_conduit: 1,
      });

      if (inverter.hybrid && sectionA.batteries.length > 0) {
        sectionA.batteries.forEach((battery, battIdx) => {
          if (battery.present && battery.coupling !== 'AC-coupled') {
            segments.push({
              id: `cable_${segmentId++}`,
              name: `Batteria ${battIdx + 1} (${battery.coupling}) → Inverter ${invIdx + 1}`,
              from: `Batteria ${battIdx + 1}`,
              to: `Inverter ${invIdx + 1}`,
              length_m: 5,
              cable_type: 'FG16OR16',
              posing: 'canale',
              cables_in_conduit: 2,
            });
          }
        });
      }
    });

    return segments;
  };

  const updateSectionA = (sectionA: SectionAData) => {
    const newCableSegments = generateCableSegments(sectionA);
    setData({
      ...data,
      sectionA,
      sectionB: { cable_segments: newCableSegments },
      sectionD: undefined
    });
  };

  const updateSectionB = (sectionB: SectionBData) => {
    setData({ ...data, sectionB, sectionD: undefined });
  };

  const updateSectionC = (sectionC: SectionCData) => {
    setData({ ...data, sectionC, sectionD: undefined });
  };

  const handleGenerateVerifications = () => {
    setLoading(true);
    try {
      const results = runAllVerifications(data.sectionA, data.sectionB, data.sectionC);
      setData({ ...data, sectionD: results });
      setActiveSection('D');
    } catch (error) {
      console.error('Errore generazione verifiche:', error);
      alert('Errore durante la generazione delle verifiche: ' + (error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const canGenerateVerifications = () => {
    return (
      data.sectionA.modules.quantity > 0 &&
      data.sectionA.modules.Pmpp_W > 0 &&
      data.sectionA.inverters.length > 0 &&
      data.sectionA.inverters[0].Pac_nom_W > 0
    );
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 overflow-y-auto">
      <div className="bg-white rounded-lg w-full max-w-7xl max-h-[90vh] flex flex-col">
        <div className="border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-800">
            Progettazione Assistita - {quote.title}
          </h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 text-2xl leading-none"
          >
            ×
          </button>
        </div>

        <div className="border-b border-gray-200 bg-gray-50">
          <div className="flex gap-1 px-6">
            <button
              onClick={() => setActiveSection('A')}
              className={`py-3 px-6 border-b-2 font-medium text-sm transition-colors ${
                activeSection === 'A'
                  ? 'border-blue-600 text-blue-600 bg-white'
                  : 'border-transparent text-gray-600 hover:text-gray-900'
              }`}
            >
              A – Componenti
            </button>
            <button
              onClick={() => setActiveSection('B')}
              className={`py-3 px-6 border-b-2 font-medium text-sm transition-colors ${
                activeSection === 'B'
                  ? 'border-blue-600 text-blue-600 bg-white'
                  : 'border-transparent text-gray-600 hover:text-gray-900'
              }`}
            >
              B – Cavi
            </button>
            <button
              onClick={() => setActiveSection('C')}
              className={`py-3 px-6 border-b-2 font-medium text-sm transition-colors ${
                activeSection === 'C'
                  ? 'border-blue-600 text-blue-600 bg-white'
                  : 'border-transparent text-gray-600 hover:text-gray-900'
              }`}
            >
              C – Condizioni
            </button>
            <button
              onClick={() => setActiveSection('D')}
              className={`py-3 px-6 border-b-2 font-medium text-sm transition-colors ${
                activeSection === 'D'
                  ? 'border-blue-600 text-blue-600 bg-white'
                  : 'border-transparent text-gray-600 hover:text-gray-900'
              }`}
              disabled={!data.sectionD}
            >
              D – Risultati
              {data.sectionD && (
                <span className="ml-2 inline-flex items-center justify-center w-5 h-5 text-xs font-bold text-white bg-green-500 rounded-full">
                  ✓
                </span>
              )}
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 bg-gray-50">
          {activeSection === 'A' && (
            <SectionA_Components data={data.sectionA} onChange={updateSectionA} />
          )}

          {activeSection === 'B' && (
            <SectionB_Cables data={data.sectionB} onChange={updateSectionB} />
          )}

          {activeSection === 'C' && (
            <SectionC_Conditions data={data.sectionC} onChange={updateSectionC} />
          )}

          {activeSection === 'D' && (
            <SectionD_Results results={data.sectionD || null} sectionA={data.sectionA} />
          )}
        </div>

        <div className="border-t border-gray-200 px-6 py-4 bg-white flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <button
              onClick={() => {
                const sections: Array<'A' | 'B' | 'C' | 'D'> = ['A', 'B', 'C', 'D'];
                const currentIndex = sections.indexOf(activeSection);
                if (currentIndex > 0) {
                  setActiveSection(sections[currentIndex - 1]);
                }
              }}
              disabled={activeSection === 'A'}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              ← Precedente
            </button>

            <button
              onClick={() => {
                const sections: Array<'A' | 'B' | 'C' | 'D'> = ['A', 'B', 'C', 'D'];
                const currentIndex = sections.indexOf(activeSection);
                if (currentIndex < sections.length - 1) {
                  if (currentIndex === 2 && !data.sectionD) {
                    return;
                  }
                  setActiveSection(sections[currentIndex + 1]);
                }
              }}
              disabled={activeSection === 'D' || (activeSection === 'C' && !data.sectionD)}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Successivo →
            </button>
          </div>

          <div className="flex items-center space-x-3">
            {activeSection !== 'D' && (
              <button
                onClick={handleGenerateVerifications}
                disabled={!canGenerateVerifications() || loading}
                className={`px-6 py-2 text-sm font-medium text-white rounded-md transition-colors ${
                  canGenerateVerifications() && !loading
                    ? 'bg-blue-600 hover:bg-blue-700'
                    : 'bg-gray-400 cursor-not-allowed'
                }`}
              >
                {loading ? (
                  <span className="flex items-center">
                    <svg
                      className="animate-spin -ml-1 mr-2 h-4 w-4 text-white"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      />
                    </svg>
                    Generazione...
                  </span>
                ) : (
                  '🔍 Genera Verifiche'
                )}
              </button>
            )}

            <button
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
            >
              Chiudi
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
