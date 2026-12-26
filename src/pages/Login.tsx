import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Logo } from '../components/Logo';
import { useAuth } from '../hooks/useAuth';

export const Login: React.FC = () => {
  const { login, user, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const from = (location.state as any)?.from?.pathname || '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // If already logged in, redirect
  React.useEffect(() => {
    if (user && !loading) {
      navigate(from, { replace: true });
    }
  }, [user, loading, navigate, from]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email.trim() || !password) {
      setErrorMessage('Isi emel dan kata laluan.');
      return;
    }

    setAuthLoading(true);
    setErrorMessage(null);

    try {
      await login(email.trim(), password);
      navigate(from, { replace: true });
    } catch (err: any) {
      setErrorMessage(
        err.message || 'Tak dapat log masuk. Cuba lagi.'
      );
    } finally {
      setAuthLoading(false);
    }
  };

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center px-4 py-10">
      <Logo className="size-16" />
      <h1 className="mt-5 text-3xl font-bold tracking-tight">Jejak Makan</h1>
      <p className="mt-1 text-muted">Log masuk dengan akaun keluarga.</p>

      <form onSubmit={handleSubmit}>
        <label htmlFor="family-email-input" className="label">Emel</label>
        <input
          id="family-email-input"
          name="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="field"
        />

        <label htmlFor="family-password-input" className="label">Kata laluan</label>
        <input
          id="family-password-input"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="field"
        />

        {errorMessage && <p role="alert" className="error mt-4">{errorMessage}</p>}

        <button type="submit" disabled={authLoading} className="btn btn-primary mt-6 w-full">
          {authLoading ? 'Log masuk…' : 'Log masuk'}
        </button>
      </form>
    </main>
  );
};
