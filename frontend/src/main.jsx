import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { Amplify } from 'aws-amplify'

const poolId = import.meta.env.VITE_COGNITO_USER_POOL_ID;
const clientId = import.meta.env.VITE_COGNITO_APP_CLIENT_ID;

// Initialize Amplify if credentials are not the defaults or mock placeholders
let isCognitoConfigured = false;
if (poolId && clientId && !poolId.includes('mock') && !clientId.includes('mock')) {
  try {
    Amplify.configure({
      Auth: {
        Cognito: {
          userPoolId: poolId,
          userPoolClientId: clientId,
          signUpVerificationMethod: 'code'
        }
      }
    });
    isCognitoConfigured = true;
    console.log("Cognito Auth configured successfully with userPoolId:", poolId);
  } catch (error) {
    console.error("Failed to configure Amplify Cognito Auth:", error);
  }
} else {
  console.warn("HemoLink running in Mock Mode (Local storage fallback). Configure real Cognito variables in .env to connect to AWS Cognito.");
}

window.isCognitoConfigured = isCognitoConfigured;


createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Register PWA Service Worker for offline support and installation
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js')
      .then((reg) => console.log('PWA Service Worker registered:', reg.scope))
      .catch((err) => console.error('PWA Service Worker failed:', err));
  });
}
