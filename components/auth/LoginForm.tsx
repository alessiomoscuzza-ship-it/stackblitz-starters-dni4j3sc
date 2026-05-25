import React, { useState } from 'react';
import { authService } from '../../services/authService';
import Logo from '../Logo';

interface LoginFormProps {
  onSuccess: () => void;
  onSwitchToRegister: () => void;
}

const LoginForm: React.FC<LoginFormProps> = ({ onSuccess, onSwitchToRegister }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setLoading(true);

    try {
      await authService.signIn(email, password);
      onSuccess();
    } catch (err: any) {
      setError(err.message || 'Errore durante il login');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!email) {
      setError('Inserisci la tua email per recuperare la password');
      return;
    }

    setLoading(true);

    try {
      await authService.resetPassword(email);
      setSuccess('Se l\'email esiste nel sistema, riceverai un link per reimpostare la password. Controlla la tua casella di posta e la cartella spam.');
      setTimeout(() => {
        setShowForgotPassword(false);
        setSuccess(null);
      }, 8000);
    } catch (err: any) {
      if (err.message.includes('Email rate limit exceeded')) {
        setError('Troppe richieste. Riprova tra qualche minuto.');
      } else {
        setError('Errore durante il recupero della password. Verifica che l\'email sia corretta.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto bg-white rounded-lg shadow-lg p-8">
      <div className="text-center mb-8">
        <div className="flex items-center justify-center mb-4">
          <Logo className="h-24 w-auto" />
        </div>
        <h2 className="text-2xl font-bold text-gray-800">
          {showForgotPassword ? 'Recupera Password' : 'Accedi'}
        </h2>
        <p className="text-gray-600 mt-2">
          {showForgotPassword ? 'Inserisci la tua email per ricevere il link di reset' : 'Benvenuto in PV Planner PRO'}
        </p>
      </div>

      {!showForgotPassword ? (
        <form onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
              {error}
            </div>
          )}

        <div>
          <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
            Email
          </label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-blue focus:border-transparent"
            placeholder="tua@email.com"
          />
        </div>

        <div>
          <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">
            Password
          </label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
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
          {loading ? 'Accesso in corso...' : 'Accedi'}
        </button>

        <div className="text-center">
          <button
            type="button"
            onClick={() => setShowForgotPassword(true)}
            className="text-sm text-brand-blue hover:underline"
          >
            Password dimenticata?
          </button>
        </div>
      </form>
      ) : (
        <form onSubmit={handleForgotPassword} className="space-y-6">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
              {error}
            </div>
          )}

          {success && (
            <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg">
              {success}
            </div>
          )}

          <div>
            <label htmlFor="reset-email" className="block text-sm font-medium text-gray-700 mb-2">
              Email
            </label>
            <input
              id="reset-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-blue focus:border-transparent"
              placeholder="tua@email.com"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-brand-blue text-white py-3 px-4 rounded-lg font-medium hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Invio in corso...' : 'Invia link di reset'}
          </button>

          <button
            type="button"
            onClick={() => {
              setShowForgotPassword(false);
              setError(null);
              setSuccess(null);
            }}
            className="w-full text-gray-600 hover:text-gray-800 py-2"
          >
            ← Torna al login
          </button>
        </form>
      )}

      {!showForgotPassword && (
        <div className="mt-6 text-center">
          <p className="text-gray-600">
            Non hai un account?{' '}
            <button
              onClick={onSwitchToRegister}
              className="text-brand-blue font-medium hover:underline"
            >
              Registrati
            </button>
          </p>
        </div>
      )}
    </div>
  );
};

export default LoginForm;
