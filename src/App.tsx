import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './auth';
import { CallProvider } from './call';
import AuthPage from './pages/AuthPage';
import Home from './pages/Home';
import NoteEditor from './pages/NoteEditor';
import NoteView from './pages/NoteView';
import SharedNote from './pages/SharedNote';
import Chat from './pages/Chat';
import type { ReactNode } from 'react';
import { Toaster } from 'react-hot-toast';
import Loading from './components/Loading/Loading';

function RequireAuth({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <Loading className="min-h-screen bg-zinc-50" />;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function App() {
  return (
    <AuthProvider>
      <CallProvider>
      <div> <Toaster /></div>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<AuthPage />} />
          <Route path="/shared/:token" element={<SharedNote />} />
          <Route path="/" element={<RequireAuth><Home /></RequireAuth>} />
          <Route path="/notes/new" element={<RequireAuth><NoteEditor /></RequireAuth>} />
          <Route path="/notes/:id" element={<RequireAuth><NoteView /></RequireAuth>} />
          <Route path="/notes/:id/edit" element={<RequireAuth><NoteEditor /></RequireAuth>} />
          <Route path="/chat" element={<RequireAuth><Chat /></RequireAuth>} />
          <Route path="/chat/:conversationId" element={<RequireAuth><Chat /></RequireAuth>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
      </CallProvider>
    </AuthProvider>
  );
}

export default App;
