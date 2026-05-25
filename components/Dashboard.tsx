import React, { useEffect, useState } from 'react';
import { quotesService, Quote } from '../services/quotesService';
import { authService } from '../services/authService';
import UserProfile from './UserProfile';
import AdminStatistics from './AdminStatistics';
import { SupportRequestModal } from './SupportRequestModal';

interface DashboardProps {
  onCreateNew: () => void;
  onLoadQuote: (quote: Quote) => void;
  onOpenInstallation: (quote: Quote) => void;
  onOpenReport: (quote: Quote) => void;
  onPrintQuote: (quote: Quote) => void;
  onEditQuote?: (quote: Quote) => void;
  onOpenDesignAssist?: (quote: Quote) => void;
  refreshTrigger?: number;
}

const Dashboard: React.FC<DashboardProps> = ({ onCreateNew, onLoadQuote, onOpenInstallation, onOpenReport, onPrintQuote, onEditQuote, onOpenDesignAssist, refreshTrigger }) => {
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [sharedQuotes, setSharedQuotes] = useState<Quote[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'my' | 'shared' | 'admin'>('my');
  const [userEmail, setUserEmail] = useState('');
  const [userName, setUserName] = useState('');
  const [showProfile, setShowProfile] = useState(false);
  const [showSupportModal, setShowSupportModal] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    loadQuotes();
    loadUserInfo();
  }, [refreshTrigger]);

  const loadUserInfo = async () => {
    try {
      const user = await authService.getCurrentUser();
      if (user) {
        setUserEmail(user.email || '');

        const profile = await authService.getProfile(user.id);
        if (profile) {
          setUserName(profile.company_name || profile.email || '');
          if (profile.is_admin === true) {
            setIsAdmin(true);
          }
        }
      }
    } catch (error) {
      console.error('Error loading user:', error);
    }
  };

  const loadQuotes = async () => {
    try {
      setLoading(true);
      const [myQuotes, shared] = await Promise.all([
        quotesService.getUserQuotes(),
        quotesService.getSharedQuotes(),
      ]);
      console.log('🔍 Dashboard: Progetti caricati dal database', {
        totalQuotes: myQuotes.length,
        quotesWithResults: myQuotes.filter(q => q.result_data).length,
        quotesWithoutResults: myQuotes.filter(q => !q.result_data).length,
      });
      setQuotes(myQuotes);
      setSharedQuotes(shared);
    } catch (error) {
      console.error('Error loading quotes:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (quoteId: string) => {
    if (!confirm('Sei sicuro di voler eliminare questo preventivo?')) return;

    try {
      await quotesService.deleteQuote(quoteId);
      setQuotes(quotes.filter((q) => q.id !== quoteId));
    } catch (error) {
      console.error('Error deleting quote:', error);
      alert('Errore durante l\'eliminazione del preventivo');
    }
  };

  const handleSignOut = async () => {
    try {
      await authService.signOut();
      window.location.reload();
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  const handleDownloadManual = () => {
    window.open('/manuals/Manuale_PV_Planner_PRO.pdf', '_blank');
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('it-IT', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getStatusBadge = (status: Quote['status']) => {
    const styles = {
      draft: 'bg-gray-100 text-gray-700',
      completed: 'bg-green-100 text-green-700',
      archived: 'bg-yellow-100 text-yellow-700',
    };

    const labels = {
      draft: 'Bozza',
      completed: 'Completato',
      archived: 'Archiviato',
    };

    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${styles[status]}`}>
        {labels[status]}
      </span>
    );
  };

  const displayQuotes = activeTab === 'my' ? quotes : sharedQuotes;

  return (
    <div className="min-h-screen bg-gray-50 overflow-x-hidden">
      <div className="bg-white border-b border-gray-200 shadow-sm">
        <div className="w-full mx-auto px-4 sm:px-6 lg:px-8 py-3 sm:py-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 sm:gap-3">
            <div className="flex items-center space-x-2 sm:space-x-3 w-full sm:w-auto">
              <div className="w-10 h-10 bg-brand-yellow rounded-full flex items-center justify-center flex-shrink-0">
                <span className="text-xl">☀️</span>
              </div>
              <div className="min-w-0 flex-1">
                <h1 className="text-base sm:text-xl font-bold text-gray-800 truncate">Dashboard</h1>
                <p className="text-xs sm:text-sm text-gray-600 truncate">
                  {userEmail} {isAdmin && <span className="ml-2 px-2 py-0.5 bg-red-500 text-white text-xs rounded">ADMIN</span>}
                </p>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
              <button
                onClick={handleDownloadManual}
                className="w-full sm:w-auto text-gray-600 hover:text-gray-800 px-3 py-2 rounded-lg border border-gray-300 hover:border-gray-400 transition-colors text-sm min-w-0"
                title="Scarica il Manuale Utente PV Planner PRO"
              >
                📖 Manuale
              </button>
              <button
                onClick={() => setShowProfile(true)}
                className="w-full sm:w-auto text-gray-600 hover:text-gray-800 px-3 py-2 rounded-lg border border-gray-300 hover:border-gray-400 transition-colors text-sm min-w-0"
              >
                👤 Profilo
              </button>
              <button
                onClick={() => setShowSupportModal(true)}
                className="w-full sm:w-auto text-gray-600 hover:text-gray-800 px-3 py-2 rounded-lg border border-gray-300 hover:border-gray-400 transition-colors text-sm min-w-0"
              >
                📧 Supporto
              </button>
              <button
                onClick={handleSignOut}
                className="w-full sm:w-auto text-gray-600 hover:text-gray-800 px-3 py-2 rounded-lg border border-gray-300 hover:border-gray-400 transition-colors text-sm min-w-0"
              >
                Esci
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="w-full max-w-md mx-auto px-4 sm:max-w-2xl lg:max-w-5xl overflow-x-hidden sm:px-6 lg:px-8 py-4 sm:py-8">
        <div className="bg-white sm:rounded-lg shadow-sm border-0 sm:border border-gray-200 overflow-hidden">
          <div className="border-b border-gray-200">
            <div className="flex flex-col sm:flex-row gap-0 sm:gap-4 px-0 sm:px-6">
              <button
                onClick={() => setActiveTab('my')}
                className={`py-3 px-4 sm:py-4 sm:px-1 border-b-2 sm:border-b-2 font-medium text-sm transition-colors min-w-0 truncate ${
                  activeTab === 'my'
                    ? 'border-brand-blue text-brand-blue bg-blue-50 sm:bg-transparent'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                I Miei Preventivi ({quotes.length})
              </button>
              <button
                onClick={() => setActiveTab('shared')}
                className={`py-3 px-4 sm:py-4 sm:px-1 border-b-2 sm:border-b-2 font-medium text-sm transition-colors min-w-0 truncate ${
                  activeTab === 'shared'
                    ? 'border-brand-blue text-brand-blue bg-blue-50 sm:bg-transparent'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                Condivisi con me ({sharedQuotes.length})
              </button>
              {isAdmin && (
                <button
                  onClick={() => setActiveTab('admin')}
                  className={`py-3 px-4 sm:py-4 sm:px-1 border-b-2 sm:border-b-2 font-medium text-sm transition-colors min-w-0 truncate ${
                    activeTab === 'admin'
                      ? 'border-brand-blue text-brand-blue bg-blue-50 sm:bg-transparent'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  Statistiche Admin
                </button>
              )}
            </div>
          </div>

          <div className="p-3 sm:p-6">
            {activeTab !== 'admin' && (
              <div className="mb-4 space-y-3">
                {activeTab === 'my' && (
                  <button
                    onClick={onCreateNew}
                    className="w-full sm:w-auto bg-brand-blue text-white px-4 py-2 rounded-lg font-medium hover:bg-blue-700 transition-colors text-sm"
                  >
                    + Nuovo Progetto
                  </button>
                )}
                <div className="relative w-full">
                  <input
                    type="text"
                    placeholder="Cerca progetto per nome, email, telefono..."
                    className="w-full px-4 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-blue focus:border-transparent"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">🔍</span>
                </div>
              </div>
            )}
            {activeTab === 'admin' ? (
              <AdminStatistics />
            ) : loading ? (
              <div className="text-center py-12">
                <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-brand-blue"></div>
                <p className="text-gray-600 mt-4">Caricamento preventivi...</p>
              </div>
            ) : displayQuotes.length === 0 ? (
              <div className="text-center py-12">
                <div className="text-6xl mb-4">📋</div>
                <h3 className="text-base sm:text-lg font-medium text-gray-800 mb-2">
                  {activeTab === 'my' ? 'Nessun preventivo creato' : 'Nessun preventivo condiviso'}
                </h3>
                <p className="text-gray-600 mb-6">
                  {activeTab === 'my'
                    ? 'Inizia creando il tuo primo preventivo fotovoltaico'
                    : 'I preventivi condivisi con te appariranno qui'}
                </p>
                {activeTab === 'my' && (
                  <button
                    onClick={onCreateNew}
                    className="bg-brand-blue text-white px-6 py-3 rounded-lg font-medium hover:bg-blue-700 transition-colors"
                  >
                    Crea il primo preventivo
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-2 sm:space-y-3">
                {displayQuotes.map((quote) => {
                  const hasInstallationDetails = quote.installation_details && quote.installation_details.length > 0;

                  return (
                    <div
                      key={quote.id}
                      className="w-full overflow-hidden rounded-lg min-w-0 border-0 border-b last:border-b-0 sm:border border-gray-200 hover:border-brand-blue transition-colors"
                    >
                      <div className="p-3 sm:p-4 overflow-hidden">
                        <div className="flex flex-col gap-3 w-full">
                          <div className="flex-1 min-w-0 w-full">
                            <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-2 min-w-0">
                              <h3 className="text-base sm:text-lg font-semibold text-gray-800 truncate min-w-0" title={quote.title}>
                                {quote.title}
                              </h3>
                              <div className="flex gap-2 flex-wrap">
                                {quote.project_type && (
                                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                                    quote.project_type === 'ritiro'
                                      ? 'bg-blue-100 text-blue-800'
                                      : 'bg-green-100 text-green-800'
                                  }`}>
                                    {quote.project_type === 'ritiro' ? '🔵 Ritiro Dedicato' : '🟢 Cessione Diretta'}
                                  </span>
                                )}
                                {getStatusBadge(quote.status)}
                              </div>
                            </div>
                            <p className="text-sm text-gray-600 mb-1 break-words">
                              Cliente: <span className="font-medium">{quote.customer_name}</span>
                            </p>
                            <p className="text-xs text-gray-500">
                              Creato: {formatDate(quote.updated_at)}
                            </p>
                          </div>
                          <div className="grid grid-cols-2 sm:flex sm:flex-row gap-2 mt-2 min-w-0">
                            <button
                              onClick={() => onLoadQuote(quote)}
                              className="w-full sm:w-auto text-xs px-3 py-2 flex-1 sm:flex-none min-w-0 truncate text-brand-blue border border-brand-blue rounded hover:bg-brand-blue hover:text-white transition-colors text-center"
                              title="Checklist sopralluogo"
                            >
                              Checklist
                            </button>
                            <button
                              onClick={() => {
                                console.log('🖱️ Click su "Analisi" - Dati del progetto:', {
                                  quoteId: quote.id,
                                  hasResultData: !!quote.result_data,
                                  status: quote.status,
                                  resultDataSize: quote.result_data ? JSON.stringify(quote.result_data).length : 0,
                                });
                                onLoadQuote(quote);
                              }}
                              className="w-full sm:w-auto text-xs px-3 py-2 flex-1 sm:flex-none min-w-0 truncate text-orange-600 border border-orange-600 rounded hover:bg-orange-600 hover:text-white transition-colors text-center"
                              title="Continua analisi tecnico-economica"
                            >
                              Analisi
                            </button>
                            {onEditQuote && (
                              <button
                                onClick={() => onEditQuote(quote)}
                                className="w-full sm:w-auto text-xs px-3 py-2 flex-1 sm:flex-none min-w-0 truncate text-green-600 border border-green-600 rounded hover:bg-green-600 hover:text-white transition-colors text-center"
                                title="Modifica preventivo commerciale"
                              >
                                Preventivo
                              </button>
                            )}
                            {onOpenDesignAssist && activeTab === 'my' && isAdmin && (
                              <button
                                onClick={() => onOpenDesignAssist(quote)}
                                className="w-full sm:w-auto text-xs px-3 py-2 flex-1 sm:flex-none min-w-0 truncate text-purple-600 border border-purple-600 rounded hover:bg-purple-600 hover:text-white transition-colors text-center"
                                title="Progettazione assistita Ns/Np e cavi"
                              >
                                Progettazione
                              </button>
                            )}
                            {activeTab === 'my' && (
                              <button
                                onClick={() => handleDelete(quote.id)}
                                className="w-full sm:w-auto text-xs px-3 py-2 flex-1 sm:flex-none min-w-0 truncate text-red-600 border border-red-600 rounded hover:bg-red-600 hover:text-white transition-colors text-center col-span-2 sm:col-span-1"
                              >
                                Elimina
                              </button>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="border-t border-gray-200 bg-gray-50 px-3 sm:px-4 py-2 grid grid-cols-2 sm:flex gap-2 min-w-0 sm:justify-end">
                        <button
                          onClick={() => onOpenReport(quote)}
                          disabled={quote.status !== 'completed'}
                          className={`w-full sm:w-auto text-xs px-3 py-2 flex-1 sm:flex-none min-w-0 truncate rounded transition-colors ${
                            quote.status === 'completed'
                              ? 'text-green-600 border border-green-600 hover:bg-green-600 hover:text-white cursor-pointer'
                              : 'text-gray-400 border border-gray-300 bg-gray-100 cursor-not-allowed'
                          }`}
                          title="Stampa analisi tecnico-economica"
                        >
                          📊 Analisi
                        </button>
                        <button
                          onClick={() => onPrintQuote(quote)}
                          disabled={!hasInstallationDetails}
                          className={`w-full sm:w-auto text-xs px-3 py-2 flex-1 sm:flex-none min-w-0 truncate rounded transition-colors ${
                            hasInstallationDetails
                              ? 'text-green-600 border border-green-600 hover:bg-green-600 hover:text-white cursor-pointer'
                              : 'text-gray-400 border border-gray-300 bg-gray-100 cursor-not-allowed'
                          }`}
                          title="Stampa preventivo professionale"
                        >
                          📄 Preventivo
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
      {showProfile && <UserProfile onClose={() => setShowProfile(false)} />}
      <SupportRequestModal
        isOpen={showSupportModal}
        onClose={() => setShowSupportModal(false)}
        userEmail={userEmail}
        userName={userName}
      />
    </div>
  );
};

export default Dashboard;
