import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { LandingPage } from './pages/LandingPage';

const WritePage = lazy(() =>
  import('./pages/WritePage').then((m) => ({ default: m.WritePage }))
);

export function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<div style={{ minHeight: '100dvh' }} />}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/write" element={<WritePage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
