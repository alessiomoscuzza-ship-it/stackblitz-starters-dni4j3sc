import React, { useEffect, useState } from 'react';
import { supabase } from '../services/authService';

interface UserStats {
  user_id: string;
  user_email: string;
  user_name: string;
  company_name: string;
  total_customers: number;
  total_quotes: number;
  last_activity: string | null;
  created_at: string;
}

interface AdminStatisticsProps {
  onViewUserDashboard?: (userId: string) => void;
}

const AdminStatistics: React.FC<AdminStatisticsProps> = ({ onViewUserDashboard }) => {
  const [userStats, setUserStats] = useState<UserStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deletingUserId, setDeletingUserId] = useState<string | null>(null);

  useEffect(() => {
    loadStatistics();
  }, []);

  const loadStatistics = async () => {
    try {
      setLoading(true);
      setError(null);

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setError('Utente non autenticato');
        return;
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('is_admin')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.is_admin) {
        setError('Accesso non autorizzato');
        return;
      }

      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select(`
          id,
          full_name,
          company_name,
          created_at,
          email,
          last_seen
        `);

      if (profilesError) {
        console.error('Error loading profiles:', profilesError);
        setError('Errore nel caricamento dei profili');
        return;
      }

      if (!profiles || profiles.length === 0) {
        setUserStats([]);
        setLoading(false);
        return;
      }

      const { data: quotes } = await supabase
        .from('quotes')
        .select('user_id');

      const { data: customers } = await supabase
        .from('customers')
        .select('user_id');

      const stats: UserStats[] = profiles.map(profile => {
        const userQuotes = quotes?.filter(q => q.user_id === profile.id) || [];
        const userCustomers = customers?.filter(c => c.user_id === profile.id) || [];

        return {
          user_id: profile.id,
          user_email: profile.email || '',
          user_name: profile.full_name || '',
          company_name: profile.company_name || '',
          total_customers: userCustomers.length,
          total_quotes: userQuotes.length,
          last_activity: profile.last_seen || null,
          created_at: profile.created_at
        };
      });

      stats.sort((a, b) => {
        const dateA = a.created_at ? new Date(a.created_at).getTime() : 0;
        const dateB = b.created_at ? new Date(b.created_at).getTime() : 0;
        return dateB - dateA;
      });

      setUserStats(stats);
    } catch (err) {
      console.error('Error in loadStatistics:', err);
      setError('Errore nel caricamento delle statistiche');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteUser = async (userId: string, userEmail: string, e: React.MouseEvent) => {
    e.stopPropagation();

    const confirmMessage = `Sei sicuro di voler eliminare l'utente ${userEmail}?\n\nQuesta operazione:\n- Eliminerà TUTTI i dati dell'utente\n- Eliminerà tutti i preventivi creati\n- Eliminerà tutti i clienti\n- Eliminerà tutti i sopralluoghi\n- NON PUÒ ESSERE ANNULLATA\n\nDigita "ELIMINA" per confermare.`;

    const userConfirmation = prompt(confirmMessage);

    if (userConfirmation === null) {
      return;
    }

    if (userConfirmation.toUpperCase() !== 'ELIMINA') {
      alert('Operazione annullata. Devi digitare esattamente "ELIMINA" per confermare.');
      return;
    }

    setDeletingUserId(userId);

    try {
      const { data, error } = await supabase.rpc('admin_delete_user', {
        target_user_id: userId
      });

      if (error) {
        console.error('Error deleting user:', error);
        alert(`Errore durante l'eliminazione: ${error.message}`);
        return;
      }

      alert(`Utente eliminato con successo!\n\nPreventivi eliminati: ${data.deleted_quotes}\nClienti eliminati: ${data.deleted_customers}\nSopralluoghi eliminati: ${data.deleted_surveys}`);

      await loadStatistics();
    } catch (err) {
      console.error('Error in handleDeleteUser:', err);
      alert('Errore durante l\'eliminazione dell\'utente');
    } finally {
      setDeletingUserId(null);
    }
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'Mai';
    const date = new Date(dateString);
    return date.toLocaleDateString('it-IT', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="text-center py-8">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-brand-blue"></div>
          <p className="text-gray-600 mt-4">Caricamento statistiche...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-lg shadow-sm border border-red-200 p-6">
        <div className="text-center py-8">
          <p className="text-red-600">{error}</p>
          <button
            onClick={loadStatistics}
            className="mt-4 px-4 py-2 bg-brand-blue text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Riprova
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-gray-800">Utenti Registrati</h2>
            <span className="text-sm text-gray-600">Totale: {userStats.length}</span>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Email
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Azienda
                </th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Progetti
                </th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Preventivi
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Ultimo Accesso
                </th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Azioni
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {userStats.map((user) => (
                <tr
                  key={user.user_id}
                  className="hover:bg-blue-50 transition-colors"
                >
                  <td
                    className="px-6 py-4 whitespace-nowrap cursor-pointer"
                    onClick={() => onViewUserDashboard?.(user.user_id)}
                  >
                    <div className="text-sm font-medium text-gray-900">{user.user_email}</div>
                    {user.user_name && (
                      <div className="text-xs text-gray-500">{user.user_name}</div>
                    )}
                  </td>
                  <td
                    className="px-6 py-4 whitespace-nowrap cursor-pointer"
                    onClick={() => onViewUserDashboard?.(user.user_id)}
                  >
                    <div className="text-sm text-gray-900">{user.company_name || 'N/D'}</div>
                  </td>
                  <td
                    className="px-6 py-4 whitespace-nowrap text-center cursor-pointer"
                    onClick={() => onViewUserDashboard?.(user.user_id)}
                  >
                    <span className="inline-flex items-center justify-center w-8 h-8 text-sm font-semibold text-white bg-brand-green rounded-full">
                      {user.total_customers}
                    </span>
                  </td>
                  <td
                    className="px-6 py-4 whitespace-nowrap text-center cursor-pointer"
                    onClick={() => onViewUserDashboard?.(user.user_id)}
                  >
                    <span className="inline-flex items-center justify-center w-8 h-8 text-sm font-semibold text-white bg-brand-blue rounded-full">
                      {user.total_quotes}
                    </span>
                  </td>
                  <td
                    className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 cursor-pointer"
                    onClick={() => onViewUserDashboard?.(user.user_id)}
                  >
                    {formatDate(user.last_activity)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-center">
                    <button
                      onClick={(e) => handleDeleteUser(user.user_id, user.user_email, e)}
                      disabled={deletingUserId === user.user_id}
                      className="px-3 py-1 bg-red-500 text-white text-sm rounded hover:bg-red-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      title="Elimina utente"
                    >
                      {deletingUserId === user.user_id ? 'Eliminazione...' : 'Elimina'}
                    </button>
                  </td>
                </tr>
              ))}
              {userStats.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-gray-500">
                    Nessun utente registrato
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AdminStatistics;
