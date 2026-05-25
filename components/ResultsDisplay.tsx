import React, { useEffect } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend, AreaChart, Area, XAxis, YAxis, CartesianGrid, ReferenceLine } from 'recharts';
import type { CalculationResult } from '../types';

interface ResultsDisplayProps {
  result: CalculationResult | null;
}

const FinancialKpi: React.FC<{ icon: React.ReactNode; value: string; label: string; description: string; color?: string }> = ({ icon, value, label, description, color = 'yellow' }) => {
    const colorClasses = {
        yellow: 'bg-yellow-100 text-yellow-600 border-yellow-200',
        green: 'bg-green-100 text-green-600 border-green-200',
        blue: 'bg-blue-100 text-blue-600 border-blue-200',
    };

    return (
        <div className="flex items-start p-4 bg-white rounded-lg shadow-sm border-2 hover:shadow-md transition-shadow">
            <div className={`flex-shrink-0 w-12 h-12 flex items-center justify-center rounded-full ${colorClasses[color as keyof typeof colorClasses]}`}>
                {icon}
            </div>
            <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">{label}</p>
                <p className="text-2xl font-bold text-gray-800">{value}</p>
                <p className="text-xs text-gray-400 mt-1">{description}</p>
            </div>
        </div>
    );
};


const FinancialRow: React.FC<{ label: string; value: string; isSubtle?: boolean }> = ({ label, value, isSubtle }) => (
     <div className="flex justify-between items-center py-2.5 px-3 rounded-md odd:bg-gray-50/50">
        <span className={`text-sm ${isSubtle ? 'text-gray-500' : 'font-medium text-gray-700'}`}>{label}</span>
        <span className={`text-sm font-semibold ${isSubtle ? 'text-gray-600' : 'text-brand-blue'}`}>{value}</span>
    </div>
)


