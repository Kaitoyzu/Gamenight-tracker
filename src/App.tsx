import { Navigate, Route, Routes, useLocation, useMatch } from 'react-router-dom';
import { Header } from './components/Header';
import { ScrollToTop } from './components/ScrollToTop';
import HomePage from './pages/HomePage';
import NewNightPage from './pages/NewNightPage';
import NightPage from './pages/NightPage';
import EditNightPage from './pages/EditNightPage';
import AddResultPage from './pages/AddResultPage';
import SummaryPage from './pages/SummaryPage';

export default function App() {
  const { pathname } = useLocation();
  const onNight = useMatch('/night/:id');
  return (
    <>
      <ScrollToTop />
      {pathname !== '/' && !onNight && <Header />} {/* the start page has its own title, the night screen is the table display */}
      <main className="mx-auto max-w-[1800px] px-14 pb-16 pt-10">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/new" element={<NewNightPage />} />
          <Route path="/night/:id" element={<NightPage />} />
          <Route path="/night/:id/edit" element={<EditNightPage />} />
          <Route path="/night/:id/add" element={<AddResultPage />} />
          <Route path="/night/:id/game/:gameId/edit" element={<AddResultPage key="edit" />} />
          <Route path="/night/:id/summary" element={<SummaryPage />} />
          {/* later: <Route path="/profile/:playerId" element={<ProfilePage />} /> */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </>
  );
}
