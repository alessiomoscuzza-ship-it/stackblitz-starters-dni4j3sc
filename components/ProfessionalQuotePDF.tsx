import React, { useState, useEffect, useRef } from 'react';
import type { InstallationItem, SiteSummary, TermsClause } from '../types';
import { authService, UserProfile } from '../services/authService';
import { Quote } from '../services/quotesService';
import { customersService, Customer } from '../services/customersService';
import { generateAndSavePDF, captureAnalysisHTML } from '../services/pdfGenerationService';
import { useDeviceLayout } from '../hooks/useDeviceLayout';
import LoadingSpinner from './LoadingSpinner';
import { useReactToPrint } from 'react-to-print';

interface ProfessionalQuotePDFProps {
  quote: Quote;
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

// Design System Colors
const COLORS = {
  primary: '#0A3A60',
  secondary: '#1F7A8C',
  success: '#1B9E77',
  warning: '#C98C00',
  textDark: '#1a202c',
  textMedium: '#4a5568',
  textLight: '#718096',
  bgLight: '#f7fafc',
  bgMedium: '#edf2f7',
  border: '#e2e8f0',
};

const ProfessionalQuotePDF: React.FC<ProfessionalQuotePDFProps> = ({ quote, onClose }) => {
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [loading, setLoading] = useState(true);
  const reportRef = useRef<HTMLDivElement>(null);
  const { isMobile } = useDeviceLayout();
  const [pdfGenerated, setPdfGenerated] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      try {
        const user = await authService.getCurrentUser();
        if (user) {
          const profile = await authService.getProfile(user.id);
          setUserProfile(profile);
        }
        if (quote.customer_id) {
          const customerData = await customersService.getById(quote.customer_id);
          setCustomer(customerData);
        }
      } catch (error) {
        console.error('Error loading data:', error);
      } finally {
        setTimeout(() => setLoading(false), 800);
      }
    };

