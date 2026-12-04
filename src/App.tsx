import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes, type Location } from 'react-router-dom';
import { PageStack } from './components/shell/PageStack';
import { HomePage } from './pages/HomePage';
import { StudioPage } from './pages/StudioPage';
// Eager: the write screen must be ready the instant the push slide starts,
// otherwise the shared carriage rod would blink during the transition.
import { WritePage } from './pages/WritePage';

const LandingPage = lazy(() =>
  import('./pages/LandingPage').then((m) => ({ default: m.LandingPage }))
);

function appRoutes(loc: Location) {
  return (
    <Suspense fallback={<div style={{ position: 'absolute', inset: 0, background: 'var(--sheet-color, #F6EFE6)' }} />}>
      <Routes location={loc}>
        <Route path="/" element={<HomePage />} />
        <Route path="/studio" element={<StudioPage />} />
        <Route path="/write" element={<WritePage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/about"
          element={
            <Suspense fallback={<div style={{ minHeight: '100dvh' }} />}>
              <LandingPage />
            </Suspense>
          }
        />
        <Route path="*" element={<PageStack render={appRoutes} />} />
      </Routes>
    </BrowserRouter>
  );
}
