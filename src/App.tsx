import { BrowserRouter, Navigate, Route, Routes, type Location } from 'react-router-dom';
import { PageStack } from './components/shell/PageStack';
import { HomePage } from './pages/HomePage';
import { StudioPage } from './pages/StudioPage';
// Eager: the write screen must be ready the instant the push slide starts,
// otherwise the shared carriage rod would blink during the transition.
import { WritePage } from './pages/WritePage';

function appRoutes(loc: Location) {
  return (
    <Routes location={loc}>
      <Route path="/" element={<HomePage />} />
      <Route path="/studio" element={<StudioPage />} />
      <Route path="/write" element={<WritePage />} />
      {/* No landing page: any other address opens the app itself. */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <PageStack render={appRoutes} />
    </BrowserRouter>
  );
}
