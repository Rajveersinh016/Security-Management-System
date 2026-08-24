import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';
import companyLogoUrl from '../../images.jpeg';

const faviconLink = document.querySelector("link[rel='icon']") ?? document.createElement('link');
faviconLink.setAttribute('rel', 'icon');
faviconLink.setAttribute('type', 'image/jpeg');
faviconLink.setAttribute('href', companyLogoUrl);
if (!document.querySelector("link[rel='icon']")) {
  document.head.appendChild(faviconLink);
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
