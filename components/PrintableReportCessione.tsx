import React, { useState, useEffect, useRef } from 'react';
import { useReactToPrint } from 'react-to-print';
import type { CalculationResult } from '../types';
import { PROVINCES } from '../services/pvProductionService';
import { authService, UserProfile } from '../services/authService';
import { generateAndSavePDF, captureAnalysisHTML } from '../services/pdfGenerationService';
import { useDeviceLayout } from '../hooks/useDeviceLayout';
import LoadingSpinner from './LoadingSpinner';
import StaticMapImage from './StaticMapImage';
import { StaticLineChart } from './StaticCharts';
import Logo from './Logo';

interface PrintableReportCessioneProps {
  result: CalculationResult;
  onClose: () => void;
  quoteId?: string;
  customerId?: string;
}

const ReportSection: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
    <div className="mb-6 no-page-break print:mb-4">
        <h2 className="text-xl font-bold p-2 rounded-t-lg print:text-lg print:p-2" style={{ color: '#1e40af', backgroundColor: '#f5f5f5', borderBottom: '2px solid #1e40af' }}>{title}</h2>
        <div className="p-4 border border-t-0 border-gray-200 rounded-b-lg print:p-3">{children}</div>
    </div>
);

const ReportRow: React.FC<{ label: string; value: string | number; unit?: string; highlight?: boolean; subtle?: boolean }> = ({ label, value, unit, highlight, subtle }) => (
    <div className={`flex justify-between py-2 border-b border-gray-100 ${highlight ? 'font-bold' : ''} ${subtle ? 'text-sm' : ''}`}>
        <span className={subtle ? 'text-gray-500' : 'text-gray-600'}>{label}</span>
        <span className={subtle ? 'text-gray-600' : 'text-gray-800'}>{value}{unit && ` ${unit}`}</span>
    </div>
);

const InfoBox: React.FC<{ title?: string; children: React.ReactNode; type?: 'info' | 'success' | 'tip' }> = ({ title, children, type = 'info' }) => {
    const colors = {
        info: { bg: '#eff6ff', border: '#3b82f6', text: '#1e40af' },
        success: { bg: '#f0fdf4', border: '#22c55e', text: '#15803d' },
        tip: { bg: '#fffbeb', border: '#f59e0b', text: '#92400e' }
    };
    const color = colors[type];
    return (
        <div className="mb-4 p-4" style={{ backgroundColor: color.bg, border: `1px solid ${color.border}`, borderLeft: `4px solid ${color.border}`, fontSize: '9pt', lineHeight: '1.5', pageBreakInside: 'avoid', breakInside: 'avoid' }}>
            {title && <p className="font-bold mb-2" style={{ color: color.text }}>{title}</p>}
            <div style={{ color: '#374151' }}>{children}</div>
        </div>
    );
};

