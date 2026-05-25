
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: Error | null }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('App Error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: '40px', textAlign: 'center', fontFamily: 'sans-serif', minHeight: '100vh', background: '#f3f4f6' }}>
          <h1 style={{ color: '#dc2626', fontSize: '24px', marginBottom: '16px' }}>Errore nell'applicazione</h1>
          <p style={{ color: '#6b7280', marginTop: '16px', fontSize: '16px' }}>
            Si è verificato un errore. Ricarica la pagina per riprovare.
          </p>
          <pre style={{
            marginTop: '20px',
            padding: '16px',
            background: '#ffffff',
            border: '1px solid #e5e7eb',
            borderRadius: '8px',
            textAlign: 'left',
            overflow: 'auto',
            fontSize: '13px',
            maxWidth: '800px',
            margin: '20px auto',
            color: '#dc2626',
            fontWeight: 'bold'
          }}>
            {this.state.error?.toString()}
            {'\n\n'}
            {this.state.error?.stack}
          </pre>
          <p style={{ color: '#6b7280', fontSize: '14px', marginTop: '16px' }}>
            Controlla la console del browser per più dettagli (F12)
          </p>
          <button
            onClick={() => window.location.reload()}
            style={{
              marginTop: '20px',
              padding: '12px 24px',
              background: '#22c55e',
              color: 'white',
              border: 'none',
              borderRadius: '6px',
              cursor: 'pointer',
              fontSize: '14px',
              fontWeight: '600'
            }}
          >
            Ricarica Pagina
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

console.log('🚀 PV Planner PRO - Inizializzazione...');
console.log('Environment:', {
  supabaseUrl: import.meta.env.VITE_SUPABASE_URL ? '✅ Set' : '❌ Missing',
  supabaseKey: import.meta.env.VITE_SUPABASE_ANON_KEY ? '✅ Set' : '❌ Missing',
  cerEnabled: import.meta.env.VITE_CER_ENABLED,
});

if (!import.meta.env.VITE_SUPABASE_URL || !import.meta.env.VITE_SUPABASE_ANON_KEY) {
  console.error('❌ CRITICAL: Missing Supabase environment variables!');
  console.error('Please check your .env file');
}

const rootElement = document.getElementById('root');
if (!rootElement) {
  console.error('❌ Root element not found!');
  throw new Error("Could not find root element to mount to");
}

console.log('✅ Root element found, mounting React...');

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
);

console.log('✅ React mounted successfully!');
