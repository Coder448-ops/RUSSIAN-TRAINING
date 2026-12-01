import { Routes, Route, useParams, useSearchParams, Navigate, useNavigate } from 'react-router-dom';
import { Layout } from './components/Layout';
import { Dashboard } from './pages/Dashboard';
import { Learn } from './pages/Learn';
import { Train } from './pages/Train';
import { Teacher } from './pages/Teacher';
import { GameScreen } from './components/Games';
import { useApp } from './context/AppContext';
import type { GameMode, ModuleId } from './types';

const VALID_MODES: GameMode[] = ['listen', 'recognize', 'speak', 'type', 'random'];

function GameRoute() {
  const { mode } = useParams<{ mode: string }>();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { activeModules } = useApp();

  if (!mode || !VALID_MODES.includes(mode as GameMode)) {
    return <Navigate to="/train" replace />;
  }

  const m = params.get('m') as ModuleId | null;
  // An explicit module (from the Learn page) narrows the session to that module.
  const modules = m ? [m] : activeModules;

  return <GameScreen mode={mode as GameMode} modules={modules} onExit={() => navigate('/train')} />;
}

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/learn" element={<Learn />} />
        <Route path="/train" element={<Train />} />
        <Route path="/train/:mode" element={<GameRoute />} />
        <Route path="/teacher" element={<Teacher />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  );
}
