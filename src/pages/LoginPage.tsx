import React, { useContext, useState, useEffect } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { AuthField, AuthShowcase, BrandMark, PasswordField, SubmitButton } from '../components/AuthFields';

const LoginPage: React.FC = (): React.ReactNode => {
  const [username, setUsername] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const authContext = useContext(AuthContext);
  const [isVisible, setIsVisible] = useState<boolean>(true);

  const { login, errors, message, clearErrors } = authContext!;

  // errors left over from the register page shouldn't show up here
  useEffect(() => {
    clearErrors();
  }, [clearErrors]);

  useEffect(() => {
    setIsVisible(true);
    const timer = setTimeout(() => {
      setIsVisible(false);
    }, 4000);

    return () => clearTimeout(timer);
  }, [message]);

  const handleSubmission = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await login(username, password);
    } finally {
      setSubmitting(false);
    }
  };

  if (authContext && authContext.isValid === undefined) {
    return <LoadingSpinner />;
  }

  if (authContext && authContext.isValid) {
    return <Navigate to={'/homepage'} replace />;
  }

  const errorsFor = (path: string) => errors.filter((e) => e.path === path).map((e) => e.message);

  return (
    <main className="min-h-dvh w-full grid md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] bg-gray-50 dark:bg-[#202224] text-gray-900 dark:text-gray-100">
      <section className="flex items-center justify-center px-6 py-10 sm:px-10">
        <div className="w-full max-w-sm">
          <BrandMark linkTo="/" className="mb-12 text-gray-900 dark:text-white" />

          <h1 className="poppins-bold text-3xl sm:text-4xl">Welcome back</h1>
          <p className="mt-2 text-gray-600 dark:text-gray-400">
            Sign in to pick up your conversations where you left them.
          </p>

          {isVisible && message && (
            <div
              className="mt-6 flex items-start gap-2 rounded-xl border border-green-300 bg-green-50 px-4 py-3 text-sm text-green-800 dark:border-green-800 dark:bg-green-950/50 dark:text-green-300"
              role="status"
            >
              <span aria-hidden="true">✓</span>
              <span className="font-medium">{/[.!?]$/.test(message) ? message : `${message}.`} You can sign in now.</span>
            </div>
          )}

          <form onSubmit={handleSubmission} className="mt-8 space-y-5" noValidate>
            <AuthField
              id="username"
              label="Username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value.replace(/\s/g, '').toLowerCase())}
              required
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="your username"
              errors={errorsFor('username')}
            />
            <PasswordField
              id="password"
              label="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value.trim())}
              required
              autoComplete="current-password"
              placeholder="••••••••"
              errors={errorsFor('password')}
            />

            {errorsFor('general').length > 0 && (
              <div className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300" role="alert">
                {errorsFor('general').join(' ')}
              </div>
            )}

            <SubmitButton loading={submitting} label="Sign in" loadingLabel="Signing in…" />
          </form>

          <p className="mt-8 text-center text-sm text-gray-600 dark:text-gray-400">
            New to TalkMate?{' '}
            <Link to="/sign-up" className="font-semibold text-[#e68900] dark:text-[#ffb74d] hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </section>

      {/* Showcase panel (desktop) */}
      <AuthShowcase
        title="Pick up where you left off."
        subtitle="Your chats, read receipts and the global room are right where you left them."
      />
    </main>
  );
};

export default LoginPage;
