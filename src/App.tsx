import { Routes, Route, useParams, useSearchParams, Navigate, useNavigate } from 'react-router-dom';
import { Layout } from './components/Layout';
import { Dashboard } from './pages/Dashboard';
import { Learn } from './pages/Learn';
import { Train } from './pages/Train';
import { Teacher } from './pages/Teacher';
import { GameScreen } from './components/Games';
import { MODULE_ORDER } from './lib/difficulty';
import type { GameMode, ModuleId } from './types';

const VALID_MODES: GameMode[] = ['listen', 'recognize', 'random'];

function GameRoute() {
  const { mode } = useParams<{ mode: string }>();
  const [params] = useSearchParams();
  const navigate = useNavigate();

  if (!mode || !VALID_MODES.includes(mode as GameMode)) {
    return <Navigate to="/train" replace />;
  }

  const rawM = params.get('m');
  const validM = rawM && MODULE_ORDER.includes(rawM as ModuleId) ? (rawM as ModuleId) : null;
  // An explicit module (from the Learn page) narrows the session strictly to
  // that module. Otherwise NO modules prop is passed, so GameScreen applies
  // the teacher's custom range / active module selection.
  const modules = validM ? [validM] : undefined;

  return (
    <GameScreen
      key={`${mode}-${validM ?? 'active'}`}
      mode={mode as GameMode}
      modules={modules}
      onExit={() => navigate(validM ? `/learn?m=${validM}` : '/train')}
    />
  );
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
