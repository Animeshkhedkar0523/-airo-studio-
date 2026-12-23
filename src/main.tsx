import '@fontsource-variable/bodoni-moda/opsz.css';
import '@fontsource-variable/bodoni-moda/opsz-italic.css';
import '@fontsource-variable/dm-sans/index.css';
import './base.css';
import { StrictMode, Suspense, lazy } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import SiteApp from './site/App';
const Admin = lazy(() => import('./admin/Admin'));
createRoot(document.getElementById('root')!).render(<StrictMode><BrowserRouter><Routes>
  <Route path="/admin/*" element={<Suspense fallback={null}><Admin /></Suspense>} />
  <Route path="/*" element={<SiteApp />} />
</Routes></BrowserRouter></StrictMode>);
