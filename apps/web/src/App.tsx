import { Route, Routes } from 'react-router-dom';
import { AppProviders } from '@/app/providers';
import { HomePage } from '@/pages/HomePage';

export function App() {
  return (
    <AppProviders>
      <Routes>
        <Route path="*" element={<HomePage />} />
      </Routes>
    </AppProviders>
  );
}
