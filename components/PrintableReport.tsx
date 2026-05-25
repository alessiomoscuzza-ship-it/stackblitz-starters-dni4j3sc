import React, { useState, useEffect, useRef } from 'react';
import { useReactToPrint } from 'react-to-print';
import type { CalculationResult, Financials } from '../types';
import { generateConsumptionProfile, SOLAR_GENERATION_PROFILE } from '../services/consumptionProfileService';
import { PROVINCES } from '../services/pvProductionService';
import { authService, UserProfile } from '../services/authService';
import { generateAndSavePDF, captureAnalysisHTML } from '../services/pdfGenerationService';
import { useDeviceLayout } from '../hooks/useDeviceLayout';
import LoadingSpinner from './LoadingSpinner';
import StaticMapImage from './StaticMapImage';
import { StaticPieChart, StaticLineChart } from './StaticCharts';
import Logo from './Logo';


interface PrintableReportProps {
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

const getProfileDescription = (profile: CalculationResult['inputs']['consumptionProfile']): string[] => {
    const description: string[] = [];
    switch (profile.type) {
        case 'residenziale':
            description.push(`Profilo: Residenziale (${profile.residentialSubtype})`);
            const loads: string[] = [];
            if(profile.hasHeatPump) loads.push("Pompa di calore");
            if(profile.hasWaterHeater) loads.push("Scaldacqua el.");
            if(profile.evCharging !== 'none') loads.push(`Ricarica EV (${profile.evCharging === 'day' ? 'diurna' : 'notturna'})`);
            if(loads.length > 0) description.push(`Carichi: ${loads.join(', ')}`);
            break;
        case 'ufficio':
            description.push("Profilo: Ufficio");
             const officeLoads: string[] = [];
            if(profile.hasHeatPump) officeLoads.push("Pompa di calore");
            if(profile.hasWaterHeater) officeLoads.push("Scaldacqua el.");
            if(profile.evCharging !== 'none') loads.push(`Ricarica EV (${profile.evCharging === 'day' ? 'diurna' : 'notturna'})`);
            if(officeLoads.length > 0) description.push(`Carichi: ${officeLoads.join(', ')}`);
            break;
        case 'negozi':
            description.push(`Profilo: Negozi (orario ${profile.shopSubtype})`);
            description.push(`Weekend: Sabato ${profile.shopSaturdayOpen ? 'aperto' : 'chiuso'}, Domenica ${profile.shopSundayOpen ? 'aperta' : 'chiusa'}`);
            break;
        case 'ristorazione':
            const restaurantLabel = profile.restaurantSubtype.replace('_', ' e ');
            description.push(`Profilo: Ristorazione (${restaurantLabel})`);
            break;
        case 'industria':
            description.push(`Profilo: Industria (${profile.industryShifts} turni)`);
            break;
        case 'agricolo':
            description.push(`Profilo: Agricolo (${profile.agriSubtype})`);
            break;
        case 'personalizzato':
            description.push("Profilo: Personalizzato");
            break;
    }
    return description;
}

const PrintableReport: React.FC<PrintableReportProps> = ({ result, onClose, quoteId, customerId }) => {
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

    // Genera PDF automaticamente su desktop quando il report è caricato
    useEffect(() => {
        const generatePDF = async () => {
            if (!isMobile && reportRef.current && !loading && !pdfGenerated && quoteId && customerId) {
                try {
                    // Aspetta che il rendering sia completo
                    await new Promise(resolve => setTimeout(resolve, 1000));

                    const htmlContent = captureAnalysisHTML(reportRef.current);
                    await generateAndSavePDF({
                        type: 'analysis',
                        customerId,
                        quoteId,
                        htmlContent,
                    });
                    setPdfGenerated(true);
                    console.log('PDF analisi generato e salvato');
                } catch (error) {
                    console.error('Errore generazione PDF analisi:', error);
                }
            }
        };

        generatePDF();
    }, [loading, pdfGenerated, isMobile, quoteId, customerId]);

    const handlePrint = useReactToPrint({
        contentRef: reportRef,
        documentTitle: `Analisi_FV_${result.inputs.customer.name || 'Cliente'}_${new Date().toISOString().split('T')[0]}`,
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

    const { inputs, kpis, energyFlows, financials } = result;
    const formatCurrency = (value: number) => new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(value);
    const formatNumber = (value: number) => new Intl.NumberFormat('it-IT', { maximumFractionDigits: 0 }).format(value);

    const province = PROVINCES.find(p => p.code === inputs.location);
    const locationLabel = province ? province.name : inputs.location;
    const macroArea = province ? province.macroArea : 'Centro';

    const pricingLabels = { 'flat': 'Flat (Monoraria)', 'tiers': 'A Fasce (F1/F2/F3)', 'package': 'A Pacchetto' };

    const effectiveShadingLosses = inputs.hasOptimizers
        ? inputs.shadingLosses * (1 - 0.70)
        : inputs.shadingLosses;

    const averageProduction = inputs.useMultipleArrays && inputs.pvArrays.length > 0
        ? inputs.pvArrays.reduce((sum, array) => sum + array.pvProduction * array.pvSize, 0) / inputs.pvSize
        : inputs.pvProduction;

    const consumptionProfile = generateConsumptionProfile(inputs.consumptionProfile, 3);
    const generationProfile = SOLAR_GENERATION_PROFILE[macroArea];
    const dailyLoad = inputs.annualConsumption / 365;
    const dailyPvGenerationPotential = (inputs.pvSize * inputs.pvProduction) / 365;

    const chartData = Array.from({ length: 24 }, (_, h) => {
        const hourlyConsumption = dailyLoad * (consumptionProfile[h] / 100);
        const hourlyProductionFromPanels = dailyPvGenerationPotential * (generationProfile[h] / 100);
        const hourlyProduction = Math.min(hourlyProductionFromPanels, inputs.inverterSize);
        return {
            hour: `${h.toString().padStart(2, '0')}:00`,
            consumo: hourlyConsumption,
            produzione: hourlyProduction,
        };
    });

    const profileDescription = getProfileDescription(inputs.consumptionProfile);

    const cumulativeCashFlowData = financials.annualCashFlow.reduce((acc, cf, index) => {
        const prevCumulative = acc.length > 0 ? acc[acc.length - 1].cumulative : -financials.netInvestment;
        acc.push({
          year: index + 1,
          cumulative: prevCumulative + cf,
        });
        return acc;
    }, [] as { year: number; cumulative: number }[]);

    const selfSufficiencyData = [
        { name: 'Autoprodotta', value: energyFlows.directSelfConsumption + energyFlows.fromBatteryToLoad },
        { name: 'Da Rete', value: energyFlows.gridWithdrawal },
    ];
    const selfConsumptionData = [
        { name: 'Autoconsumata', value: energyFlows.directSelfConsumption + energyFlows.fromBatteryToLoad },
        { name: 'Immessa', value: energyFlows.gridInjection },
    ];
    const COLORS_ENERGY_SOURCE = ['#10b981', '#ef4444'];
    const COLORS_PRODUCTION_DEST = ['#34d399', '#f97316'];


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
                        <h1 className="text-2xl font-bold text-brand-blue">Anteprima Analisi</h1>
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
                                    Impianto di generazione fotovoltaica
                                </h2>
                                <div className="w-32 h-1 bg-brand-yellow mx-auto mt-6"></div>
                                <p className="text-sm text-gray-600 max-w-xl mx-auto mt-6 leading-relaxed">
                                    Studio completo della fattibilità tecnica ed economica per l'installazione di un impianto fotovoltaico, con analisi dettagliata dei ritorni economici, flussi energetici e impatto ambientale.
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

                    {/* Pagina 2: Sintesi Investimento - Design Professionale */}
                    <div className="pdf-page p-8" style={{ pageBreakBefore: 'always' }}>
                        <h2 className="text-xl font-bold text-center mb-1" style={{ color: '#1e3a8a', borderBottom: '2px solid #1e3a8a', paddingBottom: '6px' }}>
                            Sintesi Investimento
                        </h2>
                        <p className="text-center text-gray-600 text-xs mb-3 max-w-3xl mx-auto">
                            Analisi della convenienza economica e sostenibilità energetica dell'impianto fotovoltaico
                        </p>

                        <InfoBox type="info">
                            <p><strong>Come leggere questa analisi:</strong> Gli indicatori qui sotto sintetizzano la convenienza economica del tuo investimento fotovoltaico. Il Tempo di Rientro indica quando recupererai l'investimento iniziale, il VAN quantifica il guadagno totale attualizzato, mentre il TIR rappresenta il rendimento percentuale annuo dell'investimento, paragonabile ai tassi di interesse bancari.</p>
                        </InfoBox>

                        {/* KPI Cards - Design professionale e sobrio */}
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
                                <p className="text-xs text-gray-600 mt-1 px-2" style={{ lineHeight: '1.3' }}>
                                    {financials.npv > 0 ? `Guadagno totale a ${inputs.usefulLife} anni positivo.` : 'Da valutare attentamente.'}
                                </p>
                            </div>

                            <div className="p-3 bg-white text-center" style={{ border: '1px solid #d1d5db', borderLeft: '3px solid #047857' }}>
                                <p className="text-xs font-semibold text-gray-600 mb-1 uppercase tracking-wide">Tasso Interno Rendimento (TIR)</p>
                                <p className="text-2xl font-bold mb-1" style={{ color: '#047857' }}>
                                    {financials.irr ? financials.irr.toFixed(2) : 'N/A'}%
                                </p>
                                <p className="text-xs text-gray-500">rendimento annuo effettivo</p>
                                <p className="text-xs text-gray-600 mt-1 px-2" style={{ lineHeight: '1.3' }}>
                                    Rendimento superiore ai tassi bancari.
                                </p>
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

                        {/* Risparmio Primo Anno - Design sobrio */}
                        <div className="p-3 bg-gray-50 mb-3" style={{ border: '1px solid #d1d5db' }}>
                            <h3 className="text-sm font-bold text-center mb-2 text-gray-700 uppercase tracking-wide">
                                Beneficio Economico Primo Anno
                            </h3>
                            <div className="grid grid-cols-3 gap-3 text-center">
                                <div>
                                    <p className="text-xs text-gray-600 mb-1 uppercase font-semibold">Risparmio Bolletta</p>
                                    <p className="text-lg font-bold text-gray-800" style={{ wordBreak: 'break-word' }}>
                                        {formatCurrency(financials.annualSavings)}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-xs text-gray-600 mb-1 uppercase font-semibold">Ricavi Vendita Energia</p>
                                    <p className="text-lg font-bold text-gray-800" style={{ wordBreak: 'break-word' }}>
                                        {formatCurrency(financials.netRevenueFromSale || 0)}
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

                        {/* Indicatori Energetici - Design professionale */}
                        <div className="grid grid-cols-2 gap-3 mb-3">
                            <div className="p-3 bg-white" style={{ border: '1px solid #d1d5db' }}>
                                <h4 className="text-xs font-bold mb-1 text-gray-700 uppercase tracking-wide">Autosufficienza Energetica</h4>
                                <p className="text-3xl font-bold text-center mb-1" style={{ color: '#1e3a8a' }}>
                                    {kpis.selfSufficiency.toFixed(1)}%
                                </p>
                                <p className="text-xs text-center text-gray-500">della tua energia è autoprodotta</p>
                                <p className="text-xs text-gray-600 mt-1 px-2 text-center" style={{ lineHeight: '1.3' }}>
                                    Produci il {kpis.selfSufficiency.toFixed(1)}% dell'energia che consumi.
                                </p>
                            </div>

                            <div className="p-3 bg-white" style={{ border: '1px solid #d1d5db' }}>
                                <h4 className="text-xs font-bold mb-1 text-gray-700 uppercase tracking-wide">Autoconsumo</h4>
                                <p className="text-3xl font-bold text-center mb-1" style={{ color: '#0369a1' }}>
                                    {kpis.selfConsumption.toFixed(1)}%
                                </p>
                                <p className="text-xs text-center text-gray-500">dell'energia prodotta è utilizzata</p>
                                <p className="text-xs text-gray-600 mt-1 px-2 text-center" style={{ lineHeight: '1.3' }}>
                                    Utilizzi il {kpis.selfConsumption.toFixed(1)}% dell'energia prodotta.
                                </p>
                            </div>
                        </div>

                        {/* Impatto Ambientale */}
                        <InfoBox type="tip" title="Impatto Ambientale">
                            <p><strong>CO₂ Evitata:</strong> Questo impianto eviterà l'emissione di circa {formatNumber(energyFlows.pvGeneration * 0.35)} kg di CO₂ all'anno, equivalenti a piantare {formatNumber(energyFlows.pvGeneration * 0.35 / 20)} alberi. In {inputs.usefulLife} anni, risparmierai all'ambiente oltre {formatNumber(energyFlows.pvGeneration * 0.35 * inputs.usefulLife / 1000)} tonnellate di CO₂.</p>
                        </InfoBox>
                    </div>

                    <ReportSection title="Configurazione Impianto">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-x-8">
                            <div>
                                 <h4 className="font-bold text-brand-blue mb-2">Impianto</h4>
                                 <ReportRow label="Potenza Pannelli FV" value={inputs.pvSize.toFixed(2)} unit="kWp" />
                                 <ReportRow label="Potenza Inverter" value={inputs.inverterSize.toFixed(2)} unit="kW" />
                                 <ReportRow label="Ottimizzatori di Potenza" value={inputs.hasOptimizers ? 'Inclusi' : 'Non inclusi'} />
                                 {inputs.hasBattery && <ReportRow label="Capacità Accumulo" value={inputs.batterySize.toFixed(1)} unit="kWh" />}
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
                                     {inputs.pvArrays.map((array, idx) => (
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
                            </div>
                             <div>
                                <h4 className="font-bold text-brand-blue mb-2">Utenza</h4>
                                <ReportRow label="Consumo Annuo" value={formatNumber(inputs.annualConsumption)} unit="kWh" />
                                {profileDescription.map((line, i) => <p key={i} className="text-sm text-gray-600 py-1">{line}</p>)}
                                <ReportRow label="Modello Tariffario" value={pricingLabels[inputs.pricingModel]} />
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
                                <ReportRow label="Prezzo Cessione Energia" value={formatCurrency(inputs.energySellPrice)} unit="/ kWh" />
                            </div>
                        </div>
                    </ReportSection>

                    <ReportSection title="Analisi Energetica Dettagliata">
                        <InfoBox type="info">
                            <p><strong>Cosa significano questi dati:</strong> L'autosufficienza indica quanta energia consumi viene coperta dal tuo impianto fotovoltaico. L'autoconsumo mostra quanto dell'energia prodotta utilizzi immediatamente. Più alti sono questi valori, maggiore è il risparmio economico, poiché l'energia autoconsumata vale più di quella venduta alla rete.</p>
                        </InfoBox>
                        {inputs.latitude !== null && inputs.longitude !== null && (
                          <div className="mb-6">
                            <h4 className="font-bold text-brand-blue mb-2">Localizzazione Impianto</h4>
                            <StaticMapImage
                              latitude={inputs.latitude}
                              longitude={inputs.longitude}
                              zoom={16}
                              width={700}
                              height={280}
                            />
                          </div>
                        )}
                        <div className="grid grid-cols-2 gap-4 items-center mb-4 no-page-break">
                            <div className="text-center" style={{ pageBreakInside: 'avoid' }}>
                                <h4 className="font-semibold text-gray-700 text-sm mb-1">Autosufficienza</h4>
                                <StaticPieChart
                                    data={selfSufficiencyData}
                                    colors={COLORS_ENERGY_SOURCE}
                                    centerText={`${kpis.selfSufficiency.toFixed(1)}%`}
                                    width={300}
                                    height={200}
                                />
                            </div>
                            <div className="text-center" style={{ pageBreakInside: 'avoid' }}>
                                <h4 className="font-semibold text-gray-700 text-sm mb-1">Autoconsumo</h4>
                                <StaticPieChart
                                    data={selfConsumptionData}
                                    colors={COLORS_PRODUCTION_DEST}
                                    centerText={`${kpis.selfConsumption.toFixed(1)}%`}
                                    width={300}
                                    height={200}
                                />
                            </div>
                        </div>
                         <div className="border-t pt-4">
                            <h4 className="font-bold text-brand-blue mb-2 text-sm">Riepilogo Flussi Energetici (kWh/anno)</h4>
                            <ReportRow label="Produzione FV" value={formatNumber(energyFlows.pvGeneration)} />
                            <ReportRow label="Autoconsumata" value={formatNumber(energyFlows.directSelfConsumption + energyFlows.fromBatteryToLoad)} />
                            <ReportRow label="Immessa in Rete" value={formatNumber(energyFlows.gridInjection)} />
                            <ReportRow label="Prelevata da Rete" value={formatNumber(energyFlows.gridWithdrawal)} />
                        </div>
                    </ReportSection>

                    <ReportSection title="Profilo di Carico e Produzione Giornaliero (Giorno Tipo)">
                        <InfoBox type="tip" title="Lettura del Grafico">
                            <p>Questo grafico mostra il tuo consumo energetico medio (linea blu) e la produzione fotovoltaica (linea arancione) nell'arco di una giornata tipo. Quando la linea arancione supera quella blu, stai producendo più di quanto consumi: l'eccedenza viene immessa in rete. Quando la linea blu è più alta, devi prelevare energia dalla rete.</p>
                        </InfoBox>
                        <StaticLineChart
                            data={chartData}
                            lines={[
                                { dataKey: 'consumo', name: 'Consumo', color: '#3b82f6' },
                                { dataKey: 'produzione', name: 'Produzione FV', color: '#f59e0b' }
                            ]}
                            xAxisKey="hour"
                            yAxisLabel="kW"
                            width={700}
                            height={300}
                        />
                    </ReportSection>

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
                            <ReportRow label="Risparmio in Bolletta (1° anno)" value={formatCurrency(financials.annualSavings)} />
                            {financials.grossRevenueFromSale !== undefined && financials.grossRevenueFromSale > 0 && (
                              <>
                                <ReportRow label="Ricavi Lordi da Vendita Energia" value={formatCurrency(financials.grossRevenueFromSale)} subtle />
                                {financials.taxOnEnergySold !== undefined && financials.taxOnEnergySold > 0 && (() => {
                                  // Nominal power is the MINIMUM between panels and inverter
                                  const totalPvSize = inputs.useMultipleArrays
                                    ? inputs.pvArrays.reduce((sum, arr) => sum + arr.pvSize, 0)
                                    : inputs.pvSize;
                                  const nominalPower = Math.min(totalPvSize, inputs.inverterSize);
                                  const taxLabel = inputs.customerType === 'persona_fisica' && nominalPower < 20
                                    ? `IRPEF ${inputs.irpefBracket}%`
                                    : 'IRES 24% + Rit. 4%';
                                  return (
                                    <ReportRow
                                      label={`Tasse su Energia Venduta (${taxLabel})`}
                                      value={formatCurrency(-financials.taxOnEnergySold)}
                                      subtle
                                    />
                                  );
                                })()}
                                <ReportRow label="Ricavi Netti da Vendita" value={formatCurrency(financials.netRevenueFromSale || 0)} />
                              </>
                            )}
                            <ReportRow label="Costi di Manutenzione (1° anno)" value={formatCurrency(-financials.annualOpex)} subtle />
                            <ReportRow label="Utile Netto (1° anno)" value={formatCurrency(financials.annualProfit)} />
                        </div>
                    </ReportSection>

                    <ReportSection title="Flusso di Cassa Cumulativo">
                        <InfoBox type="success" title="Come interpretare questo grafico">
                            <p>Il grafico mostra l'accumulo dei guadagni nel tempo. Parti da un valore negativo pari all'investimento iniziale. Anno dopo anno, i risparmi in bolletta e i ricavi dalla vendita dell'energia riducono questo deficit. Il punto in cui la linea attraversa lo zero rappresenta il <strong>Tempo di Rientro</strong>: da quel momento in poi, tutto è profitto. La linea continua a salire fino al termine della vita utile dell'impianto ({inputs.usefulLife} anni).</p>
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

                    <ReportSection title="Dettaglio Analisi Economica">
                        <div className="space-y-6">
                            {/* Tassazione Energia Venduta */}
                            <div className="border-l-4 border-blue-600 pl-4">
                                <h4 className="font-bold text-gray-800 mb-2">Tassazione sull'Energia Venduta</h4>
                                <div className="text-sm text-gray-700 space-y-2">
                                    <p>
                                        L'energia in eccesso immessa in rete genera un ricavo che è soggetto a tassazione secondo la normativa vigente:
                                    </p>
                                    {inputs.customerType === 'persona_fisica' && (inputs.useMultipleArrays ? inputs.pvArrays.reduce((sum, arr) => sum + arr.pvSize, 0) : inputs.pvSize) < 20 ? (
                                        <div className="bg-gray-50 p-3 rounded">
                                            <p className="font-semibold mb-1">Regime Persona Fisica (impianto &lt; 20 kW):</p>
                                            <ul className="list-disc list-inside space-y-1 ml-2">
                                                <li>Ritiro Dedicato con tassazione IRPEF come "reddito diverso"</li>
                                                <li>Aliquota IRPEF applicata: <strong>{inputs.irpefBracket}%</strong></li>
                                                <li>Ricavo lordo primo anno: <strong>{formatCurrency(financials.grossRevenueFromSale)}</strong></li>
                                                <li>Imposte primo anno: <strong>{formatCurrency(financials.taxOnEnergySold)}</strong></li>
                                                <li>Ricavo netto primo anno: <strong>{formatCurrency(financials.netRevenueFromSale)}</strong></li>
                                            </ul>
                                        </div>
                                    ) : (
                                        <div className="bg-gray-50 p-3 rounded">
                                            <p className="font-semibold mb-1">Regime Persona Giuridica o impianto ≥ 20 kW:</p>
                                            <ul className="list-disc list-inside space-y-1 ml-2">
                                                <li>Ritenuta d'acconto GSE: <strong>4%</strong></li>
                                                <li>IRES sul reddito d'impresa: <strong>24%</strong></li>
                                                <li>Tassazione totale: <strong>28%</strong></li>
                                                <li>Ricavo lordo primo anno: <strong>{formatCurrency(financials.grossRevenueFromSale)}</strong></li>
                                                <li>Imposte primo anno: <strong>{formatCurrency(financials.taxOnEnergySold)}</strong></li>
                                                <li>Ricavo netto primo anno: <strong>{formatCurrency(financials.netRevenueFromSale)}</strong></li>
                                            </ul>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Spese di Manutenzione */}
                            <div className="border-l-4 border-green-600 pl-4">
                                <h4 className="font-bold text-gray-800 mb-2">Spese di Manutenzione Annua (O&M)</h4>
                                <div className="text-sm text-gray-700 space-y-2">
                                    <p>
                                        Le spese operative e di manutenzione (O&M) sono necessarie per garantire le prestazioni ottimali dell'impianto:
                                    </p>
                                    <div className="bg-gray-50 p-3 rounded">
                                        <ul className="list-disc list-inside space-y-1 ml-2">
                                            <li>Percentuale O&M: <strong>{inputs.opexPercentage}% annuo</strong> sul costo impianto</li>
                                            <li>Costo O&M primo anno: <strong>{formatCurrency(financials.annualOpex)}</strong></li>
                                            <li>Inflazione O&M: <strong>{inputs.opexInflation}% annuo</strong></li>
                                        </ul>
                                        <p className="mt-2 text-xs text-gray-600">
                                            Le spese O&M includono: pulizia pannelli, verifiche tecniche periodiche, monitoraggio prestazioni, assicurazione, e piccole riparazioni.
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {/* Sostituzioni Programmate */}
                            <div className="border-l-4 border-orange-600 pl-4">
                                <h4 className="font-bold text-gray-800 mb-2">Sostituzioni Programmate</h4>
                                <div className="text-sm text-gray-700 space-y-2">
                                    <p>
                                        Durante la vita utile dell'impianto sono previste sostituzioni di componenti che hanno una durata inferiore:
                                    </p>
                                    <div className="bg-gray-50 p-3 rounded space-y-3">
                                        <div>
                                            <p className="font-semibold mb-1">Inverter:</p>
                                            <ul className="list-disc list-inside space-y-1 ml-2">
                                                <li>Vita media: circa 10-15 anni</li>
                                                <li>Anno sostituzione previsto: <strong>Anno {inputs.inverterReplacementYear}</strong></li>
                                                <li>Costo sostituzione: <strong>{formatCurrency(inputs.inverterReplacementCost)}</strong></li>
                                            </ul>
                                        </div>
                                        {inputs.hasBattery && (
                                            <div>
                                                <p className="font-semibold mb-1">Sistema di Accumulo (Batteria):</p>
                                                <ul className="list-disc list-inside space-y-1 ml-2">
                                                    <li>Vita media: circa 10-12 anni</li>
                                                    <li>Anno sostituzione previsto: <strong>Anno {inputs.batteryReplacementYear}</strong></li>
                                                    <li>Costo sostituzione: <strong>{formatCurrency(inputs.batteryReplacementCost)}</strong></li>
                                                </ul>
                                            </div>
                                        )}
                                        <p className="text-xs text-gray-600 mt-2">
                                            I pannelli fotovoltaici hanno una vita utile di 25-30 anni e non richiedono sostituzioni nel periodo di analisi.
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {/* Parametri Finanziari */}
                            <div className="border-l-4 border-indigo-600 pl-4">
                                <h4 className="font-bold text-gray-800 mb-2">Parametri Finanziari dell'Analisi</h4>
                                <div className="text-sm text-gray-700 space-y-2">
                                    <div className="bg-gray-50 p-3 rounded">
                                        <ul className="list-disc list-inside space-y-1 ml-2">
                                            <li>Vita utile impianto: <strong>{inputs.usefulLife} anni</strong></li>
                                            <li>Tasso di sconto: <strong>{inputs.discountRate}%</strong> (per calcolo VAN)</li>
                                            <li>Degrado annuo pannelli: <strong>{inputs.pvDegradation}%</strong></li>
                                            <li>Crescita prezzo energia: <strong>{inputs.energyPriceGrowth}% annuo</strong></li>
                                            <li>Valore residuo impianto: <strong>{inputs.residualValuePercentage}%</strong> del costo iniziale</li>
                                            {inputs.bonusType === 'detrazione' && (
                                                <li>Detrazione fiscale: <strong>{inputs.taxDeductionPercentage}%</strong> in {inputs.taxDeductionYears} anni</li>
                                            )}
                                            {inputs.bonusType === 'sconto_fattura' && (
                                                <li>Sconto in fattura: <strong>{inputs.invoiceDiscountPercentage}%</strong></li>
                                            )}
                                        </ul>
                                    </div>
                                </div>
                            </div>

                            {/* Composizione Investimento */}
                            <div className="border-l-4 border-purple-600 pl-4">
                                <h4 className="font-bold text-gray-800 mb-2">Composizione Investimento Iniziale</h4>
                                <div className="text-sm text-gray-700 space-y-2">
                                    <div className="bg-gray-50 p-3 rounded">
                                        <ul className="list-disc list-inside space-y-1 ml-2">
                                            <li>Costo impianto (IVA esclusa): <strong>{formatCurrency(financials.totalCapex)}</strong></li>
                                            <li>IVA ({inputs.vatRate}%): <strong>{formatCurrency(financials.capexWithVat - financials.totalCapex)}</strong></li>
                                            <li>Costo totale con IVA: <strong>{formatCurrency(financials.capexWithVat)}</strong></li>
                                            {inputs.bonusType === 'sconto_fattura' && (
                                                <>
                                                    <li>Sconto in fattura ({inputs.invoiceDiscountPercentage}%): <strong>{formatCurrency(financials.capexWithVat * (inputs.invoiceDiscountPercentage / 100))}</strong></li>
                                                    <li className="font-semibold text-gray-900">Investimento netto effettivo: <strong>{formatCurrency(financials.netInvestment)}</strong></li>
                                                </>
                                            )}
                                            {inputs.bonusType === 'detrazione' && (
                                                <li className="font-semibold text-gray-900">Investimento netto (da recuperare in {inputs.taxDeductionYears} anni): <strong>{formatCurrency(financials.netInvestment)}</strong></li>
                                            )}
                                            {inputs.bonusType === 'nessuno' && (
                                                <li className="font-semibold text-gray-900">Investimento netto: <strong>{formatCurrency(financials.netInvestment)}</strong></li>
                                            )}
                                        </ul>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </ReportSection>

                    <ReportSection title="Glossario degli Indicatori">
                        <div className="space-y-6 text-sm">
                            <div className="pl-4" style={{ borderLeft: '4px solid #666' }}>
                                <h5 className="font-bold text-gray-800 mb-2">Tempo di Rientro (Payback Period)</h5>
                                <p className="text-gray-700 leading-relaxed">
                                    Rappresenta il numero di anni necessari per recuperare l'investimento iniziale attraverso i risparmi e i ricavi generati dall'impianto.
                                    Un payback inferiore a 10 anni è generalmente considerato ottimo per un impianto fotovoltaico residenziale.
                                    Questo indicatore è semplice da comprendere ma non tiene conto del valore temporale del denaro.
                                </p>
                            </div>

                            <div className="pl-4" style={{ borderLeft: '4px solid #666' }}>
                                <h5 className="font-bold text-gray-800 mb-2">Valore Attuale Netto (VAN / NPV)</h5>
                                <p className="text-gray-700 leading-relaxed">
                                    Misura il valore attuale di tutti i flussi di cassa futuri generati dall'impianto, scontati al tasso di attualizzazione scelto.
                                    Un VAN positivo indica che il progetto genera valore economico. Maggiore è il VAN, più redditizio è l'investimento.
                                    Il VAN tiene conto del valore temporale del denaro, rendendo i flussi futuri comparabili con l'investimento iniziale.
                                </p>
                            </div>

                            <div className="pl-4" style={{ borderLeft: '4px solid #666' }}>
                                <h5 className="font-bold text-gray-800 mb-2">Tasso Interno di Rendimento (TIR / IRR)</h5>
                                <p className="text-gray-700 leading-relaxed">
                                    È il tasso di rendimento annuale effettivo dell'investimento. Rappresenta il tasso di sconto che rende il VAN uguale a zero.
                                    Può essere confrontato con tassi di rendimento alternativi (es. investimenti finanziari, rendimenti obbligazionari).
                                    Un TIR superiore al 5-6% è generalmente considerato soddisfacente per investimenti in energie rinnovabili.
                                </p>
                            </div>

                            <div className="pl-4" style={{ borderLeft: '4px solid #666' }}>
                                <h5 className="font-bold text-gray-800 mb-2">Autoconsumo e Autosufficienza</h5>
                                <p className="text-gray-700 leading-relaxed">
                                    <strong>Autoconsumo:</strong> Percentuale di energia prodotta dall'impianto che viene effettivamente consumata. Più è alto, maggiore è il risparmio economico.
                                    <br /><strong>Autosufficienza:</strong> Percentuale del fabbisogno energetico coperto dall'impianto fotovoltaico.
                                    L'aggiunta di un sistema di accumulo aumenta significativamente entrambi questi indicatori.
                                </p>
                            </div>

                            <div className="pl-4" style={{ borderLeft: '4px solid #666' }}>
                                <h5 className="font-bold text-gray-800 mb-2">Risparmio Energetico Annuo</h5>
                                <p className="text-gray-700 leading-relaxed">
                                    Rappresenta il valore economico annuale risparmiato grazie all'autoproduzione di energia elettrica.
                                    Include sia l'energia autoconsumata direttamente sia i ricavi dalla vendita dell'energia immessa in rete.
                                    Questo valore tende ad aumentare nel tempo a causa della crescita prevista del costo dell'energia.
                                </p>
                            </div>

                            <div className="pl-4" style={{ borderLeft: '4px solid #666' }}>
                                <h5 className="font-bold text-gray-800 mb-2">Perdite di Sistema</h5>
                                <p className="text-gray-700 leading-relaxed">
                                    Rappresentano la differenza tra l'energia teorica producibile dai pannelli e quella effettivamente utilizzabile. Includono: perdite dell'inverter (conversione DC/AC), resistenza dei cavi, disaccoppiamento tra moduli, sporcizia sui pannelli, e perdite termiche. Tipicamente si attestano tra il 10% e il 14%. Una progettazione accurata minimizza queste perdite.
                                </p>
                            </div>

                            <div className="pl-4" style={{ borderLeft: '4px solid #666' }}>
                                <h5 className="font-bold text-gray-800 mb-2">Degrado dei Pannelli</h5>
                                <p className="text-gray-700 leading-relaxed">
                                    I pannelli fotovoltaici perdono gradualmente efficienza nel tempo, tipicamente dello 0.5-0.8% all'anno. Dopo 25 anni, un pannello produce ancora circa l'80-85% della sua capacità iniziale. Le garanzie dei produttori coprono generalmente questo degrado con soglie minime garantite.
                                </p>
                            </div>

                            <div className="pl-4" style={{ borderLeft: '4px solid #666' }}>
                                <h5 className="font-bold text-gray-800 mb-2">Ottimizzatori di Potenza</h5>
                                <p className="text-gray-700 leading-relaxed">
                                    Dispositivi installati su ogni pannello che ottimizzano individualmente la produzione, particolarmente utili in caso di ombreggiamento parziale o orientamenti diversi. Riducono le perdite da ombreggiamento fino al 70%, aumentando significativamente la produzione complessiva dell'impianto in condizioni non ottimali.
                                </p>
                            </div>

                            <div className="pl-4" style={{ borderLeft: '4px solid #666' }}>
                                <h5 className="font-bold text-gray-800 mb-2">Sistema di Accumulo (Batteria)</h5>
                                <p className="text-gray-700 leading-relaxed">
                                    Permette di immagazzinare l'energia prodotta durante il giorno per utilizzarla nelle ore serali o notturne, aumentando l'autoconsumo e l'autosufficienza energetica. Particolarmente vantaggioso per utenze con consumi concentrati nelle ore serali. La capacità ottimale è generalmente compresa tra il 50% e il 100% del consumo giornaliero.
                                </p>
                            </div>
                        </div>
                    </ReportSection>

                    <footer className="mt-10 pt-6 border-t-2 border-gray-300 text-xs text-gray-600 break-inside-avoid">
                        <h4 className="font-bold text-sm text-gray-700 mb-3">Appendice Metodologica</h4>
                        <p className="leading-relaxed">
                            I calcoli sono basati su un modello di simulazione oraria per 365 giorni. La produzione FV è distribuita secondo un profilo solare tipico per la località. I consumi sono distribuiti dinamicamente in base alle caratteristiche dell'utenza. L'analisi finanziaria proietta i flussi di cassa per la vita utile dell'impianto ({inputs.usefulLife} anni), considerando: degrado moduli ({inputs.pvDegradation}%/anno), crescita prezzo energia ({inputs.energyPriceGrowth}%/anno), inflazione O&M ({inputs.opexInflation}%/anno), costi di sostituzione componenti e un valore residuo finale del {inputs.residualValuePercentage}%. Il payback period è calcolato sui flussi di cassa. Il VAN e il TIR sono calcolati sui flussi di cassa attualizzati. Questo documento costituisce una stima preliminare e non un'offerta vincolante.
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

export default PrintableReport;
