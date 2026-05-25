import React, { useState, useEffect } from 'react';
import { authService } from '../../services/authService';
import Logo from '../Logo';

interface UpdatePasswordProps {
  onSuccess: () => void;
  onCancel: () => void;
}

const UpdatePassword: React.FC<UpdatePasswordProps> = ({ onSuccess, onCancel }) => {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [isValidSession, setIsValidSession] = useState(false);

  useEffect(() => {
    checkSession();
  }, []);

  const checkSession = async () => {
    try {
      console.log('Checking recovery session...');
      console.log('Current URL:', window.location.href);
      console.log('Hash:', window.location.hash);

      // Try multiple times to give Supabase time to process the hash
      let user = null;
      let attempts = 0;
      const maxAttempts = 10;

      while (!user && attempts < maxAttempts) {
        await new Promise(resolve => setTimeout(resolve, 300));
        user = await authService.getCurrentUser();
        attempts++;
        console.log(`Attempt ${attempts}: User session:`, user);
      }

      if (user) {
        console.log('Valid recovery session found');
        setIsValidSession(true);
      } else {
        console.warn('No valid session found after', attempts, 'attempts');
        setError('Sessione non valida o link scaduto. Richiedi un nuovo link di reset password.');
      }
    } catch (err: any) {
      console.error('Session check error:', err);
      setError('Errore nel verificare la sessione. Link potrebbe essere scaduto.');
    }
  };

  const validatePassword = (pwd: string): string | null => {
    if (pwd.length < 8) {
      return 'La password deve contenere almeno 8 caratteri';
    }
    if (!/\d/.test(pwd)) {
      return 'La password deve contenere almeno un numero';
    }
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (password !== confirmPassword) {
      setError('Le password non coincidono');
      return;
    }

    const passwordError = validatePassword(password);
    if (passwordError) {
      setError(passwordError);
      return;
    }

    setLoading(true);

    try {
      await authService.updatePassword(password);
      setSuccess('Password aggiornata con successo! Ora puoi accedere con la nuova password.');
      setTimeout(() => {
        onSuccess();
      }, 2000);
    } catch (err: any) {
      setError(err.message || 'Errore durante l\'aggiornamento della password');
    } finally {
      setLoading(false);
    }
  };

  if (!isValidSession && !error) {
    return (
      <div className="w-full max-w-md mx-auto bg-white rounded-lg shadow-lg p-8">
        <div className="text-center">
          <div className="flex items-center justify-center mb-4">
            <Logo className="h-24 w-auto" />
          </div>
          <p className="text-gray-600">Verifica della sessione in corso...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-md mx-auto bg-white rounded-lg shadow-lg p-8">
      <div className="text-center mb-8">
        <div className="flex items-center justify-center mb-4">
          <Logo className="h-24 w-auto" />
        </div>
        <h2 className="text-2xl font-bold text-gray-800">Imposta Nuova Password</h2>
        <p className="text-gray-600 mt-2">Scegli una password sicura per il tuo account</p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-5">
          {error}
        </div>
      )}

      {success && (
        <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg mb-5">
          {success}
        </div>
      )}

      {isValidSession && !success && (
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">
              Nuova Password
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-blue focus:border-transparent"
              placeholder="••••••••"
            />
            <p className="text-xs text-gray-500 mt-1">Minimo 8 caratteri, almeno 1 numero</p>
          </div>

          <div>
            <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 mb-2">
              Conferma Password
            </label>
            <input
              id="confirmPassword"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-blue focus:border-transparent"
              placeholder="••••••••"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-brand-blue text-white py-3 px-4 rounded-lg font-medium hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Aggiornamento in corso...' : 'Aggiorna Password'}
          </button>

          <button
            type="button"
            onClick={onCancel}
            className="w-full text-gray-600 hover:text-gray-800 py-2"
          >
            Annulla
          </button>
        </form>
      )}

      {error && !isValidSession && (
        <button
          onClick={onCancel}
          className="w-full mt-4 bg-brand-blue text-white py-3 px-4 rounded-lg font-medium hover:bg-blue-700 transition-colors"
        >
          Torna al Login
        </button>
      )}
    </div>
  );
};

export default UpdatePassword;
