import React, { useEffect, useState } from 'react';
import { customersService, Customer } from '../services/customersService';
import { quotesService, Quote } from '../services/quotesService';
import { authService, supabase } from '../services/authService';
import { siteSurveyService, SiteSurvey } from '../services/siteSurveyService';
import { getCERProjects, deleteCERProject } from '../src/cer/services/cerService';
import { CERProject } from '../src/cer/types';
import UserProfile from './UserProfile';
import SiteSurveyEditor from './SiteSurveyEditor';
import PrintableSiteSurvey from './PrintableSiteSurvey';
import AdminStatistics from './AdminStatistics';
import Logo from './Logo';
import { SupportRequestModal } from './SupportRequestModal';

interface CustomersDashboardProps {
  onCreateNew: () => void;
  onOpenAnalysis: (customerId: string) => void;
  onOpenQuote: (customerId: string) => void;
  onPrintAnalysis: (quote: Quote) => void;
  onPrintQuote: (quote: Quote) => void;
  onEditQuote?: (quote: Quote) => void;
  onOpenDesignAssist?: (quote: Quote) => void;
  onOpenCER?: (projectId: string) => void;
  onEditCER?: (projectId: string) => void;
  refreshTrigger?: number;
}

const CustomersDashboard: React.FC<CustomersDashboardProps> = ({
  onCreateNew,
  onOpenAnalysis,
  onOpenQuote,
  onPrintAnalysis,
  onPrintQuote,
  onEditQuote,
  onOpenDesignAssist,
  onOpenCER,
  onEditCER,
  refreshTrigger,
}) => {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [cerProjects, setCerProjects] = useState<CERProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [userEmail, setUserEmail] = useState('');
  const [showProfile, setShowProfile] = useState(false);
  const [customerQuoteCounts, setCustomerQuoteCounts] = useState<Record<string, number>>({});
  const [customerQuotes, setCustomerQuotes] = useState<Record<string, Quote[]>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [customerSurveys, setCustomerSurveys] = useState<Record<string, SiteSurvey | null>>({});
  const [editingSurveyCustomerId, setEditingSurveyCustomerId] = useState<string | null>(null);
  const [printingSurvey, setPrintingSurvey] = useState<{ survey: SiteSurvey; customer: Customer } | null>(null);
  const [selectedCustomers, setSelectedCustomers] = useState<Set<string>>(new Set());
  const [isAdmin, setIsAdmin] = useState(false);
  const [activeTab, setActiveTab] = useState<'customers' | 'admin'>('customers');
  const [showSupportModal, setShowSupportModal] = useState(false);
  const [userProfile, setUserProfile] = useState<any>(null);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [viewingUserId, setViewingUserId] = useState<string | null>(null);
  const [viewingUserCustomers, setViewingUserCustomers] = useState<Customer[]>([]);

  useEffect(() => {
    if (viewingUserId) {
      loadCustomers(viewingUserId);
    } else {
      loadCustomers();
    }
    loadCERProjects();
    loadUserInfo();
  }, [refreshTrigger, viewingUserId]);

  const loadCERProjects = async () => {
    try {
      const projects = await getCERProjects();
      setCerProjects(projects);
    } catch (error) {
      console.error('Error loading CER projects:', error);
    }
  };

  const loadUserInfo = async () => {
    try {
      const user = await authService.getCurrentUser();
      if (user) {
        setCurrentUser(user);
        setUserEmail(user.email || '');

        const profile = await authService.getProfile(user.id);
        setUserProfile(profile);
        if (profile?.is_admin === true) {
          setIsAdmin(true);
        }
      }
    } catch (error) {
      console.error('Error loading user:', error);
    }
  };

  const loadCustomers = async (userId?: string) => {
    try {
      setLoading(true);
      let customersList: Customer[];

      if (userId) {
        const { data, error } = await supabase
          .from('customers')
          .select('*')
          .eq('user_id', userId)
          .order('created_at', { ascending: false });

        if (error) throw error;
        customersList = data || [];
      } else {
        customersList = await customersService.getAll();
      }
      setCustomers(customersList);

      const counts: Record<string, number> = {};
      const quotesMap: Record<string, Quote[]> = {};
      const surveysMap: Record<string, SiteSurvey | null> = {};
      for (const customer of customersList) {
        const quotes = await customersService.getCustomerQuotes(customer.id);
        counts[customer.id] = quotes.length;
        quotesMap[customer.id] = quotes;
        const survey = await siteSurveyService.getByCustomerId(customer.id);
        surveysMap[customer.id] = survey;
      }
      setCustomerQuoteCounts(counts);
      setCustomerQuotes(quotesMap);
      setCustomerSurveys(surveysMap);
    } catch (error) {
      console.error('Error loading customers:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleSelection = (customerId: string, checked: boolean) => {
    setSelectedCustomers(prev => {
      const newSet = new Set(prev);
      if (checked) {
        newSet.add(customerId);
      } else {
        newSet.delete(customerId);
      }
      return newSet;
    });
  };

  const handleDeleteSelected = async () => {
    if (selectedCustomers.size === 0) return;

    const totalQuotes = Array.from(selectedCustomers).reduce((sum, id) => {
      return sum + (customerQuoteCounts[id] || 0);
    }, 0);

    const confirmMessage = totalQuotes > 0
      ? `Sei sicuro di voler eliminare ${selectedCustomers.size} progetto/i? Verranno eliminati anche ${totalQuotes} preventivo/i associato/i.`
      : `Sei sicuro di voler eliminare ${selectedCustomers.size} progetto/i?`;

    if (!confirm(confirmMessage)) return;

    try {
      for (const customerId of selectedCustomers) {
        await customersService.delete(customerId);
      }
      setSelectedCustomers(new Set());
      await loadCustomers();
    } catch (error) {
      console.error('Error deleting customers:', error);
      alert('Errore durante l\'eliminazione dei progetti');
    }
  };

  const handleDuplicateSelected = async () => {
    if (selectedCustomers.size === 0) return;

    if (!confirm(`Sei sicuro di voler duplicare ${selectedCustomers.size} progetto/i?`)) return;

    try {
      for (const customerId of selectedCustomers) {
        const customer = customers.find(c => c.id === customerId);
        if (!customer) continue;

        const newCustomer = await customersService.create({
          name: `${customer.name} (Copia)`,
          address: customer.address,
          city: customer.city,
          province: customer.province,
          postal_code: customer.postal_code,
          vat_number: customer.vat_number,
          email: customer.email,
          phone: customer.phone,
          notes: customer.notes
        });

        const quotes = customerQuotes[customerId] || [];
        for (const quote of quotes) {
          console.log('Duplicating quote:', quote.id, 'Title:', quote.title);
          console.log('Original input_data:', quote.input_data);
          console.log('Original result_data:', quote.result_data);
          console.log('Original installation_details:', quote.installation_details);

          const newQuote = await quotesService.createQuote({
            title: quote.title,
            customer_name: newCustomer.name,
            customer_id: newCustomer.id,
            input_data: quote.input_data,
            result_data: quote.result_data,
            status: quote.status,
            notes: quote.notes,
            installation_details: quote.installation_details
          });

          console.log('Created new quote:', newQuote.id);
          console.log('New quote input_data:', newQuote.input_data);
          console.log('New quote result_data:', newQuote.result_data);
          console.log('New quote installation_details:', newQuote.installation_details);

          // Copy all advanced quote fields (except quote_number which must be unique)
          await quotesService.updateQuote(newQuote.id, {
            quote_status: quote.quote_status,
            validity_days: quote.validity_days,
            issue_date: quote.issue_date,
            expiry_date: quote.expiry_date,
            custom_logo_url: quote.custom_logo_url,
            show_company_logo: quote.show_company_logo,
            site_summary: quote.site_summary,
            show_site_summary: quote.show_site_summary,
            global_discount_type: quote.global_discount_type,
            global_discount_value: quote.global_discount_value,
            profit_margin_percentage: quote.profit_margin_percentage,
            vat_rate: quote.vat_rate,
            subtotal: quote.subtotal,
            vat_amount: quote.vat_amount,
            total_amount: quote.total_amount,
            terms_and_conditions: quote.terms_and_conditions,
            payment_terms: quote.payment_terms,
            delivery_terms: quote.delivery_terms,
            warranties: quote.warranties,
            exclusions: quote.exclusions,
            internal_notes: quote.internal_notes,
            customer_notes: quote.customer_notes,
            executive_summary: quote.executive_summary,
            attachments: quote.attachments,
            quote_version: quote.quote_version,
            parent_quote_id: quote.parent_quote_id
          });
        }

        const survey = customerSurveys[customerId];
        if (survey) {
          const newSurvey = await siteSurveyService.create(newCustomer.id);
          const { id, customer_id, user_id, created_at, updated_at, ...surveyData } = survey;
          await siteSurveyService.update(newSurvey.id, surveyData);
        }
      }
      setSelectedCustomers(new Set());
      await loadCustomers();
    } catch (error) {
      console.error('Error duplicating customers:', error);
      alert('Errore durante la duplicazione dei progetti');
    }
  };

  const handleDelete = async (customerId: string) => {
    const customer = customers.find((c) => c.id === customerId);
    if (!customer) return;

    const confirmMessage =
      customerQuoteCounts[customerId] > 0
        ? `Sei sicuro di voler eliminare il progetto "${customer.name}"? Verranno eliminati anche ${customerQuoteCounts[customerId]} preventivo/i associato/i.`
        : `Sei sicuro di voler eliminare il progetto "${customer.name}"?`;

    if (!confirm(confirmMessage)) return;

    try {
      await customersService.delete(customerId);
      await loadCustomers();
    } catch (error) {
      console.error('Error deleting customer:', error);
      alert('Errore durante l\'eliminazione del progetto');
    }
  };

  const handleLogout = async () => {
    try {
      await authService.signOut();
      window.location.reload();
    } catch (error) {
      console.error('Error logging out:', error);
    }
  };

  const handleDownloadManual = () => {
    window.open('/manuals/Manuale_PV_Planner_PRO.pdf', '_blank');
  };

  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    return date.toLocaleString('it-IT', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const handleEditSurvey = (customerId: string) => {
    setEditingSurveyCustomerId(customerId);
  };

  const handlePrintSurvey = async (customer: Customer) => {
    let survey = customerSurveys[customer.id];
    if (!survey) {
      survey = await siteSurveyService.create(customer.id);
      setCustomerSurveys(prev => ({...prev, [customer.id]: survey}));
    }
    setPrintingSurvey({ survey, customer });
  };

  const handleViewUserDashboard = (userId: string) => {
    setViewingUserId(userId);
    setActiveTab('customers');
  };

  const handleBackToAllUsers = () => {
    setViewingUserId(null);
    setActiveTab('admin');
  };

  if (editingSurveyCustomerId) {
    return (
      <SiteSurveyEditor
        customerId={editingSurveyCustomerId}
        onClose={() => setEditingSurveyCustomerId(null)}
        onSave={() => {
          loadCustomers();
          setEditingSurveyCustomerId(null);
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-light-gray">
      <div className="bg-white border-b-2 border-gray-200 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="flex flex-col">
              <div className="flex items-center space-x-3">
                <Logo className="h-12 md:h-14 w-auto" />
                <div>
                  <h1 className="text-2xl md:text-3xl font-bold text-brand-blue">PV Planner PRO</h1>
                  <p className="text-xs text-gray-500 mt-0.5">Analisi tecnico-economica fotovoltaica</p>
                </div>
              </div>
            </div>
            <div className="flex flex-col md:flex-row items-start md:items-center gap-3 w-full md:w-auto">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-brand-blue rounded-full flex items-center justify-center text-white font-bold text-sm">
                  {userEmail.charAt(0).toUpperCase()}
                </div>
                <span className="text-sm text-gray-700 truncate max-w-[200px] md:max-w-none font-medium">{userEmail}</span>
              </div>
              <button
                onClick={handleDownloadManual}
                className="w-full md:w-auto px-4 py-2.5 text-sm font-medium text-gray-700 border-2 border-gray-300 rounded-xl hover:bg-gray-50 transition-all duration-200"
                title="Scarica il Manuale Utente PV Planner PRO"
              >
                📖 Manuale
              </button>
              <button
                onClick={() => setShowSupportModal(true)}
                className="w-full md:w-auto px-4 py-2.5 text-sm font-medium text-white bg-brand-green border-2 border-brand-green rounded-xl hover:bg-emerald-600 transition-all duration-200 shadow-sm"
              >
                💬 Supporto
              </button>
              <button
                onClick={() => setShowProfile(true)}
                className="hidden md:block w-full md:w-auto px-4 py-2.5 text-sm font-medium text-brand-blue border-2 border-brand-blue rounded-xl hover:bg-blue-50 transition-all duration-200"
              >
                👤 Profilo
              </button>
              <button
                onClick={handleLogout}
                className="w-full md:w-auto px-4 py-2.5 text-sm font-medium text-gray-600 border-2 border-gray-300 rounded-xl hover:bg-gray-50 transition-all duration-200"
              >
                Esci
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="bg-white rounded-2xl shadow-lg">
          {isAdmin && (
            <div className="border-b border-gray-200">
              <div className="flex">
                <button
                  onClick={() => setActiveTab('customers')}
                  className={`px-6 py-4 font-semibold text-sm transition-all duration-200 ${
                    activeTab === 'customers'
                      ? 'text-brand-blue border-b-3 border-brand-blue'
                      : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  I Miei Progetti
                </button>
                <button
                  onClick={() => setActiveTab('admin')}
                  className={`px-6 py-4 font-semibold text-sm transition-all duration-200 ${
                    activeTab === 'admin'
                      ? 'text-brand-blue border-b-3 border-brand-blue'
                      : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  Statistiche Admin
                </button>
              </div>
            </div>
          )}

          {activeTab === 'admin' && isAdmin ? (
            <div className="p-6">
              <AdminStatistics onViewUserDashboard={handleViewUserDashboard} />
            </div>
          ) : (
            <>
              <div className="border-b border-gray-200 bg-neutral-soft">
                <div className="px-4 sm:px-6 py-4 sm:py-5">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    {viewingUserId && isAdmin ? (
                      <div className="flex-1">
                        <button
                          onClick={handleBackToAllUsers}
                          className="text-brand-blue hover:text-blue-700 font-semibold flex items-center mb-3"
                        >
                          ← Torna alle statistiche
                        </button>
                        <h2 className="text-xl sm:text-2xl font-bold text-brand-blue mb-1">
                          Progetti Utente ({customers.length})
                        </h2>
                        <p className="text-xs sm:text-sm text-gray-500">Gestisci, analizza e stampa tutti i progetti fotovoltaici</p>
                      </div>
                    ) : (
                      <div className="flex-1">
                        <h2 className="text-xl sm:text-2xl font-bold text-brand-blue mb-1">
                          I Miei Progetti ({customers.length})
                        </h2>
                        <p className="text-xs sm:text-sm text-gray-500">Gestisci, analizza e stampa tutti i tuoi progetti fotovoltaici</p>
                      </div>
                    )}
                    <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
                      <button
                        onClick={onCreateNew}
                        className="w-full sm:w-auto px-6 py-2.5 bg-brand-blue text-white rounded-xl hover:bg-brand-blue-light transition-all duration-200 font-semibold shadow-md hover:shadow-lg sm:transform sm:hover:-translate-y-0.5 whitespace-nowrap"
                      >
                        + Nuovo Progetto
                      </button>
                    </div>
                  </div>
                </div>
            <div className="px-6 pb-4 space-y-3">
              <div className="relative">
                <input
                  type="text"
                  placeholder="Cerca progetto per nome, email, telefono o città..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full px-4 py-3 pl-11 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-blue focus:border-transparent shadow-sm text-sm"
                />
                <svg
                  className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                  />
                </svg>
              </div>
              {selectedCustomers.size > 0 && (
                <div className="flex items-center space-x-3">
                  <span className="text-sm text-gray-600">{selectedCustomers.size} progetto/i selezionato/i</span>
                  <button
                    onClick={handleDuplicateSelected}
                    className="px-4 py-2 text-sm font-medium text-blue-600 border border-blue-600 rounded-lg hover:bg-blue-50 transition-colors"
                  >
                    Duplica
                  </button>
                  <button
                    onClick={handleDeleteSelected}
                    className="px-4 py-2 text-sm font-medium text-red-600 border border-red-600 rounded-lg hover:bg-red-50 transition-colors"
                  >
                    Elimina
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="p-6">
            {loading ? (
              <div className="flex justify-center items-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-blue"></div>
              </div>
            ) : customers.length === 0 && cerProjects.length === 0 ? (
              <div className="text-center py-12">
                <div className="text-6xl mb-4">📁</div>
                <h3 className="text-lg font-semibold text-gray-800 mb-2">Nessun progetto presente</h3>
                <p className="text-gray-600 mb-6">
                  Crea il tuo primo progetto per iniziare a generare preventivi e analisi
                </p>
                <button
                  onClick={onCreateNew}
                  className="px-6 py-3 bg-brand-blue text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
                >
                  + Crea Nuovo Progetto
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {/* Unify customers and CER projects, then sort by creation date */}
                {[
                  ...customers.map(c => ({ type: 'customer' as const, data: c, created_at: c.created_at })),
                  ...cerProjects.map(p => ({ type: 'cer' as const, data: p, created_at: p.created_at }))
                ]
                  .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
                  .filter((item) => {
                    if (!searchQuery) return true;
                    const query = searchQuery.toLowerCase();
                    if (item.type === 'customer') {
                      const customer = item.data;
                      return (
                        customer.name.toLowerCase().includes(query) ||
                        (customer.email && customer.email.toLowerCase().includes(query)) ||
                        (customer.phone && customer.phone.toLowerCase().includes(query)) ||
                        (customer.city && customer.city.toLowerCase().includes(query)) ||
                        (customer.province && customer.province.toLowerCase().includes(query))
                      );
                    } else {
                      const project = item.data;
                      return project.name.toLowerCase().includes(query);
                    }
                  })
                  .map((item) => {
                    if (item.type === 'customer') {
                      const customer = item.data;
                  const quoteCount = customerQuoteCounts[customer.id] || 0;
                  const quotes = customerQuotes[customer.id] || [];
                  const latestQuote = quotes.length > 0 ? quotes[0] : null;
                  const hasCompletedAnalysis = latestQuote?.status === 'completed' && latestQuote?.result_data;
                  const hasInstallationDetails = latestQuote?.installation_details && latestQuote.installation_details.length > 0;

                  const systemPower = latestQuote?.result_data
                    ? Math.min(
                        latestQuote.result_data.inputs.pvSize,
                        latestQuote.result_data.inputs.inverterSize
                      )
                    : null;
                  const systemCost = latestQuote?.result_data?.financials?.totalCapex || null;

                  // Check if created within last 48 hours
                  const isRecent = new Date().getTime() - new Date(customer.created_at).getTime() < 48 * 60 * 60 * 1000;

                  // Determine border color based on status
                  let borderColorClass = 'border-gray-200';
                  if (hasInstallationDetails) {
                    borderColorClass = 'border-l-4 border-l-brand-orange border-t border-r border-b border-gray-200';
                  } else if (hasCompletedAnalysis) {
                    borderColorClass = 'border-l-4 border-l-brand-blue border-t border-r border-b border-gray-200';
                  }

                  return (
                    <div
                      key={customer.id}
                      className={`bg-white rounded-2xl hover:shadow-xl transition-all duration-300 overflow-hidden relative ${borderColorClass}`}
                    >
                      {isRecent && (
                        <div className="absolute top-3 right-3 z-10">
                          <span className="px-2 py-1 bg-brand-green text-white text-xs font-semibold rounded-lg shadow-sm">
                            Nuovo
                          </span>
                        </div>
                      )}
                      <div className="p-3 sm:p-4">
                        {/* Mobile Layout */}
                        <div className="sm:hidden space-y-3">
                          {/* Row 1: Checkbox + Customer Info */}
                          <div className="flex items-start gap-3">
                            <input
                              type="checkbox"
                              checked={selectedCustomers.has(customer.id)}
                              onChange={(e) => handleToggleSelection(customer.id, e.target.checked)}
                              className="h-4 w-4 mt-1 text-brand-blue border-gray-300 rounded focus:ring-brand-blue cursor-pointer flex-shrink-0"
                            />
                            <div className="flex-1 min-w-0 pr-16">
                              <h3 className="text-base font-bold text-gray-900 mb-2 truncate">
                                {customer.name}
                              </h3>
                              <div className="space-y-1 text-xs">
                                {customer.email && <p className="text-gray-600 truncate">📧 {customer.email}</p>}
                                {customer.phone && <p className="text-gray-600">📞 {customer.phone}</p>}
                                {customer.city && (
                                  <p className="text-gray-600">
                                    📍 {customer.city}{customer.province && ` (${customer.province})`}
                                  </p>
                                )}
                                {latestQuote?.project_type && (
                                  <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium mt-1 ${
                                    latestQuote.project_type === 'ritiro'
                                      ? 'bg-blue-100 text-blue-800'
                                      : 'bg-green-100 text-green-800'
                                  }`}>
                                    {latestQuote.project_type === 'ritiro' ? '🔵 Ritiro' : '🟢 Cessione'}
                                  </span>
                                )}
                                <p className="text-gray-500 mt-2">Creato: {formatDate(customer.created_at)}</p>
                              </div>
                            </div>
                          </div>

                          {/* Row 2: System Info (if present) */}
                          {(systemPower !== null || systemCost !== null) && (
                            <div className="flex gap-4 pl-7 py-2 bg-gray-50 -mx-3 px-10 sm:mx-0 sm:px-3 rounded">
                              {systemPower !== null && (
                                <div className="flex-1">
                                  <div className="text-xs text-gray-500 mb-1">Potenza FV</div>
                                  <div className="text-sm font-semibold text-gray-800">{systemPower.toFixed(2)} kW</div>
                                </div>
                              )}
                              {systemCost !== null && (
                                <div className="flex-1">
                                  <div className="text-xs text-gray-500 mb-1">Costo</div>
                                  <div className="text-sm font-semibold text-gray-800">
                                    {systemCost.toLocaleString('it-IT', { maximumFractionDigits: 0 })} €
                                  </div>
                                </div>
                              )}
                            </div>
                          )}

                          {/* Row 3: Action Buttons */}
                          <div className="pl-7 space-y-2">
                            <div className="text-[10px] uppercase font-semibold text-gray-500 tracking-wide">
                              Compila/Modifica
                            </div>
                            <div className="grid grid-cols-1 gap-2">
                              <button
                                onClick={() => handleEditSurvey(customer.id)}
                                className="text-xs px-3 py-2.5 text-white bg-brand-green rounded-xl hover:bg-emerald-600 transition-all duration-200 truncate font-semibold shadow-sm hover:shadow-md"
                              >
                                📋 Checklist sopralluogo
                              </button>
                            </div>
                          </div>
                        </div>

                        {/* Desktop Layout */}
                        <div className="hidden sm:flex items-start gap-4">
                          <input
                            type="checkbox"
                            checked={selectedCustomers.has(customer.id)}
                            onChange={(e) => handleToggleSelection(customer.id, e.target.checked)}
                            className="h-4 w-4 mt-1 text-brand-blue border-gray-300 rounded focus:ring-brand-blue cursor-pointer"
                          />
                          <div className="flex-1 min-w-0 max-w-[280px] pr-8">
                            <h3 className="text-lg font-bold text-gray-900 mb-2 truncate">
                              {customer.name}
                            </h3>
                            <div className="space-y-1">
                              {customer.email && <p className="text-sm text-gray-600">📧 {customer.email}</p>}
                              {customer.phone && <p className="text-sm text-gray-600">📞 {customer.phone}</p>}
                              {customer.city && (
                                <p className="text-sm text-gray-600">
                                  📍 {customer.city}{customer.province && ` (${customer.province})`}
                                </p>
                              )}
                              {latestQuote?.project_type && (
                                <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium mt-1 ${
                                  latestQuote.project_type === 'ritiro'
                                    ? 'bg-blue-100 text-blue-800'
                                    : 'bg-green-100 text-green-800'
                                }`}>
                                  {latestQuote.project_type === 'ritiro' ? '🔵 Ritiro Dedicato' : '🟢 Cessione Diretta'}
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-gray-500 mt-2">Creato: {formatDate(customer.created_at)}</p>
                          </div>
                          {(systemPower !== null || systemCost !== null) && (
                            <div className="flex flex-col items-center justify-center px-6 min-w-[200px]">
                              {systemPower !== null && (
                                <div className="text-center mb-2">
                                  <div className="text-xs text-gray-500 mb-1">Potenza impianto FV</div>
                                  <div className="text-lg font-semibold text-gray-800">{systemPower.toFixed(2)} kW</div>
                                </div>
                              )}
                              {systemCost !== null && (
                                <div className="text-center">
                                  <div className="text-xs text-gray-500 mb-1">Costo impianto</div>
                                  <div className="text-lg font-semibold text-gray-800">
                                    {systemCost.toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                          <div className="flex flex-col gap-2">
                            <button
                              onClick={() => handleEditSurvey(customer.id)}
                              className="text-xs px-4 py-2.5 text-white bg-brand-green rounded-xl hover:bg-emerald-600 transition-all duration-200 whitespace-nowrap font-semibold shadow-sm hover:shadow-md"
                            >
                              📋 Checklist sopralluogo
                            </button>
                            <button
                              onClick={() => onOpenAnalysis(customer.id)}
                              className="hidden md:block text-xs px-4 py-2.5 text-white bg-brand-blue rounded-xl hover:bg-brand-blue-light transition-all duration-200 whitespace-nowrap font-semibold shadow-sm hover:shadow-md"
                            >
                              📊 Analisi tecnico-economica
                            </button>
                            <button
                              onClick={() => onOpenQuote(customer.id)}
                              className="hidden md:block text-xs px-4 py-2.5 text-white bg-brand-orange rounded-xl hover:bg-orange-500 transition-all duration-200 whitespace-nowrap font-semibold shadow-sm hover:shadow-md"
                            >
                              💰 Preventivo
                            </button>
                            {onOpenDesignAssist && latestQuote && isAdmin && (
                              <button
                                onClick={() => onOpenDesignAssist(latestQuote)}
                                className="hidden md:block text-xs px-4 py-2.5 text-white bg-purple-600 rounded-xl hover:bg-purple-700 transition-all duration-200 whitespace-nowrap font-semibold shadow-sm hover:shadow-md"
                              >
                                ⚡ Progettazione
                              </button>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="border-t border-gray-200 bg-neutral-soft px-3 sm:px-4 py-3.5">
                        <div className="text-[10px] uppercase font-bold text-gray-500 tracking-wider mb-2 sm:hidden">
                          Stampa Documenti
                        </div>
                        <div className="grid grid-cols-1 gap-2 sm:flex sm:gap-2 sm:justify-end">
                          <button
                            onClick={() => handlePrintSurvey(customer)}
                            className="text-xs px-3 py-2 sm:px-4 truncate rounded-xl transition-all duration-200 text-gray-700 bg-white border-2 border-brand-green hover:bg-green-50 shadow-sm cursor-pointer font-semibold"
                          >
                            <span className="hidden sm:inline">🖨️ Stampa sopralluogo</span>
                            <span className="sm:hidden">🖨️ Sopralluogo</span>
                          </button>
                          <button
                            onClick={() => latestQuote && onPrintAnalysis(latestQuote)}
                            disabled={!hasCompletedAnalysis}
                            className={`hidden sm:block text-xs px-3 py-2 sm:px-4 truncate rounded-xl transition-all duration-200 shadow-sm font-semibold ${
                              hasCompletedAnalysis
                                ? 'text-gray-700 bg-white border-2 border-brand-blue hover:bg-blue-50 cursor-pointer'
                                : 'text-gray-400 bg-gray-50 border-2 border-gray-300 cursor-not-allowed opacity-50'
                            }`}
                          >
                            🖨️ Stampa analisi
                          </button>
                          <button
                            onClick={() => latestQuote && onPrintQuote(latestQuote)}
                            disabled={!hasInstallationDetails}
                            className={`hidden sm:block text-xs px-3 py-2 sm:px-4 truncate rounded-xl transition-all duration-200 shadow-sm font-semibold ${
                              hasInstallationDetails
                                ? 'text-gray-700 bg-white border-2 border-brand-orange hover:bg-orange-50 cursor-pointer'
                                : 'text-gray-400 bg-gray-50 border-2 border-gray-300 cursor-not-allowed opacity-50'
                            }`}
                          >
                            🖨️ Stampa preventivo
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                    } else {
                      // CER Project
                      const project = item.data;
                      const isRecent = new Date().getTime() - new Date(project.created_at).getTime() < 48 * 60 * 60 * 1000;

                    return (
                      <div
                        key={project.id}
                        className="bg-white rounded-2xl hover:shadow-xl transition-all duration-300 overflow-hidden relative border-l-4 border-l-emerald-500 border-t border-r border-b border-gray-200"
                      >
                        {isRecent && (
                          <div className="absolute top-3 right-3 z-10">
                            <span className="px-2 py-1 bg-brand-green text-white text-xs font-semibold rounded-lg shadow-sm">
                              Nuovo
                            </span>
                          </div>
                        )}
                        <div className="p-3 sm:p-4">
                          {/* Mobile Layout */}
                          <div className="sm:hidden space-y-3">
                            <div className="flex items-start gap-3">
                              <div className="flex-1 min-w-0 pr-16">
                                <h3 className="text-lg font-bold text-gray-900 mb-1 truncate">
                                  {project.name}
                                </h3>
                                <span className="inline-block px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800">
                                  ⚡ CER
                                </span>
                                <p className="text-gray-500 mt-2 text-sm">Creato: {new Date(project.created_at).toLocaleDateString('it-IT')}</p>
                              </div>
                            </div>

                            <div className="grid grid-cols-2 gap-2">
                              <button
                                onClick={() => onOpenCER && onOpenCER(project.id)}
                                className="px-3 py-2 bg-brand-green text-white rounded-xl hover:bg-emerald-600 transition-all duration-200 font-semibold shadow-sm text-sm"
                              >
                                📊 Analisi CER
                              </button>
                              <button
                                onClick={() => onEditCER && onEditCER(project.id)}
                                className="px-3 py-2 bg-brand-blue text-white rounded-xl hover:bg-blue-700 transition-all duration-200 font-semibold shadow-sm text-sm"
                              >
                                ✏️ Modifica
                              </button>
                            </div>

                            <div className="grid grid-cols-2 gap-2">
                              <button
                                className="px-3 py-2 text-gray-700 bg-white border-2 border-brand-blue rounded-xl hover:bg-blue-50 transition-all duration-200 shadow-sm font-semibold text-sm"
                              >
                                🖨️ Stampa analisi
                              </button>
                              <button
                                className="px-3 py-2 text-gray-700 bg-white border-2 border-brand-orange rounded-xl hover:bg-orange-50 transition-all duration-200 shadow-sm font-semibold text-sm"
                              >
                                🖨️ Stampa preventivo
                              </button>
                            </div>
                          </div>

                          {/* Desktop Layout */}
                          <div className="hidden sm:flex sm:items-center sm:justify-between sm:gap-6">
                            <div className="flex items-center flex-1 min-w-0 gap-4">
                              <div className="flex-shrink-0 w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center text-white text-2xl font-bold shadow-md">
                                ⚡
                              </div>

                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-3 mb-1">
                                  <h3 className="text-lg font-bold text-gray-900 truncate">
                                    {project.name}
                                  </h3>
                                  <span className="inline-block px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800">
                                    ⚡ CER
                                  </span>
                                </div>
                                <p className="text-xs text-gray-500">Creato: {new Date(project.created_at).toLocaleDateString('it-IT')}</p>
                              </div>
                            </div>

                            <div className="flex gap-2">
                              <button
                                onClick={() => onOpenCER && onOpenCER(project.id)}
                                className="text-xs px-4 py-2 bg-brand-green text-white rounded-xl hover:bg-emerald-600 transition-all duration-200 shadow-sm font-semibold truncate"
                              >
                                📊 Analisi CER
                              </button>
                              <button
                                onClick={() => onEditCER && onEditCER(project.id)}
                                className="text-xs px-4 py-2 bg-brand-blue text-white rounded-xl hover:bg-blue-700 transition-all duration-200 shadow-sm font-semibold truncate"
                              >
                                ✏️ Modifica
                              </button>
                              <button
                                className="hidden sm:block text-xs px-4 py-2 text-gray-700 bg-white border-2 border-brand-blue hover:bg-blue-50 rounded-xl transition-all duration-200 shadow-sm font-semibold truncate"
                              >
                                🖨️ Stampa analisi
                              </button>
                              <button
                                className="hidden sm:block text-xs px-4 py-2 text-gray-700 bg-white border-2 border-brand-orange hover:bg-orange-50 rounded-xl transition-all duration-200 shadow-sm font-semibold truncate"
                              >
                                🖨️ Stampa preventivo
                              </button>
                              <button
                                onClick={async () => {
                                  if (confirm(`Sei sicuro di voler eliminare il progetto CER "${project.name}"?`)) {
                                    try {
                                      await deleteCERProject(project.id);
                                      await loadCERProjects();
                                    } catch (error) {
                                      console.error('Error deleting CER project:', error);
                                      alert('Errore durante l\'eliminazione del progetto CER');
                                    }
                                  }
                                }}
                                className="text-xs px-3 py-2 text-red-600 hover:bg-red-50 rounded-xl transition-colors font-medium"
                              >
                                🗑️
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                    }
                  })}
              </div>
            )}
          </div>
            </>
          )}
        </div>
      </div>
      {showProfile && <UserProfile onClose={() => setShowProfile(false)} />}
      {printingSurvey && (
        <PrintableSiteSurvey
          survey={printingSurvey.survey}
          customer={printingSurvey.customer}
          onClose={() => setPrintingSurvey(null)}
        />
      )}
      {currentUser && userProfile && (
        <SupportRequestModal
          isOpen={showSupportModal}
          onClose={() => setShowSupportModal(false)}
          userEmail={currentUser.email || ''}
          userName={userProfile.company_name || userProfile.full_name || 'Utente'}
        />
      )}
    </div>
  );
};

export default CustomersDashboard;