const PrintableReportCessione: React.FC<PrintableReportCessioneProps> = ({ result, onClose, quoteId, customerId }) => {
    const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
    const [loading, setLoading] = useState(true);
    const reportRef = useRef<HTMLDivElement>(null);
    const { isMobile } = useDeviceLayout();
    const [pdfGenerated, setPdfGenerated] = useState(false);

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
                setTimeout(() => setLoading(false), 500);
            }
        };
        loadUserProfile();
    }, []);

    useEffect(() => {
        const generatePDF = async () => {
            if (!isMobile && reportRef.current && !loading && !pdfGenerated && quoteId && customerId) {
                try {
                    await new Promise(resolve => setTimeout(resolve, 1000));
                    const htmlContent = captureAnalysisHTML(reportRef.current);
                    await generateAndSavePDF({
                        type: 'analysis',
                        customerId,
                        quoteId,
                        htmlContent,
                    });
                    setPdfGenerated(true);
                    console.log('PDF analisi Cessione Diretta generato e salvato');
                } catch (error) {
                    console.error('Errore generazione PDF analisi:', error);
                }
            }
        };
        generatePDF();
    }, [loading, pdfGenerated, isMobile, quoteId, customerId]);

    const handlePrint = useReactToPrint({
        contentRef: reportRef,
        documentTitle: `Analisi_Cessione_${result.inputs.customer.name || 'Cliente'}_${new Date().toISOString().split('T')[0]}`,
        pageStyle: `
            @page {
                size: A4 portrait;
                margin: 1.5cm;
            }
            @media print {
                body {
                    -webkit-print-color-adjust: exact !important;
                    print-color-adjust: exact !important;
                }
                svg {
                    display: block !important;
                }
            }
        `,
    });

    const { inputs, energyFlows, financials } = result;
    const formatCurrency = (value: number) => new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(value);
    const formatNumber = (value: number) => new Intl.NumberFormat('it-IT', { maximumFractionDigits: 0 }).format(value);

    const province = PROVINCES.find(p => p.code === inputs.location);
    const locationLabel = province ? province.name : inputs.location;

    const effectiveShadingLosses = inputs.hasOptimizers
        ? inputs.shadingLosses * (1 - 0.70)
        : inputs.shadingLosses;

    const averageProduction = inputs.useMultipleArrays && inputs.pvArrays.length > 0
        ? inputs.pvArrays.reduce((sum, array) => sum + array.pvProduction * array.pvSize, 0) / inputs.pvSize
        : inputs.pvProduction;

    const cumulativeCashFlowData = financials.annualCashFlow.reduce((acc, cf, index) => {
        const prevCumulative = acc.length > 0 ? acc[acc.length - 1].cumulative : -financials.netInvestment;
        acc.push({
          year: index + 1,
          cumulative: prevCumulative + cf,
        });
        return acc;
    }, [] as { year: number; cumulative: number }[]);

    if (loading) {
        return <LoadingSpinner message="Caricamento report..." />;
    }

    return (
        <>
            <style>{`
                .page-break-after {
                    page-break-after: always;
                    break-after: page;
                }
                .page-break-before {
                    page-break-before: always;
                    break-before: page;
                }
                .no-page-break {
                    page-break-inside: avoid;
                    break-inside: avoid;
                }
                .pdf-page {
                    min-height: 100vh;
                    position: relative;
                }
                @media print {
                    @page {
                        size: A4 portrait;
                        margin: 1.5cm;
                    }
                    body, html {
                        background: white !important;
                        background-image: none !important;
                        margin: 0;
                        padding: 0;
                    }
                    .print-hide {
                        display: none !important;
                    }
                    .report-content {
                        width: 100% !important;
                        max-width: 100% !important;
                        margin: 0 !important;
                        padding: 0 !important;
                    }
                    .shadow-2xl, .shadow-lg, .shadow-md, .shadow-sm {
                        box-shadow: none !important;
                    }
                    .rounded-lg, .rounded-xl {
                        border-radius: 0 !important;
                    }
                    img {
                        max-width: 100%;
                        page-break-inside: avoid;
                    }
                    .grid {
                        page-break-inside: avoid;
                    }
                    .pdf-page {
                        background: white !important;
                    }
                    .fixed {
                        position: static !important;
                    }
                    svg {
                        display: block !important;
                    }
                }
            `}</style>
            <div className="fixed inset-0 bg-gray-800 bg-opacity-75 z-50 flex justify-center items-start overflow-y-auto p-4">
                <div className="bg-white w-full max-w-4xl p-8 my-8 rounded-lg shadow-2xl">
                    <div className="flex justify-between items-center mb-6 print-hide">
                        <h1 className="text-2xl font-bold text-brand-blue">Anteprima Analisi Cessione Diretta</h1>
                        <div className="flex gap-2">
                            <button
                                onClick={handlePrint}
                                className="bg-brand-blue text-white px-4 py-2 rounded-md hover:bg-opacity-90 flex items-center gap-2"
                            >
                                Stampa / Salva PDF
                            </button>
                            <button onClick={onClose} className="bg-gray-500 text-white px-4 py-2 rounded-md hover:bg-gray-600">Chiudi</button>
                        </div>
                    </div>

                    <div ref={reportRef} className="report-content">
                    {/* Pagina 1: Copertina */}
                    <div className="pdf-page flex flex-col justify-between p-12">
                        <div className="flex justify-between items-start mb-8">
                            <div className="text-left text-sm text-gray-600">
                                {userProfile && (
                                    <>
                                        <p className="font-semibold text-brand-blue text-base mb-1">{userProfile.company_name || userProfile.full_name}</p>
                                        {userProfile.address && <p>{userProfile.address}</p>}
                                        {(userProfile.city || userProfile.zip_code) && (
                                            <p>{userProfile.zip_code} {userProfile.city}</p>
                                        )}
                                        {userProfile.phone && <p>Tel: {userProfile.phone}</p>}
                                        {userProfile.email && <p>Email: {userProfile.email}</p>}
                                        {userProfile.vat_number && <p>P.IVA: {userProfile.vat_number}</p>}
                                    </>
                                )}
                            </div>
                            <div className="flex justify-center items-center">
                                {userProfile?.logo_url ? (
                                    <img
                                        src={userProfile.logo_url}
                                        alt="Logo azienda"
                                        className="w-48 h-auto max-h-32 object-contain"
                                    />
                                ) : (
                                    <Logo className="w-48 h-auto" />
                                )}
                            </div>
                        </div>

                        <div className="flex-1 flex flex-col items-center justify-center text-center space-y-8">
                            <div className="space-y-4">
                                <h1 className="text-5xl font-extrabold text-brand-blue leading-tight">
                                    Analisi di Fattibilità Tecnico-Economica
                                </h1>
                                <h2 className="text-3xl font-bold text-gray-700">
                                    Impianto Fotovoltaico - Cessione Diretta
                                </h2>
                                <div className="w-32 h-1 bg-brand-yellow mx-auto mt-6"></div>
                                <p className="text-sm text-gray-600 max-w-xl mx-auto mt-6 leading-relaxed">
                                    Studio di fattibilità per impianto fotovoltaico con cessione totale dell'energia prodotta alla rete elettrica.
                                </p>
                            </div>

                            <div className="mt-12 p-8 rounded-lg max-w-2xl" style={{ border: '2px solid #1e40af', backgroundColor: 'white' }}>
                                <h3 className="text-xl font-semibold mb-4" style={{ color: '#1e40af' }}>Destinatario</h3>
                                {inputs.customer.name && <p className="text-2xl font-bold text-gray-800 mb-2">{inputs.customer.name}</p>}
                                {inputs.customer.address && <p className="text-gray-600">{inputs.customer.address}</p>}
                                {(inputs.customer.city || inputs.customer.zipCode) && (
                                    <p className="text-gray-600">{inputs.customer.city} {inputs.customer.zipCode}</p>
                                )}
                                {inputs.customer.vatNumber && <p className="text-gray-600 mt-2">P.IVA/C.F.: {inputs.customer.vatNumber}</p>}
                                {(inputs.customer.email || inputs.customer.phone) && (
                                    <p className="text-gray-600 mt-2">
                                        {inputs.customer.email && <span>{inputs.customer.email}</span>}
                                        {inputs.customer.email && inputs.customer.phone && <span className="mx-2">•</span>}
                                        {inputs.customer.phone && <span>{inputs.customer.phone}</span>}
                                    </p>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Pagina 2: Sintesi Investimento */}
                    <div className="pdf-page p-8" style={{ pageBreakBefore: 'always' }}>
                        <h2 className="text-xl font-bold text-center mb-1" style={{ color: '#1e3a8a', borderBottom: '2px solid #1e3a8a', paddingBottom: '6px' }}>
                            Sintesi Investimento - Cessione Diretta
                        </h2>
                        <p className="text-center text-gray-600 text-xs mb-3 max-w-3xl mx-auto">
                            Analisi economica per impianto con cessione totale dell'energia prodotta
                        </p>

                        <InfoBox type="info">
                            <p><strong>Modello Cessione Diretta:</strong> In questo schema tutta l'energia prodotta viene ceduta alla rete elettrica. Non ci sono consumi da autoconsumo, l'investimento si ripaga esclusivamente attraverso la vendita dell'energia prodotta e gli eventuali incentivi.</p>
                        </InfoBox>

                        {/* KPI Cards */}
                        <div className="grid grid-cols-2 gap-3 mb-3">
                            <div className="p-3 bg-white text-center" style={{ border: '1px solid #d1d5db', borderLeft: '3px solid #1e3a8a' }}>
                                <p className="text-xs font-semibold text-gray-600 mb-1 uppercase tracking-wide">Tempo di Rientro (Payback)</p>
                                <p className="text-2xl font-bold mb-1" style={{ color: '#1e3a8a' }}>
                                    {financials.paybackPeriod ? financials.paybackPeriod.toFixed(1) : '> 25'}
                                </p>
                                <p className="text-xs text-gray-500">anni</p>
                                <p className="text-xs text-gray-600 mt-1 px-2" style={{ lineHeight: '1.3' }}>
                                    Dopo {financials.paybackPeriod ? financials.paybackPeriod.toFixed(1) : '25'} anni l'impianto avrà ripagato il suo costo.
                                </p>
                            </div>

                            <div className="p-3 bg-white text-center" style={{ border: '1px solid #d1d5db', borderLeft: '3px solid #0369a1' }}>
                                <p className="text-xs font-semibold text-gray-600 mb-1 uppercase tracking-wide">Valore Attuale Netto (VAN)</p>
                                <p className="text-xl font-bold mb-1" style={{ color: '#0369a1', wordBreak: 'break-word' }}>
                                    {formatCurrency(financials.npv)}
                                </p>
                                <p className="text-xs text-gray-500">al tasso del {inputs.discountRate}%</p>
                            </div>

                            <div className="p-3 bg-white text-center" style={{ border: '1px solid #d1d5db', borderLeft: '3px solid #047857' }}>
                                <p className="text-xs font-semibold text-gray-600 mb-1 uppercase tracking-wide">Tasso Interno Rendimento (TIR)</p>
                                <p className="text-2xl font-bold mb-1" style={{ color: '#047857' }}>
                                    {financials.irr ? financials.irr.toFixed(2) : 'N/A'}%
                                </p>
                                <p className="text-xs text-gray-500">Rendimento annuale dell'investimento.</p>
                            </div>

                            <div className="p-3 bg-white text-center" style={{ border: '1px solid #d1d5db', borderLeft: '3px solid #4338ca' }}>
                                <p className="text-xs font-semibold text-gray-600 mb-1 uppercase tracking-wide">Utile Totale a {inputs.usefulLife} Anni</p>
                                <p className="text-xl font-bold mb-1" style={{ color: '#4338ca', wordBreak: 'break-word' }}>
                                    {formatCurrency(financials.totalProfit)}
                                </p>
                                <p className="text-xs text-gray-500">guadagno netto complessivo</p>
                                <p className="text-xs text-gray-600 mt-1 px-2" style={{ lineHeight: '1.3' }}>
                                    Profitto netto totale dell'impianto.
                                </p>
                            </div>
                        </div>

                        {/* Ricavi Primo Anno */}
                        <div className="p-3 bg-gray-50 mb-3" style={{ border: '1px solid #d1d5db' }}>
                            <h3 className="text-sm font-bold text-center mb-2 text-gray-700 uppercase tracking-wide">
                                Ricavi Primo Anno
                            </h3>
                            <div className="grid grid-cols-3 gap-3 text-center">
                                <div>
                                    <p className="text-xs text-gray-600 mb-1 uppercase font-semibold">Ricavi Vendita</p>
                                    <p className="text-lg font-bold text-gray-800" style={{ wordBreak: 'break-word' }}>
                                        {formatCurrency(financials.grossRevenueFromSale || 0)}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-xs text-gray-600 mb-1 uppercase font-semibold">Tasse</p>
                                    <p className="text-lg font-bold text-gray-800" style={{ wordBreak: 'break-word' }}>
                                        {formatCurrency(-(financials.taxOnEnergySold || 0))}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-xs text-gray-600 mb-1 uppercase font-semibold">Utile Netto</p>
                                    <p className="text-lg font-bold text-gray-800" style={{ wordBreak: 'break-word' }}>
                                        {formatCurrency(financials.annualProfit)}
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Impatto Ambientale */}
                        <InfoBox type="tip" title="Impatto Ambientale">
                            <p><strong>CO₂ Evitata:</strong> Questo impianto eviterà l'emissione di circa {formatNumber(energyFlows.pvGeneration * 0.35)} kg di CO₂ all'anno, equivalenti a piantare {formatNumber(energyFlows.pvGeneration * 0.35 / 20)} alberi. In {inputs.usefulLife} anni, risparmierai all'ambiente oltre {formatNumber(energyFlows.pvGeneration * 0.35 * inputs.usefulLife / 1000)} tonnellate di CO₂.</p>
                        </InfoBox>
                    </div>

                    {/* Pagina 3: Configurazione Impianto */}
                    <ReportSection title="Configurazione Impianto">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8">
                            <div>
                                 <h4 className="font-bold text-brand-blue mb-2">Impianto Fotovoltaico</h4>
                                 <ReportRow label="Potenza Pannelli FV" value={inputs.pvSize.toFixed(2)} unit="kWp" />
                                 <ReportRow label="Potenza Inverter" value={inputs.inverterSize.toFixed(2)} unit="kW" />
                                 <ReportRow label="Ottimizzatori di Potenza" value={inputs.hasOptimizers ? 'Inclusi' : 'Non inclusi'} />
                                 <ReportRow label="Provincia" value={locationLabel} />
                                 {inputs.latitude !== null && inputs.longitude !== null && (
                                   <ReportRow label="Coordinate" value={`${inputs.latitude.toFixed(4)}°N, ${inputs.longitude.toFixed(4)}°E`} />
                                 )}
                                 {!inputs.useMultipleArrays && (
                                   <>
                                     <ReportRow label="Inclinazione / Azimut" value={`${inputs.tilt}° / ${inputs.azimuth}°`} />
                                     <ReportRow label="Tipo Installazione" value={inputs.installationType === 'standard' ? 'Standard' : 'Integrato'} />
                                   </>
                                 )}
                                 {inputs.useMultipleArrays && inputs.pvArrays.length > 0 && (
                                   <div className="mt-2">
                                     <p className="text-sm font-semibold text-gray-700 mb-1">Configurazione Multi-Falda:</p>
                                     {inputs.pvArrays.map((array) => (
                                       <div key={array.id} className="text-xs text-gray-600 mb-1">
                                         <strong>{array.name}:</strong> {array.pvSize.toFixed(2)} kWp | {array.tilt}° / {array.azimuth}° | {array.pvProduction.toFixed(0)} kWh/kWp
                                       </div>
                                     ))}
                                   </div>
                                 )}
                                 <ReportRow label={inputs.hasOptimizers ? "Perdite Ombreggiamento (con ottimizzatori)" : "Perdite Ombreggiamento"} value={effectiveShadingLosses.toFixed(1)} unit="%" />
                                 <ReportRow label="Perdite di Sistema" value={inputs.useDetailedLosses ?
                                   (inputs.detailedLosses.inverterEfficiency +
                                    inputs.detailedLosses.cableResistance +
                                    inputs.detailedLosses.moduleMismatch +
                                    inputs.detailedLosses.soiling +
                                    inputs.detailedLosses.temperatureLosses +
                                    inputs.detailedLosses.otherLosses).toFixed(1) :
                                   inputs.systemLosses.toFixed(1)} unit="%" />
                                 <ReportRow label="Produzione Specifica Media" value={formatNumber(averageProduction)} unit="kWh/kWp" />
                                 <ReportRow label="Produzione Annua Totale" value={formatNumber(energyFlows.pvGeneration)} unit="kWh/anno" />
                            </div>
                             <div>
                                <h4 className="font-bold text-brand-blue mb-2">Parametri Economici</h4>
                                {inputs.useAdvancedCosting && inputs.advancedCostItems.length > 0 ? (
                                  <div className="space-y-2">
                                    <p className="text-sm font-semibold text-gray-700 mb-2">Dettaglio Costi Impianto:</p>
                                    {(() => {
                                      const grouped: Record<string, typeof inputs.advancedCostItems> = {};
                                      inputs.advancedCostItems.forEach(item => {
                                        if (!grouped[item.category]) grouped[item.category] = [];
                                        grouped[item.category].push(item);
                                      });
                                      return Object.entries(grouped).map(([category, items]) => (
                                        <div key={category} className="mb-3">
                                          <p className="text-xs font-semibold text-brand-blue mb-1">{category}</p>
                                          {items.map(item => {
                                            const unitLabel = item.unit === 'pz' ? 'pz' : item.unit === 'm' ? 'm' : 'ore';
                                            const total = item.quantity * item.unitPrice;
                                            return (
                                              <div key={item.id} className="text-xs text-gray-600 ml-2 flex justify-between">
                                                <span>{item.description} ({item.quantity} {unitLabel} × {formatCurrency(item.unitPrice)})</span>
                                                <span className="font-medium">{formatCurrency(total)}</span>
                                              </div>
                                            );
                                          })}
                                        </div>
                                      ));
                                    })()}
                                    <div className="border-t pt-2 mt-2">
                                      <ReportRow label="Totale Impianto (IVA escl.)" value={formatCurrency(inputs.plantCapex)} />
                                    </div>
                                  </div>
                                ) : (
                                  <ReportRow label={inputs.hasOptimizers ? "Costo Impianto (IVA escl., con ottimizzatori)" : "Costo Impianto (IVA escl.)"} value={formatCurrency(inputs.plantCapex)} />
                                )}
                                <ReportRow label="Aliquota IVA" value={`${inputs.vatRate}%`} />
                                <ReportRow label="Costo O&M" value={`${inputs.opexPercentage}% / anno`} />
                                <ReportRow label="Prezzo Vendita Energia" value={formatCurrency(inputs.salePricePerKwh || 0.10)} unit="/ kWh" />
                                {inputs.incentivePerKwh && inputs.incentivePerKwh > 0 && (
                                  <ReportRow label="Incentivo Aggiuntivo" value={formatCurrency(inputs.incentivePerKwh)} unit="/ kWh" />
                                )}
                            </div>
                        </div>
                    </ReportSection>

                    {/* Localizzazione */}
                    {inputs.latitude !== null && inputs.longitude !== null && (
                      <ReportSection title="Localizzazione Impianto">
                          <StaticMapImage
                            latitude={inputs.latitude}
                            longitude={inputs.longitude}
                            zoom={16}
                            width={700}
                            height={280}
                          />
                      </ReportSection>
                    )}

                    {/* Analisi Economica */}
                    <ReportSection title="Analisi Economica Dettagliata">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-2">
                            <ReportRow label="Investimento Iniziale (IVA incl.)" value={formatCurrency(financials.capexWithVat)} />
                            {inputs.bonusType === 'fondo_perduto' ?
                                <ReportRow label="Contributo a fondo perduto" value={formatCurrency(-inputs.grantAmount)} />
                                : inputs.bonusType === 'detrazione' ?
                                <ReportRow label="Bonus" value={`Detrazione ${inputs.taxDeductionPercentage}% in ${inputs.taxDeductionYears} anni`} />
                                : <ReportRow label="Bonus" value="Nessuno" />
                            }
                            <ReportRow label="Investimento Netto Iniziale" value={formatCurrency(financials.netInvestment)} />
                             <div className="col-span-2 my-2"></div>
                            <ReportRow label="Produzione Annua Primo Anno" value={formatNumber(energyFlows.pvGeneration)} unit="kWh" />
                            <ReportRow label="Prezzo Vendita" value={formatCurrency(inputs.salePricePerKwh || 0.10)} unit="/ kWh" />
                            {financials.grossRevenueFromSale !== undefined && financials.grossRevenueFromSale > 0 && (
                              <>
                                <ReportRow label="Ricavi Lordi da Vendita" value={formatCurrency(financials.grossRevenueFromSale)} />
                                {financials.taxOnEnergySold !== undefined && financials.taxOnEnergySold > 0 && (
                                    <ReportRow
                                      label="Tasse su Energia Venduta"
                                      value={formatCurrency(-financials.taxOnEnergySold)}
                                      subtle
                                    />
                                )}
                                <ReportRow label="Ricavi Netti da Vendita" value={formatCurrency(financials.netRevenueFromSale || 0)} />
                              </>
                            )}
                            <ReportRow label="Costi di Manutenzione (1° anno)" value={formatCurrency(-financials.annualOpex)} subtle />
                            <ReportRow label="Utile Netto (1° anno)" value={formatCurrency(financials.annualProfit)} highlight />
                        </div>
                    </ReportSection>

                    {/* Flusso di Cassa */}
                    <ReportSection title="Flusso di Cassa Cumulativo">
                        <InfoBox type="success" title="Come interpretare questo grafico">
                            <p>Il grafico mostra l'accumulo dei guadagni nel tempo. Parti da un valore negativo pari all'investimento iniziale. Anno dopo anno, i ricavi dalla vendita dell'energia riducono questo deficit. Il punto in cui la linea attraversa lo zero rappresenta il <strong>Tempo di Rientro</strong>: da quel momento in poi, tutto è profitto.</p>
                        </InfoBox>
                        <StaticLineChart
                            data={cumulativeCashFlowData}
                            lines={[
                                { dataKey: 'cumulative', name: 'Flusso Cumulativo', color: '#10b981' }
                            ]}
                            xAxisKey="year"
                            yAxisLabel="€"
                            width={700}
                            height={300}
                        />
                    </ReportSection>

                    {/* Tassazione */}
                    <ReportSection title="Dettaglio Tassazione">
                        <div className="space-y-4">
                            <InfoBox type="info">
                                <p><strong>Regime Fiscale:</strong> Nel modello Cessione Diretta, tutta l'energia prodotta genera un ricavo soggetto a tassazione secondo la normativa fiscale vigente per la produzione e vendita di energia elettrica.</p>
                            </InfoBox>

                            <div className="border-l-4 border-blue-600 pl-4">
                                <h4 className="font-bold text-gray-800 mb-2">Tassazione Applicata</h4>
                                <div className="text-sm text-gray-700 space-y-2">
                                    <div className="bg-gray-50 p-3 rounded">
                                        <ul className="list-disc list-inside space-y-1 ml-2">
                                            <li>Ricavo lordo primo anno: <strong>{formatCurrency(financials.grossRevenueFromSale || 0)}</strong></li>
                                            <li>Imposte primo anno: <strong>{formatCurrency(financials.taxOnEnergySold || 0)}</strong></li>
                                            <li>Ricavo netto primo anno: <strong>{formatCurrency(financials.netRevenueFromSale || 0)}</strong></li>
                                            {inputs.incentivePerKwh && inputs.incentivePerKwh > 0 && (
                                              <li>Incentivo aggiuntivo: <strong>{formatCurrency(energyFlows.pvGeneration * inputs.incentivePerKwh)}</strong> / anno</li>
                                            )}
                                        </ul>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </ReportSection>

                    {/* Glossario */}
                    <ReportSection title="Glossario degli Indicatori">
                        <div className="space-y-6 text-sm">
                            <div className="pl-4" style={{ borderLeft: '4px solid #666' }}>
                                <h5 className="font-bold text-gray-800 mb-2">Cessione Diretta dell'Energia</h5>
                                <p className="text-gray-700 leading-relaxed">
                                    Nel modello Cessione Diretta, tutta l'energia prodotta dall'impianto fotovoltaico viene venduta alla rete elettrica ad un prezzo concordato (tipicamente tramite contratti PPA - Power Purchase Agreement). Non c'è autoconsumo: l'investimento si ripaga esclusivamente attraverso la vendita dell'energia prodotta.
                                </p>
                            </div>

                            <div className="pl-4" style={{ borderLeft: '4px solid #666' }}>
                                <h5 className="font-bold text-gray-800 mb-2">Tempo di Rientro (Payback Period)</h5>
                                <p className="text-gray-700 leading-relaxed">
                                    Rappresenta il numero di anni necessari per recuperare l'investimento iniziale attraverso i ricavi dalla vendita dell'energia. Per impianti in Cessione Diretta, il tempo di rientro dipende dal prezzo di vendita concordato e dagli eventuali incentivi.
                                </p>
                            </div>

                            <div className="pl-4" style={{ borderLeft: '4px solid #666' }}>
                                <h5 className="font-bold text-gray-800 mb-2">Valore Attuale Netto (VAN / NPV)</h5>
                                <p className="text-gray-700 leading-relaxed">
                                    Misura il valore attuale di tutti i flussi di cassa futuri generati dall'impianto, scontati al tasso di attualizzazione scelto. Un VAN positivo indica che il progetto genera valore economico.
                                </p>
                            </div>

                            <div className="pl-4" style={{ borderLeft: '4px solid #666' }}>
                                <h5 className="font-bold text-gray-800 mb-2">Tasso Interno di Rendimento (TIR / IRR)</h5>
                                <p className="text-gray-700 leading-relaxed">
                                    È il tasso di rendimento annuale effettivo dell'investimento. Rappresenta il tasso di sconto che rende il VAN uguale a zero. Un TIR superiore al costo del capitale indica un investimento conveniente.
                                </p>
                            </div>

                            <div className="pl-4" style={{ borderLeft: '4px solid #666' }}>
                                <h5 className="font-bold text-gray-800 mb-2">Degrado dei Pannelli</h5>
                                <p className="text-gray-700 leading-relaxed">
                                    I pannelli fotovoltaici perdono gradualmente efficienza nel tempo, tipicamente dello 0.5-0.8% all'anno. L'analisi tiene conto di questo degrado nel calcolo della produzione annua per tutta la vita utile dell'impianto.
                                </p>
                            </div>
                        </div>
                    </ReportSection>

                    <footer className="mt-10 pt-6 border-t-2 border-gray-300 text-xs text-gray-600 break-inside-avoid">
                        <h4 className="font-bold text-sm text-gray-700 mb-3">Appendice Metodologica</h4>
                        <p className="leading-relaxed">
                            I calcoli sono basati sulla produzione fotovoltaica stimata per la località indicata. L'analisi finanziaria proietta i flussi di cassa per la vita utile dell'impianto ({inputs.usefulLife} anni), considerando: degrado moduli ({inputs.pvDegradation}%/anno), crescita prezzo energia ({inputs.energyPriceGrowth}%/anno), inflazione O&M ({inputs.opexInflation}%/anno), costi di sostituzione componenti e un valore residuo finale del {inputs.residualValuePercentage}%. Il payback period è calcolato sui flussi di cassa. Il VAN e il TIR sono calcolati sui flussi di cassa attualizzati. Questo documento costituisce una stima preliminare e non un'offerta vincolante.
                        </p>
                        <div className="mt-4 pt-4 border-t border-gray-200 flex justify-between items-center">
                            <p className="text-gray-500">
                                Report generato il: <span className="font-semibold">{new Date().toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
                            </p>
                            <p className="text-gray-500 font-medium">
                                Report generato automaticamente da <span className="text-brand-blue font-bold">PV Planner Pro</span>
                            </p>
                        </div>
                    </footer>
                    </div>
                </div>
            </div>
        </>
    );
};

export default PrintableReportCessione;
