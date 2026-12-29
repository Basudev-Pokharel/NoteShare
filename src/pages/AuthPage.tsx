import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { PasswordInput } from '../components/ui/password-input';
import { Tabs, TabsList, TabsTrigger } from '../components/ui/tabs';
import { CheckIcon, NotebookPen, XIcon } from 'lucide-react';
import { useAuth } from '../auth';
import Header from '../components/Header/Header';

const passwordRules = [
  { label: 'At least 8 characters', test: (password: string) => password.length >= 8 },
  { label: 'A number', test: (password: string) => /\d/.test(password) },
];

export default function AuthPage() {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { user, login, signup } = useAuth();
  const navigate = useNavigate();

  if (user) {
    navigate('/');
    return null;
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (mode === 'signup' && !passwordRules.every((rule) => rule.test(password))) {
      setError('Password must be at least 8 characters and include a number');
      return;
    }
    setBusy(true);
    try {
      if (mode === 'login') await login(email, password);
      else await signup(email, password, displayName);
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50">
      <Header />
      <div className="flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-sm bg-white rounded-xl shadow-sm border border-zinc-200 p-8">
          <div className="flex items-center gap-2 mb-1 text-zinc-900">
            <NotebookPen size={22} />
            <h1 className="text-2xl font-semibold">NoteShare</h1>
          </div>
          <p className="text-sm text-zinc-500 mb-6">
            {mode === 'login' ? 'Sign in to your account' : 'Create your account'}
          </p>
          <Tabs
            value={mode}
            onValueChange={(v) => { setMode(v as 'login' | 'signup'); setError(''); }}
            className="mb-6"
          >
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="login">Sign in</TabsTrigger>
              <TabsTrigger value="signup">Sign up</TabsTrigger>
            </TabsList>
          </Tabs>
          <form onSubmit={submit} className="space-y-4">
            {mode === 'signup' && (
              <div className="space-y-2">
                <Label>Display name</Label>
                <Input
                  placeholder="What should we call you?"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                />
              </div>
            )}
            <div className="space-y-2">
              <Label>Email</Label>
              <Input
                type="email"
                placeholder="you@example.com"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Password</Label>
              <PasswordInput
                name="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                placeholder={mode === 'signup' ? 'Min 8 characters, include a number' : 'Your password'}
                minLength={mode === 'signup' ? 8 : undefined}
              />
              {mode === 'signup' && (
                <ul className="space-y-1" aria-label="Password requirements">
                  {passwordRules.map((rule) => {
                    const passed = rule.test(password);
                    return (
                      <li
                        key={rule.label}
                        className={`flex items-center gap-1.5 text-xs ${passed ? 'text-emerald-600' : 'text-zinc-500'}`}
                      >
                        {passed ? <CheckIcon size={12} aria-hidden="true" /> : <XIcon size={12} aria-hidden="true" />}
                        {rule.label}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <Button
              type="submit"
              disabled={busy}
              className="w-full rounded-lg bg-zinc-900 text-white py-2 text-sm font-medium hover:bg-zinc-700 disabled:opacity-50 transition-colors"
            >
              {busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Sign up'}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