const ResultsDisplay: React.FC<ResultsDisplayProps> = ({ result }) => {
  // Force Recharts to recalculate dimensions when component becomes visible
  useEffect(() => {
    window.dispatchEvent(new Event('resize'));
  }, []);

  if (!result) {
    return (
      <div className="flex items-center justify-center h-full p-8 text-center bg-white rounded-lg shadow-md min-h-[500px]">
        <div className="text-gray-500">
          <svg xmlns="http://www.w3.org/2000/svg" className="mx-auto h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
          <h2 className="mt-2 text-xl font-medium">Pronto per il calcolo</h2>
          <p className="mt-1 text-sm">Compila i dati nel modulo a sinistra e premi "Calcola ROI" per visualizzare i risultati.</p>
        </div>
      </div>
    );
  }

  const { inputs, kpis, energyFlows, financials } = result;

  const formatCurrency = (value: number) => new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(value);
  const formatNumber = (value: number) => new Intl.NumberFormat('it-IT', { maximumFractionDigits: 0 }).format(value);

  // Data for Donut Charts
  const selfSufficiencyData = [
    { name: 'Autoprodotta (FV + Batteria)', value: energyFlows.directSelfConsumption + energyFlows.fromBatteryToLoad },
    { name: 'Prelevata da Rete', value: energyFlows.gridWithdrawal },
  ];
  const selfConsumptionData = [
    { name: 'Autoconsumata', value: energyFlows.directSelfConsumption + energyFlows.fromBatteryToLoad },
    { name: 'Immessa in Rete', value: energyFlows.gridInjection },
  ];
  const COLORS_ENERGY_SOURCE = ['#10b981', '#ef4444'];
  const COLORS_PRODUCTION_DEST = ['#34d399', '#f97316'];
  
  // Data for Cash Flow Chart
  const cumulativeCashFlowData = financials.annualCashFlow.reduce((acc, cf, index) => {
    const prevCumulative = acc.length > 0 ? acc[acc.length - 1].cumulative : -financials.netInvestment;
    acc.push({
      year: index + 1,
      flow: cf,
      cumulative: prevCumulative + cf,
    });
    return acc;
  }, [] as { year: number; flow: number; cumulative: number }[]);


  return (
    <div className="p-2 sm:p-4 md:p-6 lg:p-8 space-y-4 sm:space-y-6 bg-slate-50 rounded-lg overflow-x-hidden">
        {/* KPI Hero Section */}
        <div className="bg-white p-3 sm:p-6 rounded-xl shadow-lg border-l-4 border-brand-yellow overflow-x-hidden">
            <h3 className="text-base sm:text-xl font-bold text-brand-blue mb-3 sm:mb-4">Indicatori Chiave di Prestazione (KPI) Finanziari</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                 <FinancialKpi
                    icon={<svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>}
                    label="Tempo di Rientro (Payback)"
                    value={financials.paybackPeriod ? `${financials.paybackPeriod.toFixed(1)} Anni` : '> 25 Anni'}
                    description="Tempo necessario per recuperare l'investimento iniziale."
                    color="yellow"
                />
                 <FinancialKpi
                    icon={<svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" /></svg>}
                    label="Valore Attuale Netto (VAN)"
                    value={formatCurrency(financials.npv)}
                    description={`Ricchezza generata dal progetto, attualizzata al ${inputs.discountRate}%.`}
                    color="green"
                />
                <FinancialKpi
                    icon={<svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" /></svg>}
                    label="Tasso Interno di Rendimento (TIR)"
                    value={financials.irr ? `${financials.irr.toFixed(2)}%` : 'N/A'}
                    description="Tasso di rendimento annualizzato dell'investimento."
                    color="blue"
                />
            </div>
        </div>

        {/* Energy Flows Section */}
        {inputs.projectType !== 'cessione' && (
        <div className="bg-white p-3 sm:p-4 md:p-6 rounded-xl shadow-lg">
             <h3 className="text-lg sm:text-xl font-bold text-brand-blue mb-4">Flussi Energetici Annuali</h3>
             <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
                 <div className="text-center">
                    <h4 className="font-semibold text-gray-700 mb-3 text-sm sm:text-base">Da Dove Viene la Tua Energia?</h4>
                    <div className="flex justify-center items-center w-full" style={{ height: '300px' }}>
                        <PieChart width={420} height={300}>
                            <Pie data={selfSufficiencyData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={50} outerRadius={70} fill="#8884d8" paddingAngle={5}>
                                {selfSufficiencyData.map((entry, index) => <Cell key={`cell-${index}`} fill={COLORS_ENERGY_SOURCE[index % COLORS_ENERGY_SOURCE.length]} />)}
                            </Pie>
                            <Tooltip formatter={(value: number) => `${formatNumber(value)} kWh`} />
                            <Legend iconSize={8} wrapperStyle={{ fontSize: '11px' }} />
                            <text x="50%" y="45%" textAnchor="middle" dominantBaseline="middle" style={{ fontSize: '28px', fontWeight: 'bold', fill: '#10b981' }}>
                                {`${kpis.selfSufficiency.toFixed(1)}%`}
                            </text>
                            <text x="50%" y="55%" textAnchor="middle" style={{ fontSize: '11px', fill: '#6b7280' }}>
                                Autosufficienza
                            </text>
                        </PieChart>
                    </div>
                </div>
                 <div className="text-center">
                    <h4 className="font-semibold text-gray-700 mb-3 text-sm sm:text-base">Dove Va la Tua Produzione?</h4>
                    <div className="flex justify-center items-center w-full" style={{ height: '300px' }}>
                        <PieChart width={420} height={300}>
                            <Pie data={selfConsumptionData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={50} outerRadius={70} fill="#82ca9d" paddingAngle={5}>
                                {selfConsumptionData.map((entry, index) => <Cell key={`cell-${index}`} fill={COLORS_PRODUCTION_DEST[index % COLORS_PRODUCTION_DEST.length]} />)}
                            </Pie>
                            <Tooltip formatter={(value: number) => `${formatNumber(value)} kWh`}/>
                            <Legend iconSize={8} wrapperStyle={{ fontSize: '11px' }} />
                            <text x="50%" y="45%" textAnchor="middle" dominantBaseline="middle" style={{ fontSize: '28px', fontWeight: 'bold', fill: '#2563eb' }}>
                                {`${kpis.selfConsumption.toFixed(1)}%`}
                            </text>
                             <text x="50%" y="55%" textAnchor="middle" style={{ fontSize: '11px', fill: '#6b7280' }}>
                                Autoconsumo
                            </text>
                        </PieChart>
                    </div>
                </div>
             </div>
        </div>
        )}

        {/* Cessione Diretta Info Section */}
        {inputs.projectType === 'cessione' && (
        <div className="bg-gradient-to-br from-green-50 to-emerald-50 p-6 rounded-xl shadow-lg border-2 border-green-200">
            <div className="flex items-start gap-4">
                <div className="flex-shrink-0 w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
                    <span className="text-3xl">🟢</span>
                </div>
                <div className="flex-1">
                    <h3 className="text-xl font-bold text-green-900 mb-2">Cessione Diretta - Vendita Totale Produzione</h3>
                    <p className="text-green-800 mb-4">
                        In questa configurazione, il 100% dell'energia prodotta viene venduta.
                        Non è previsto autoconsumo né prelievo dalla rete.
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-white rounded-lg p-4 border border-green-200">
                        <div className="text-center">
                            <div className="text-sm text-gray-600 mb-1">Produzione Annua</div>
                            <div className="text-2xl font-bold text-green-700">{formatNumber(energyFlows.totalPvGeneration)} kWh</div>
                        </div>
                        <div className="text-center">
                            <div className="text-sm text-gray-600 mb-1">Venduta alla Rete</div>
                            <div className="text-2xl font-bold text-blue-600">{formatNumber(energyFlows.totalPvGeneration)} kWh</div>
                        </div>
                        <div className="text-center">
                            <div className="text-sm text-gray-600 mb-1">% Venduta</div>
                            <div className="text-2xl font-bold text-green-600">100%</div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
        )}

        {/* Taxation Details Section for Cessione Diretta */}
        {inputs.projectType === 'cessione' && financials.taxationDetails && (
        <div className="bg-white p-6 rounded-xl shadow-lg border-l-4 border-orange-400">
            <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center">
                    <span className="text-2xl">📊</span>
                </div>
                <div>
                    <h3 className="text-xl font-bold text-gray-800">Dettagli Tassazione Energia Venduta</h3>
                    <p className="text-sm text-gray-600">Regime fiscale applicato e imposte stimate</p>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                <div className="bg-gray-50 rounded-lg p-4">
                    <div className="text-sm text-gray-600 mb-1">Regime Fiscale</div>
                    <div className="text-lg font-bold text-gray-800">{financials.taxationDetails.regimeFiscale}</div>
                </div>
                <div className="bg-gray-50 rounded-lg p-4">
                    <div className="text-sm text-gray-600 mb-1">Base Imponibile</div>
                    <div className="text-lg font-bold text-gray-800">{formatCurrency(financials.taxationDetails.baseImponibile)}</div>
                </div>
                <div className="bg-gray-50 rounded-lg p-4">
                    <div className="text-sm text-gray-600 mb-1">Imposte Annue</div>
                    <div className="text-lg font-bold text-orange-600">{formatCurrency(financials.taxationDetails.imposteAnnue)}</div>
                </div>
            </div>

            {(financials.taxationDetails.quotaNonTassata !== undefined || financials.taxationDetails.quotaTassata !== undefined) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                    {financials.taxationDetails.quotaNonTassata !== undefined && (
                        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                            <div className="text-sm text-green-700 mb-1">Quota Non Tassata (Reddito Agrario)</div>
                            <div className="text-lg font-bold text-green-800">{formatNumber(financials.taxationDetails.quotaNonTassata)} kWh</div>
                        </div>
                    )}
                    {financials.taxationDetails.quotaTassata !== undefined && (
                        <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
                            <div className="text-sm text-orange-700 mb-1">Quota Tassata (Oltre Soglia)</div>
                            <div className="text-lg font-bold text-orange-800">{formatNumber(financials.taxationDetails.quotaTassata)} kWh</div>
                        </div>
                    )}
                </div>
            )}

            {financials.taxationDetails.note && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <p className="text-sm text-blue-800">{financials.taxationDetails.note}</p>
                </div>
            )}
        </div>
        )}

        {/* Financial Details Section */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
            <div className="lg:col-span-2 bg-white p-6 rounded-xl shadow-lg">
                 <div className="flex items-center mb-4">
                    <div className="w-8 h-8 flex items-center justify-center bg-red-100 text-red-600 rounded-full mr-3">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" /></svg>
                    </div>
                    <h3 className="text-xl font-bold text-brand-blue">Investimento</h3>
                </div>
                <div className="space-y-1">
                    <FinancialRow label="Costo Impianto (IVA escl.)" value={formatCurrency(financials.totalCapex)} />
                    <FinancialRow label={`IVA (${inputs.vatRate}%)`} value={formatCurrency(financials.capexWithVat - financials.totalCapex)} isSubtle/>
                    <FinancialRow label="Investimento Lordo" value={formatCurrency(financials.capexWithVat)} />
                    {inputs.bonusType === 'fondo_perduto' && <FinancialRow label="Contributo a Fondo Perduto" value={formatCurrency(-inputs.grantAmount)} />}
                    {inputs.bonusType === 'detrazione' && <FinancialRow label="Bonus Fiscale" value={`Detrazione ${inputs.taxDeductionPercentage}% in ${inputs.taxDeductionYears} anni`} isSubtle/>}
                    <div className="border-t my-2"></div>
                    <FinancialRow label="Investimento Netto Iniziale" value={formatCurrency(financials.netInvestment)} />
                </div>
            </div>
            <div className="lg:col-span-3 bg-white p-6 rounded-xl shadow-lg">
                 <div className="flex items-center mb-4">
                    <div className="w-8 h-8 flex items-center justify-center bg-green-100 text-green-600 rounded-full mr-3">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" /></svg>
                    </div>
                    <h3 className="text-xl font-bold text-brand-blue">Rendimenti</h3>
                </div>
                 <div className="space-y-1">
                    {inputs.projectType === 'cessione' ? (
                      <>
                        <div className="bg-green-50 border border-green-200 rounded p-2 mb-2">
                          <p className="text-xs text-green-800 font-medium">🟢 Cessione Diretta - Vendita totale produzione</p>
                        </div>
                        <FinancialRow label="Ricavi Lordi da Vendita Energia" value={formatCurrency(financials.grossRevenueFromSale || 0)} />
                        {financials.incentiveRevenue && financials.incentiveRevenue > 0 && (
                          <FinancialRow label="Incentivi Aggiuntivi" value={formatCurrency(financials.incentiveRevenue)} isSubtle />
                        )}
                        {financials.taxationDetails && (
                          <FinancialRow
                            label={`Tasse su Energia Venduta (${financials.taxationDetails.regimeFiscale})`}
                            value={formatCurrency(-financials.taxationDetails.imposteAnnue)}
                            isSubtle
                          />
                        )}
                        <FinancialRow label="Ricavi Netti da Vendita" value={formatCurrency(financials.annualRevenue)} />
                      </>
                    ) : (
                      <>
                        <FinancialRow label="Risparmio Annuo in Bolletta" value={formatCurrency(financials.annualSavings)} />
                        {financials.grossRevenueFromSale !== undefined && financials.grossRevenueFromSale > 0 && (
                          <>
                            <FinancialRow label="Ricavi Lordi da Vendita Energia" value={formatCurrency(financials.grossRevenueFromSale)} isSubtle />
                            {financials.taxOnEnergySold !== undefined && financials.taxOnEnergySold > 0 && (() => {
                              const totalPvSize = inputs.useMultipleArrays
                                ? inputs.pvArrays.reduce((sum, arr) => sum + arr.pvSize, 0)
                                : inputs.pvSize;
                              const nominalPower = Math.min(totalPvSize, inputs.inverterSize);
                              const taxLabel = inputs.customerType === 'persona_fisica' && nominalPower < 20
                                ? `IRPEF ${inputs.irpefBracket}%`
                                : 'IRES 24% + Rit. 4%';
                              return (
                                <FinancialRow
                                  label={`Tasse su Energia Venduta (${taxLabel})`}
                                  value={formatCurrency(-financials.taxOnEnergySold)}
                                  isSubtle
                                />
                              );
                            })()}
                            <FinancialRow label="Ricavi Netti da Vendita" value={formatCurrency(financials.netRevenueFromSale || 0)} />
                          </>
                        )}
                      </>
                    )}
                    <FinancialRow label="Costi di Manutenzione (1° anno)" value={formatCurrency(-financials.annualOpex)} isSubtle/>
                     <div className="border-t my-2"></div>
                    <FinancialRow label="Utile Netto (1° anno)" value={formatCurrency(financials.annualProfit)} />
                    <FinancialRow label={`Utile Totale a ${inputs.usefulLife} anni`} value={formatCurrency(financials.totalProfit)} />
                 </div>
            </div>
        </div>

        {/* Cash Flow Chart Section */}
        <div className="bg-white p-3 sm:p-4 md:p-6 rounded-xl shadow-lg">
            <h3 className="text-lg sm:text-xl font-bold text-brand-blue mb-4">Flusso di Cassa Cumulativo a {inputs.usefulLife} anni</h3>
            <div className="flex justify-center items-center w-full overflow-x-auto" style={{ height: '340px' }}>
                  <AreaChart width={800} height={340} data={cumulativeCashFlowData} margin={{ top: 10, right: 10, left: 0, bottom: 30 }}>
                      <defs>
                          <linearGradient id="colorProfit" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#10b981" stopOpacity={0.8}/>
                              <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                          </linearGradient>
                          <linearGradient id="colorLoss" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#ef4444" stopOpacity={0.8}/>
                              <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                          </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="year" label={{ value: 'Anno', position: 'insideBottom', offset: -5 }} tick={{ fontSize: 12 }} />
                      <YAxis tickFormatter={(value) => formatCurrency(value)} width={70} tick={{ fontSize: 11 }} />
                      <Tooltip
                          formatter={(value: number, name) => [formatCurrency(value), name === 'cumulative' ? 'Flusso Cumulativo' : 'Flusso Annuo']}
                          labelFormatter={(label) => `Anno ${label}`}
                          contentStyle={{ fontSize: 12 }}
                      />
                      <ReferenceLine y={0} stroke="#6b7280" strokeDasharray="3 3"/>
                      <Area type="monotone" dataKey="cumulative" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorProfit)" />
                  </AreaChart>
            </div>
        </div>
    </div>
  );
};

export default ResultsDisplay;
