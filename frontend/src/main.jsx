
import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';

import './glassmorphism.css';
import './premium-auth.css';
import './style.css';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
