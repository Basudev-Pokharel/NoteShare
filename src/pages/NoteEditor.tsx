import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Globe, Link2, Lock } from 'lucide-react';
import { Field, FieldLabel } from '@ui-sdk/react/field';
import { Input } from '@ui-sdk/react/input';
import { Textarea } from '@ui-sdk/react/textarea';
import { Button } from '@ui-sdk/react/button';
import { api } from '../api';
import type { Visibility } from '../types';
import Header from '../components/Header/Header';

const OPTIONS: { value: Visibility; label: string; hint: string; icon: typeof Lock }[] = [
  { value: 'private', label: 'Private', hint: 'Only you can see this', icon: Lock },
  { value: 'public', label: 'Public', hint: 'Anyone signed in can see this in the feed', icon: Globe },
  { value: 'link', label: 'Link only', hint: 'Anyone with the share link can view it', icon: Link2 },
];

export default function NoteEditor() {
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [visibility, setVisibility] = useState<Visibility>('private');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!id) return;
    api.getNote(id).then((note) => {
      setTitle(note.title);
      setBody(note.body);
      setVisibility(note.visibility);
    }).catch((e) => setError(e.message));
  }, [id]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (isEdit) await api.updateNote(id!, { title, body, visibility });
      else await api.createNote(title, body, visibility);
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50">
      <Header />
      <main className="max-w-3xl mx-auto px-4 py-6">
        <h1 className="text-xl font-semibold text-zinc-900 mb-4">{isEdit ? 'Edit note' : 'New note'}</h1>
        <form onSubmit={submit} className="bg-white rounded-xl border border-zinc-200 p-5 space-y-4">
          <Field>
            <FieldLabel className="text-sm font-medium text-zinc-700">Title</FieldLabel>
            <Input
              className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-zinc-400"
              placeholder="Untitled"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </Field>
          <Field>
            <FieldLabel className="text-sm font-medium text-zinc-700">Note</FieldLabel>
            <Textarea
              className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm min-h-64 focus:outline-none focus:ring-2 focus:ring-zinc-400"
              placeholder="Write your note…"
              value={body}
              onValueChange={setBody}
            />
          </Field>
          <fieldset>
            <legend className="text-sm font-medium text-zinc-700 mb-2">Who can see this?</legend>
            <div className="grid gap-2 sm:grid-cols-3">
              {OPTIONS.map((opt) => {
                const Icon = opt.icon;
                return (
                  <label
                    key={opt.value}
                    className={`flex items-start gap-2 rounded-lg border p-3 cursor-pointer text-sm transition-colors ${
                      visibility === opt.value
                        ? 'border-zinc-900 bg-zinc-50'
                        : 'border-zinc-300 hover:border-zinc-400'
                    }`}
                  >
                    <input
                      type="radio"
                      name="visibility"
                      className="sr-only"
                      checked={visibility === opt.value}
                      onChange={() => setVisibility(opt.value)}
                    />
                    <Icon size={15} className="mt-0.5 shrink-0 text-zinc-500" />
                    <span>
                      <span className="font-medium text-zinc-900 block">{opt.label}</span>
                      <span className="block text-xs text-zinc-500 mt-0.5">{opt.hint}</span>
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              onClick={() => navigate('/')}
              className="px-4 py-2 text-sm text-zinc-600 hover:text-zinc-900 transition-colors"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={busy}
              className="px-4 py-2 rounded-lg bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-700 disabled:opacity-50 transition-colors"
            >
              {busy ? 'Saving…' : 'Save note'}
            </Button>
          </div>
        </form>
      </main>
    </div>
  );
}