    loadData();
  }, [quote.customer_id]);

  // Genera PDF automaticamente su desktop quando il preventivo è caricato
  useEffect(() => {
    const generatePDF = async () => {
      if (!isMobile && reportRef.current && !loading && !pdfGenerated && quote.id && quote.customer_id) {
        try {
          // Aspetta che il rendering sia completo
          await new Promise(resolve => setTimeout(resolve, 1000));

          const htmlContent = captureAnalysisHTML(reportRef.current);
          await generateAndSavePDF({
            type: 'quote',
            customerId: quote.customer_id,
            quoteId: quote.id,
            htmlContent,
          });
          setPdfGenerated(true);
          console.log('PDF preventivo generato e salvato');
        } catch (error) {
          console.error('Errore generazione PDF preventivo:', error);
        }
      }
    };

    generatePDF();
  }, [loading, pdfGenerated, isMobile, quote.id, quote.customer_id]);

  const formatCurrency = (value: number): string => {
    return new Intl.NumberFormat('it-IT', {
      style: 'currency',
      currency: 'EUR',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  };

  const formatNumber = (value: number): string => {
    return new Intl.NumberFormat('it-IT', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  };

  const formatDate = (dateString: string | undefined): string => {
    if (!dateString) return new Date().toLocaleDateString('it-IT');
    return new Date(dateString).toLocaleDateString('it-IT');
  };

  const calculateLineTotal = (item: InstallationItem): number => {
    if (item.isSection) return 0;
    const baseTotal = item.quantity * item.unitPrice;
    const discount = (item.lineDiscount || 0) / 100;
    return baseTotal * (1 - discount);
  };

  const calculateCategoryTotal = (category: string): number => {
    return (quote.installation_details || [])
      .filter((item) => item.category === category && !item.isSection)
      .reduce((sum, item) => sum + calculateLineTotal(item), 0);
  };

  const calculateTotalBeforeGlobalDiscount = (): number => {
    return (quote.installation_details || [])
      .filter((item) => !item.isSection)
      .reduce((sum, item) => sum + calculateLineTotal(item), 0);
  };

  const calculateGlobalDiscountAmount = (): number => {
    const totalBeforeDiscount = calculateTotalBeforeGlobalDiscount();
    if (quote.global_discount_type === 'percentage') {
      return (totalBeforeDiscount * (quote.global_discount_value || 0)) / 100;
    }
    return quote.global_discount_value || 0;
  };

  const groupedItems = (quote.installation_details || []).reduce((acc, item) => {
    if (!acc[item.category]) acc[item.category] = [];
    acc[item.category].push(item);
    return acc;
  }, {} as Record<string, InstallationItem[]>);

  const replaceVariables = (text: string): string => {
    return text
      .replace(/{validity_days}/g, String(quote.validity_days || 30))
      .replace(/{company_name}/g, userProfile?.company_name || userProfile?.full_name || '');
  };

  const handlePrint = useReactToPrint({
    contentRef: reportRef,
    documentTitle: `${quote.quote_number || 'preventivo'}_${quote.customer_name.replace(/\s+/g, '_')}`,
    onBeforePrint: () => {
      console.log('Starting print...');
      return Promise.resolve();
    },
  });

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
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 overflow-auto p-4">
      <style>{`
        @media print {
          @page { margin: 20mm 15mm; }
          body { margin: 0; padding: 0; }
        }
      `}</style>
      <div className="bg-white rounded-lg shadow-xl max-w-5xl w-full max-h-[90vh] overflow-auto">
        <div className="sticky top-0 bg-white border-b border-gray-200 p-4 flex justify-between items-center z-10">
          <h2 className="text-xl font-bold text-gray-800">Anteprima Preventivo Professionale</h2>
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

        <div ref={reportRef} className="bg-white" style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif', fontSize: '11pt', lineHeight: '1.6', color: COLORS.textDark, backgroundColor: '#ffffff', padding: '20mm 15mm' }}>

          {/* COPERTINA */}
          <div>
            {/* Header con logo e dati azienda - Compatto */}
            <div className="flex justify-between items-start mb-6" style={{ borderBottom: `2px solid ${COLORS.primary}`, paddingBottom: '12px' }}>
              <div className="flex items-start space-x-3">
                {userProfile?.logo_url && (quote.show_company_logo ?? true) && (
                  <img
                    src={userProfile.logo_url}
                    alt="Logo"
                    style={{ height: '45px', width: 'auto', objectFit: 'contain' }}
                  />
                )}
                <div style={{ fontSize: '8.5pt', lineHeight: '1.4', color: COLORS.textMedium }}>
                  <p style={{ fontWeight: 700, fontSize: '10pt', color: COLORS.primary, marginBottom: '4px' }}>
                    {userProfile?.company_name || userProfile?.full_name}
                  </p>
                  {userProfile?.address && <p style={{ margin: '0' }}>{userProfile.address}</p>}
                  {userProfile?.city && userProfile?.zip_code && (
                    <p style={{ margin: '0' }}>{userProfile.zip_code} {userProfile.city}</p>
                  )}
                  {(userProfile?.phone || userProfile?.email) && (
                    <p style={{ margin: '0' }}>
                      {userProfile?.phone && `Tel: ${userProfile.phone}`}
                      {userProfile?.email && userProfile?.phone && ' | '}
                      {userProfile?.email && `Email: ${userProfile.email}`}
                    </p>
                  )}
                  {userProfile?.website && <p style={{ margin: '0' }}>Web: {userProfile.website}</p>}
                  {userProfile?.vat_number && <p style={{ margin: '0' }}>P.IVA: {userProfile.vat_number}</p>}
                </div>
              </div>

              <div style={{ textAlign: 'right', flexShrink: 0, marginLeft: '20px' }}>
                <h1 style={{ fontSize: '14pt', fontWeight: 700, color: COLORS.primary, marginBottom: '6px', lineHeight: '1.2', margin: '0 0 6px 0' }}>
                  PREVENTIVO<br/>IMPIANTO FOTOVOLTAICO
                </h1>
                {quote.quote_number && (
                  <p style={{ fontSize: '9.5pt', fontWeight: 600, color: COLORS.textMedium, margin: '0 0 3px 0' }}>
                    N° {quote.quote_number}
                  </p>
                )}
                <p style={{ fontSize: '8.5pt', color: COLORS.textLight, margin: '0' }}>
                  Data: <strong>{formatDate(quote.issue_date)}</strong>
                </p>
                {quote.expiry_date && (
                  <p style={{ fontSize: '8.5pt', color: COLORS.textLight, margin: '0' }}>
                    Validità: <strong>{formatDate(quote.expiry_date)}</strong>
                  </p>
                )}
              </div>
            </div>

            {/* Box Cliente - Compatto */}
            <div style={{ backgroundColor: COLORS.bgLight, border: `1px solid ${COLORS.border}`, borderRadius: '6px', padding: '12px', marginBottom: '20px' }}>
              <h3 style={{ fontSize: '10pt', fontWeight: 700, color: COLORS.primary, marginBottom: '8px', margin: '0 0 8px 0' }}>DATI CLIENTE</h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '9pt' }}>
                <div>
                  <span style={{ color: COLORS.textLight }}>Nome/Ragione Sociale:</span>{' '}
                  <strong>{customer?.name || quote.customer_name}</strong>
                </div>
                {customer?.email && (
                  <div>
                    <span style={{ color: COLORS.textLight }}>Email:</span>{' '}
                    <strong>{customer.email}</strong>
                  </div>
                )}
                {customer?.phone && (
                  <div>
                    <span style={{ color: COLORS.textLight }}>Telefono:</span>{' '}
                    <strong>{customer.phone}</strong>
                  </div>
                )}
                {customer?.vat_number && (
                  <div>
                    <span style={{ color: COLORS.textLight }}>P.IVA/CF:</span>{' '}
                    <strong>{customer.vat_number}</strong>
                  </div>
                )}
                {customer?.address && (
                  <div style={{ gridColumn: '1 / -1' }}>
                    <span style={{ color: COLORS.textLight }}>Indirizzo:</span>{' '}
                    <strong>
                      {customer.address}
                      {customer.city && `, ${customer.postal_code || ''} ${customer.city}`}
                    </strong>
                  </div>
                )}
              </div>
            </div>

            {/* Executive Summary - mostrato solo se presente */}
            {quote.executive_summary && (
              <div style={{ marginBottom: '24px' }}>
                <h2 style={{ fontSize: '12pt', fontWeight: 700, color: COLORS.primary, marginBottom: '10px', borderBottom: `2px solid ${COLORS.secondary}`, paddingBottom: '4px', margin: '0 0 10px 0' }}>
                  Proposta Commerciale
                </h2>
                <div style={{ fontSize: '9.5pt', lineHeight: '1.5', color: COLORS.textMedium, whiteSpace: 'pre-wrap' }}>
                  {quote.executive_summary}
                </div>
              </div>
            )}

            {/* Riepilogo Impianto - rimosso */}

          </div>

          {/* COMPUTO ECONOMICO v2.0 - Professional White Tables */}
          <div style={{ paddingTop: '20px', pageBreakBefore: 'always' }}>
            <h2 style={{ fontSize: '12pt', fontWeight: 700, color: COLORS.primary, marginBottom: '14px', borderBottom: `2px solid ${COLORS.secondary}`, paddingBottom: '4px', margin: '0 0 14px 0' }}>
              Computo Economico
            </h2>

            {CATEGORIES.map((category, catIndex) => {
              const items = groupedItems[category] || [];
              if (items.length === 0) return null;

              const categoryTotal = calculateCategoryTotal(category);

              return (
                <div key={category} style={{ marginBottom: '16px', breakInside: 'avoid', pageBreakInside: 'avoid' }}>
                  <h3 style={{ fontSize: '9pt', fontWeight: 700, color: COLORS.textDark, backgroundColor: '#f0f0f0', padding: '8px 10px', borderBottom: `2px solid ${COLORS.border}`, margin: 0 }}>
                    {category}
                  </h3>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '8.5pt', border: `1px solid #d0d0d0`, backgroundColor: 'white' }}>
                    <thead>
                      <tr style={{ backgroundColor: 'white', fontWeight: 600, borderBottom: `1px solid #d0d0d0` }}>
                        <th style={{ border: `1px solid #d0d0d0`, padding: '8px', textAlign: 'left', width: '8%', color: '#333', backgroundColor: 'white' }}>Cod.</th>
                        <th style={{ border: `1px solid #d0d0d0`, padding: '8px', textAlign: 'left', color: '#333', backgroundColor: 'white' }}>Descrizione</th>
                        <th style={{ border: `1px solid #d0d0d0`, padding: '8px', textAlign: 'center', width: '7%', color: '#333', backgroundColor: 'white' }}>Q.tà</th>
                        <th style={{ border: `1px solid #d0d0d0`, padding: '8px', textAlign: 'center', width: '7%', color: '#333', backgroundColor: 'white' }}>U.M.</th>
                        <th style={{ border: `1px solid #d0d0d0`, padding: '8px', textAlign: 'right', width: '11%', color: '#333', backgroundColor: 'white' }}>P.Unit.</th>
                        <th style={{ border: `1px solid #d0d0d0`, padding: '8px', textAlign: 'center', width: '6%', color: '#333', backgroundColor: 'white' }}>Sc%</th>
                        <th style={{ border: `1px solid #d0d0d0`, padding: '8px', textAlign: 'right', width: '13%', color: '#333', backgroundColor: 'white' }}>Totale</th>
                      </tr>
                    </thead>
                    <tbody>
                      {items.map((item, itemIndex) =>
                        item.isSection ? (
                          <tr key={item.id} style={{ backgroundColor: '#f8f9fa' }}>
                            <td colSpan={7} style={{ border: `1px solid #d0d0d0`, padding: '8px', fontWeight: 700, color: '#333', backgroundColor: '#f8f9fa' }}>
                              {item.description}
                            </td>
                          </tr>
                        ) : (
                          <tr key={item.id} style={{ backgroundColor: 'white' }}>
                            <td style={{ border: `1px solid #d0d0d0`, padding: '8px', color: '#555', backgroundColor: 'white' }}>{item.sku || '-'}</td>
                            <td style={{ border: `1px solid #d0d0d0`, padding: '8px', backgroundColor: 'white' }}>
                              <div style={{ color: '#333' }}>{item.description}</div>
                              {item.lineNotes && (
                                <div style={{ fontSize: '7.5pt', color: '#888', fontStyle: 'italic', marginTop: '2px' }}>
                                  {item.lineNotes}
                                </div>
                              )}
                            </td>
                            <td style={{ border: `1px solid #d0d0d0`, padding: '8px', textAlign: 'center', color: '#555', backgroundColor: 'white' }}>
                              {item.quantity}
                            </td>
                            <td style={{ border: `1px solid #d0d0d0`, padding: '8px', textAlign: 'center', color: '#555', backgroundColor: 'white' }}>
                              {item.unit}
                            </td>
                            <td style={{ border: `1px solid #d0d0d0`, padding: '8px', textAlign: 'right', color: '#555', backgroundColor: 'white' }}>
                              {formatCurrency(item.unitPrice)}
                            </td>
                            <td style={{ border: `1px solid #d0d0d0`, padding: '8px', textAlign: 'center', color: '#555', backgroundColor: 'white' }}>
                              {item.lineDiscount || 0}%
                            </td>
                            <td style={{ border: `1px solid #d0d0d0`, padding: '8px', textAlign: 'right', fontWeight: 600, color: '#000', backgroundColor: 'white' }}>
                              {formatCurrency(calculateLineTotal(item))}
                            </td>
                          </tr>
                        )
                      )}
                      <tr style={{ backgroundColor: 'white', fontWeight: 700, borderTop: `1px solid #d0d0d0` }}>
                        <td colSpan={6} style={{ border: `1px solid #d0d0d0`, padding: '8px', textAlign: 'right', color: '#333', backgroundColor: 'white' }}>
                          Subtotale {category}:
                        </td>
                        <td style={{ border: `1px solid #d0d0d0`, padding: '8px', textAlign: 'right', color: COLORS.primary, fontSize: '9pt', fontWeight: 700, backgroundColor: 'white' }}>
                          {formatCurrency(categoryTotal)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              );
            })}
          </div>

          {/* RIEPILOGO ECONOMICO */}
          <div style={{ marginTop: '32px' }}>
            <div style={{ marginBottom: '24px', breakInside: 'avoid', pageBreakInside: 'avoid' }}>
              <div style={{ backgroundColor: 'white', border: `2px solid #0A3A60`, boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
                <div style={{ backgroundColor: '#0A3A60', padding: '16px 24px', borderBottom: `2px solid #0A3A60` }}>
                  <h3 style={{ fontSize: '12pt', fontWeight: 700, color: 'white', margin: 0, textAlign: 'center', letterSpacing: '1px', textTransform: 'uppercase' }}>
                    Riepilogo Economico
                  </h3>
                </div>
                <div style={{ padding: '24px 32px', backgroundColor: 'white' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '10pt' }}>
                    <tbody>
                      <tr style={{ borderBottom: `1px solid #e0e0e0` }}>
                        <td style={{ padding: '12px 0', color: '#555', fontWeight: 500 }}>Totale Righe:</td>
                        <td style={{ padding: '12px 0', textAlign: 'right', fontWeight: 600, color: '#333' }}>{formatCurrency(calculateTotalBeforeGlobalDiscount())}</td>
                      </tr>
                      {quote.global_discount_value !== undefined && quote.global_discount_value !== null && quote.global_discount_value > 0 && (
                        <tr style={{ borderBottom: `1px solid #e0e0e0` }}>
                          <td style={{ padding: '12px 0', color: '#555', fontWeight: 500 }}>
                            Sconto Globale {quote.global_discount_type === 'percentage' ? `(${quote.global_discount_value}%)` : ''}:
                          </td>
                          <td style={{ padding: '12px 0', textAlign: 'right', fontWeight: 600, color: '#d97706' }}>
                            - {formatCurrency(calculateGlobalDiscountAmount())}
                          </td>
                        </tr>
                      )}
                      <tr style={{ borderBottom: `2px solid #0A3A60` }}>
                        <td style={{ padding: '14px 0', fontWeight: 700, color: '#1a1a1a', fontSize: '10.5pt' }}>Imponibile:</td>
                        <td style={{ padding: '14px 0', textAlign: 'right', fontWeight: 700, color: '#0A3A60', fontSize: '11pt' }}>{formatCurrency(quote.subtotal || 0)}</td>
                      </tr>
                      <tr style={{ borderBottom: `2px solid #0A3A60` }}>
                        <td style={{ padding: '12px 0', color: '#555', fontWeight: 500 }}>IVA ({quote.vat_rate || 22}%):</td>
                        <td style={{ padding: '12px 0', textAlign: 'right', fontWeight: 600, color: '#333' }}>{formatCurrency(quote.vat_amount || 0)}</td>
                      </tr>
                      <tr style={{ backgroundColor: '#f0f7ff' }}>
                        <td style={{ padding: '18px 0 10px 0', fontWeight: 700, fontSize: '12pt', color: '#0A3A60' }}>TOTALE COMPLESSIVO:</td>
                        <td style={{ padding: '18px 0 10px 0', textAlign: 'right', fontWeight: 700, fontSize: '14pt', color: '#0A3A60' }}>{formatCurrency(quote.total_amount || 0)}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Note Cliente */}
            {quote.customer_notes && (
              <div style={{ backgroundColor: '#fffbeb', border: `1px solid ${COLORS.warning}`, padding: '12px', marginBottom: '24px', fontSize: '9.5pt', breakInside: 'avoid', pageBreakInside: 'avoid' }}>
                <p style={{ fontWeight: 700, marginBottom: '6px', color: COLORS.textDark, margin: '0 0 6px 0' }}>Note per il Cliente:</p>
                <p style={{ whiteSpace: 'pre-wrap', lineHeight: '1.5', margin: '0' }}>{quote.customer_notes}</p>
              </div>
            )}

          </div>

          {/* CONDIZIONI GENERALI */}
          {quote.terms_and_conditions && quote.terms_and_conditions.length > 0 && (
            <div style={{ paddingTop: '20px', pageBreakBefore: 'always' }}>
              <h2 style={{ fontSize: '14pt', fontWeight: 700, color: COLORS.primary, marginBottom: '16px', borderBottom: `2px solid ${COLORS.secondary}`, paddingBottom: '4px' }}>
                Condizioni Generali
              </h2>
              {quote.terms_and_conditions
                .filter((term) => term.enabled)
                .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0))
                .map((term, index) => (
                  <div key={term.id} style={{ marginBottom: '20px', breakInside: 'avoid', pageBreakInside: 'avoid' }}>
                    <h4 style={{ fontSize: '10pt', fontWeight: 700, color: COLORS.primary, marginBottom: '8px' }}>
                      {index + 1}. {term.title}
                    </h4>
                    <div style={{ fontSize: '10pt', lineHeight: '1.7', color: COLORS.textMedium, whiteSpace: 'pre-wrap', paddingLeft: '12px' }}>
                      {replaceVariables(term.content)}
                    </div>
                  </div>
                ))}
            </div>
          )}

          {/* ACCETTAZIONE */}
          <div style={{ paddingTop: '20px', pageBreakBefore: 'always' }}>
            <h2 style={{ fontSize: '14pt', fontWeight: 700, color: COLORS.primary, marginBottom: '24px', borderBottom: `2px solid ${COLORS.secondary}`, paddingBottom: '4px' }}>
              Accettazione Preventivo
            </h2>

            <div style={{ fontSize: '10pt', lineHeight: '1.8', color: COLORS.textMedium, marginBottom: '40px' }}>
              <p style={{ marginBottom: '16px' }}>
                Il sottoscritto dichiara di aver preso visione del presente preventivo e delle condizioni generali,
                e di accettarne integralmente i termini e le condizioni.
              </p>
            </div>

            <div style={{ marginTop: '80px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '200px 1fr', gap: '20px', marginBottom: '12px', alignItems: 'end' }}>
                <div>
                  <label style={{ fontSize: '9pt', color: COLORS.textLight, display: 'block', marginBottom: '8px' }}>
                    Luogo:
                  </label>
                  <div style={{ borderBottom: `1px solid ${COLORS.border}`, paddingBottom: '8px', minHeight: '30px' }}></div>
                </div>
                <div>
                  <label style={{ fontSize: '9pt', color: COLORS.textLight, display: 'block', marginBottom: '8px' }}>
                    Data:
                  </label>
                  <div style={{ borderBottom: `1px solid ${COLORS.border}`, paddingBottom: '8px', minHeight: '30px' }}></div>
                </div>
              </div>

              <div style={{ marginTop: '40px' }}>
                <label style={{ fontSize: '9pt', color: COLORS.textLight, display: 'block', marginBottom: '8px' }}>
                  Firma del Cliente:
                </label>
                <div style={{ borderBottom: `1px solid ${COLORS.border}`, paddingBottom: '8px', minHeight: '60px', width: '300px' }}></div>
              </div>
            </div>
          </div>

          {/* FOOTER */}
          <div style={{ borderTop: `1px solid ${COLORS.border}`, padding: '16px 32px', textAlign: 'center', fontSize: '8pt', color: COLORS.textLight, backgroundColor: COLORS.bgLight }}>
            <p style={{ marginBottom: '4px' }}>
              Preventivo generato da PV Planner PRO - {formatDate(quote.issue_date)}
            </p>
            {userProfile && (
              <p>
                {userProfile.company_name || userProfile.full_name}
                {userProfile.vat_number && ` - P.IVA ${userProfile.vat_number}`}
                {userProfile.phone && ` - Tel: ${userProfile.phone}`}
                {userProfile.email && ` - Email: ${userProfile.email}`}
                {userProfile.website && ` - ${userProfile.website}`}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfessionalQuotePDF;
