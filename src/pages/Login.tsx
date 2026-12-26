import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { InstallButton } from '../components/InstallButton';
import { Logo } from '../components/Logo';
import { useAuth } from '../hooks/useAuth';
import { t } from '../utils/settings';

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
      setErrorMessage(t('Isi emel dan kata laluan.', 'Enter your email and password.'));
      return;
    }

    setAuthLoading(true);
    setErrorMessage(null);

    try {
      await login(email.trim(), password);
      navigate(from, { replace: true });
    } catch (err: any) {
      setErrorMessage(
        err.message || t('Tak dapat log masuk. Cuba lagi.', 'Couldn’t sign in. Try again.')
      );
    } finally {
      setAuthLoading(false);
    }
  };

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center px-4 py-10">
      <Logo className="size-16" />
      <h1 className="mt-5 text-3xl font-bold tracking-tight">Jejak Makan</h1>
      <p className="mt-1 text-muted">{t('Log masuk dengan akaun keluarga.', 'Sign in with the family account.')}</p>

      <form onSubmit={handleSubmit}>
        <label htmlFor="family-email-input" className="label">{t('Emel', 'Email')}</label>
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

        <label htmlFor="family-password-input" className="label">{t('Kata laluan', 'Password')}</label>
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
          {authLoading ? t('Log masuk…', 'Signing in…') : t('Log masuk', 'Sign in')}
        </button>
      </form>
      <InstallButton className="mt-3" />
    </main>
  );
};
