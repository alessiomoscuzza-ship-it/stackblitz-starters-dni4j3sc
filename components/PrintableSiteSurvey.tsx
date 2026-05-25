import React, { useRef } from 'react';
import { useReactToPrint } from 'react-to-print';
import { SiteSurvey } from '../services/siteSurveyService';
import { Customer } from '../services/customersService';

interface PrintableSiteSurveyProps {
  survey: SiteSurvey;
  customer: Customer;
  onClose?: () => void;
}

const PrintableSiteSurvey: React.FC<PrintableSiteSurveyProps> = ({ survey, customer, onClose }) => {
  const reportRef = useRef<HTMLDivElement>(null);

  const handlePrint = useReactToPrint({
    contentRef: reportRef,
    documentTitle: `Sopralluogo_${customer.name.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}`,
    onBeforePrint: () => {
      console.log('Starting print...');
      return Promise.resolve();
    },
  });

  const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
    <div className="mb-6 break-inside-avoid">
      <h3 className="text-base font-bold text-gray-800 mb-3 pb-2 border-b-2 border-brand-blue">
        {title}
      </h3>
      <div className="space-y-2">{children}</div>
    </div>
  );

  const Field: React.FC<{ label: string; value: any; unit?: string }> = ({ label, value, unit }) => {
    const hasValue = value !== null && value !== undefined && value !== '';
    return (
      <div className="flex items-start py-1 text-sm">
        <span className="font-medium text-gray-700 w-56 flex-shrink-0">
          {label}:
        </span>
        <div className="flex-1 border-b border-dotted border-gray-400 mx-2 min-h-[24px] px-1">
          {hasValue && <span className="text-gray-900">{value}{unit && ` ${unit}`}</span>}
        </div>
      </div>
    );
  };

  const CheckField: React.FC<{ label: string; checked: boolean | null }> = ({ label, checked }) => (
    <div className="flex items-center py-1 text-sm">
      <span className="font-medium text-gray-700 w-56 flex-shrink-0">
        {label}:
      </span>
      <div className="flex items-center space-x-6 ml-2">
        <label className="flex items-center space-x-2">
          <span className="w-4 h-4 border-2 border-gray-700 inline-flex items-center justify-center" style={{ backgroundColor: 'white' }}>
            {checked === true && <span className="text-gray-900 font-bold text-xs">✓</span>}
          </span>
          <span>Sì</span>
        </label>
        <label className="flex items-center space-x-2">
          <span className="w-4 h-4 border-2 border-gray-700 inline-flex items-center justify-center" style={{ backgroundColor: 'white' }}>
            {checked === false && <span className="text-gray-900 font-bold text-xs">✓</span>}
          </span>
          <span>No</span>
        </label>
      </div>
    </div>
  );

  const TextArea: React.FC<{ label: string; value: any }> = ({ label, value }) => {
    const hasValue = value !== null && value !== undefined && value !== '';
    return (
      <div className="py-1 text-sm">
        <span className="font-medium text-gray-700 block mb-1">{label}:</span>
        <div className="border border-gray-300 rounded p-2 min-h-[60px] bg-gray-50">
          {hasValue && <span className="text-gray-900 text-xs whitespace-pre-wrap">{value}</span>}
        </div>
      </div>
    );
  };

  const content = (
    <div className="bg-white p-8 max-w-[210mm] mx-auto text-xs" style={{ fontFamily: 'Arial, sans-serif' }}>
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold text-gray-800 mb-4">
          Sopralluogo Tecnico Fotovoltaico
        </h1>
        <div className="text-sm text-gray-600 space-y-1 border-t border-b border-gray-300 py-3">
          <p><strong>Cliente:</strong> {customer.name}</p>
          {customer.email && <p><strong>Email:</strong> {customer.email}</p>}
          {customer.phone && <p><strong>Telefono:</strong> {customer.phone}</p>}
          {customer.address && <p><strong>Indirizzo:</strong> {customer.address}</p>}
          {customer.city && (
            <p><strong>Località:</strong> {customer.zip_code} {customer.city}{customer.province && ` (${customer.province})`}</p>
          )}
        </div>
      </div>

      <Section title="Dati Generali">
        <Field label="Data sopralluogo" value={survey.survey_date ? new Date(survey.survey_date).toLocaleDateString('it-IT') : ''} />
        <Field label="Tecnico" value={survey.technician_name} />
        <Field label="Indirizzo impianto" value={survey.site_address} />
        <div className="grid grid-cols-2 gap-4">
          <Field label="Latitudine GPS" value={survey.gps_latitude} />
          <Field label="Longitudine GPS" value={survey.gps_longitude} />
        </div>
      </Section>

      <Section title="Accesso e Logistica">
        <Field label="Accessibilità mezzi" value={survey.vehicle_access} />
        <Field label="Distanza parcheggio - sito" value={survey.distance_panel_to_ground} unit="m" />
        <CheckField label="Necessario ponteggio o piattaforma" checked={survey.scaffolding_needed} />
        <TextArea label="Note logistiche" value={survey.cable_obstacles} />
      </Section>

      <Section title="Caratteristiche Copertura">
        <Field label="Tipo di copertura" value={survey.roof_type} />
        <Field label="Inclinazione tetto" value={survey.roof_slope} unit="°" />
        <Field label="Orientamento (Azimut)" value={survey.azimuth} unit="°" />
        <Field label="Stato della copertura" value={survey.roof_condition} />
        <Field label="Area utile disponibile" value={survey.usable_area_sqm} unit="m²" />
        <TextArea label="Ostacoli e ombreggiamenti" value={survey.obstacles} />
        <CheckField label="Ombreggiamenti significativi rilevati" checked={survey.optimizers_needed} />
        <CheckField label="Necessaria verifica statica" checked={survey.load_capacity_critical} />
      </Section>

      <Section title="Impianto Elettrico Esistente">
        <Field label="Tipo fornitura" value={survey.supply_type} />
        <Field label="Potenza contrattuale" value={survey.available_power_kw} unit="kW" />
        <Field label="Posizione quadro elettrico" value={survey.inverter_position} />
        <Field label="Distanza quadro - tetto" value={survey.cable_lengths} unit="m" />
        <CheckField label="Spazio disponibile in quadro" checked={survey.panel_space_for_spd} />
        <CheckField label="Impianto di terra presente e conforme" checked={survey.grounding_present} />
        {survey.grounding_present && (
          <Field label="Resistenza di terra misurata" value={survey.grounding_value} unit="Ω" />
        )}
        <TextArea label="Percorso cavi DC e AC" value={survey.cable_route} />
        <CheckField label="Contatore accessibile" checked={survey.meter_room_accessible} />
      </Section>

      <Section title="Sistema Fotovoltaico Proposto">
        <Field label="Potenza impianto stimata" value={survey.preliminary_config} />
        <CheckField label="Ottimizzatori necessari" checked={survey.optimizers_needed} />
        {survey.optimizers_needed && (
          <TextArea label="Motivazione ottimizzatori" value={survey.optimizers_reason} />
        )}
      </Section>

      <Section title="Sistema di Accumulo">
        <CheckField label="Cliente interessato a batteria" checked={survey.battery_space_suitable} />
        {survey.battery_space_suitable && (
          <Field label="Posizione proposta batteria" value={survey.special_loads} />
        )}
      </Section>

      <Section title="Documentazione e Vincoli">
        <CheckField label="Bolletta elettrica acquisita" checked={survey.bill_acquired} />
        <CheckField label="Presenza vincoli paesaggistici o condominiali" checked={survey.constraints_critical} />
        {survey.constraints_critical && (
          <TextArea label="Dettagli vincoli" value={survey.constraints} />
        )}
      </Section>

      <Section title="Note Finali">
        <TextArea label="Preferenze estetiche cliente" value={survey.aesthetic_preferences} />
        <Field label="Tempistiche desiderate" value={survey.work_date} />
        <TextArea label="Note generali" value={survey.general_notes} />
      </Section>

      <div className="mt-12 pt-6 border-t-2 border-gray-400">
        <div className="grid grid-cols-2 gap-12">
          <div>
            <p className="font-semibold text-gray-700 mb-4 text-sm">Firma Tecnico:</p>
            <div className="border-b-2 border-gray-500 h-20 flex items-end pb-2">
              {survey.technician_name && (
                <p className="text-xs text-gray-600">{survey.technician_name}</p>
              )}
            </div>
          </div>
          <div>
            <p className="font-semibold text-gray-700 mb-4 text-sm">Firma Cliente:</p>
            <div className="border-b-2 border-gray-500 h-20 flex items-end pb-2">
              <p className="text-xs text-gray-600">{customer.name}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-6 pt-3 text-xs text-gray-500 text-center" style={{ borderTop: '1px solid #ccc' }}>
        <p>Documento generato il {new Date().toLocaleString('it-IT')}</p>
        <p className="mt-1 font-medium" style={{ color: '#1e40af' }}>PV Planner Pro</p>
      </div>
    </div>
  );

  if (!onClose) {
    return content;
  }

  return (
    <>
      <style>{`
        .break-inside-avoid {
          page-break-inside: avoid;
          break-inside: avoid;
        }

        @media print {
          @page {
            size: A4 portrait;
            margin: 1.5cm;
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
        }
      `}</style>
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 overflow-auto p-2 sm:p-4">
        <div className="bg-white rounded-lg shadow-xl max-w-5xl w-full max-h-[95vh] sm:max-h-[90vh] overflow-auto">
          <div className="sticky top-0 bg-white border-b border-gray-200 p-3 sm:p-4 z-10 print-hide">
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
              <h2 className="text-lg sm:text-xl font-bold text-gray-800">Anteprima Sopralluogo</h2>
              <div className="flex gap-2 sm:gap-3">
                <button
                  onClick={handlePrint}
                  className="flex-1 sm:flex-none px-3 sm:px-4 py-2 bg-green-600 text-white text-sm rounded-lg hover:bg-green-700 transition-colors"
                >
                  Stampa / Salva PDF
                </button>
                <button
                  onClick={onClose}
                  className="flex-1 sm:flex-none px-3 sm:px-4 py-2 bg-gray-500 text-white text-sm rounded-lg hover:bg-gray-600 transition-colors"
                >
                  Chiudi
                </button>
              </div>
            </div>
          </div>

          <div ref={reportRef}>
            {content}
          </div>
        </div>
      </div>
    </>
  );
};

export default PrintableSiteSurvey;
