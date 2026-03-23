import React, { Suspense } from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'
import "./locales/i18n";

// Tìm element root
const rootElement = document.getElementById('root');

if (rootElement) {
  // Tạo root và render
  const root = ReactDOM.createRoot(rootElement);

  root.render(
    <React.StrictMode>
      <Suspense fallback={
        <div style={{ height: '100vh', background: '#000', color: '#fff', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
          Loading App...
        </div>
      }>
        <App />
      </Suspense>
    </React.StrictMode>
  );
}