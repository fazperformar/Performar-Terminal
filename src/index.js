import React, { Suspense, lazy } from 'react';
import ReactDOM from 'react-dom/client';
import AuthGate from './components/AuthScreen';
import './styles.css';

// O App (gráficos, abas, cálculos) vem num arquivo separado. A tela de
// login abre sem esperar por ele, e o download já começa em paralelo.
const appImport = import('./App');
const App = lazy(() => appImport);

const Carregando = () => (
  <div className="min-h-screen bg-[#0d1117] flex items-center justify-center">
    <div className="w-6 h-6 rounded-full border-2 border-slate-700 border-t-slate-400 animate-spin" />
  </div>
);

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <AuthGate>
      <Suspense fallback={<Carregando />}>
        <App />
      </Suspense>
    </AuthGate>
  </React.StrictMode>
);
