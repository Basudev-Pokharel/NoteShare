import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from '@ui-sdk/react/segmented-control';
import { Field, FieldLabel } from '@ui-sdk/react/field';
import { Input } from '@ui-sdk/react/input';
import {
  PasswordInput,
  PasswordInputControl,
  PasswordInputToggle,
} from '@ui-sdk/react/password-input';
import { Button } from '@ui-sdk/react/button';
import { NotebookPen } from 'lucide-react';
import { useAuth } from '../auth';
import Header from '../components/Header/Header';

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
          <SegmentedControl
            aria-label="Authentication mode"
            value={mode}
            onValueChange={(v) => { setMode(v as 'login' | 'signup'); setError(''); }}
            className="flex bg-zinc-200/60 rounded-lg p-1 mb-6"
          >
            <SegmentedControlIndicator className="bg-white rounded-md shadow-sm" />
            <SegmentedControlItem
              value="login"
              className="flex-1 px-3 py-1.5 text-sm font-medium text-zinc-600 data-[checked]:text-zinc-900 transition-colors"
            >
              Sign in
            </SegmentedControlItem>
            <SegmentedControlItem
              value="signup"
              className="flex-1 px-3 py-1.5 text-sm font-medium text-zinc-600 data-[checked]:text-zinc-900 transition-colors"
            >
              Sign up
            </SegmentedControlItem>
          </SegmentedControl>
          <form onSubmit={submit} className="space-y-4">
            {mode === 'signup' && (
              <Field>
                <FieldLabel className="text-sm font-medium text-zinc-700">Display name</FieldLabel>
                <Input
                  className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-400"
                  placeholder="What should we call you?"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                />
              </Field>
            )}
            <Field>
              <FieldLabel className="text-sm font-medium text-zinc-700">Email</FieldLabel>
              <Input
                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-400"
                type="email"
                placeholder="you@example.com"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </Field>
            <Field>
              <FieldLabel className="text-sm font-medium text-zinc-700">Password</FieldLabel>
              <PasswordInput
                className="relative"
                value={password}
                onValueChange={setPassword}
                required
              >
                <PasswordInputControl
                  className="w-full rounded-lg border border-zinc-300 px-3 py-2 pr-16 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-400"
                  placeholder="Min 8 characters"
                  minLength={8}
                />
                <PasswordInputToggle className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-zinc-500 hover:text-zinc-800 px-2 py-1" />
              </PasswordInput>
            </Field>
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
