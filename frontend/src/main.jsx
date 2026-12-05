import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Toaster } from 'react-hot-toast';
import App from './App';
import { BackendStatusProvider } from './context/BackendStatusContext';
import { AuthProvider } from './context/AuthContext';
import './index.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BackendStatusProvider>
      <AuthProvider>
        <App />
        <Toaster
          position="top-right"
          containerClassName="workspace-toaster"
          containerStyle={{ top: '4.75rem', left: '1rem', right: '1rem' }}
          toastOptions={{ className: 'workspace-toast text-sm', duration: 5000 }}
        />
      </AuthProvider>
    </BackendStatusProvider>
  </StrictMode>,
);
