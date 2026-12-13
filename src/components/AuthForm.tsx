/**
 * AuthForm — handles sign-in and sign-up using the AuthBasic state machine.
 *
 * Calls `authApi.setAuthState({ action, username, password })` and redirects to
 * the authenticated dashboard on success.
 */
import React, { useEffect, useState } from 'react';
import type { AuthState } from '@aws-blocks/bb-auth-basic';
import { authApi as _authApi } from 'aws-blocks';
import {
  AlertCircleIcon,
  BrandLogo,
  CheckCircleIcon,
  ChevronLeftIcon,
  EyeIcon,
  EyeOffIcon,
  LockIcon,
  SparklesIcon,
  UserIcon,
} from './Icons';

type AuthApiType = typeof _authApi;

interface Props {
  authApi: AuthApiType;
  initialMode?: 'signIn' | 'signUp';
  onAuthChange: (state: AuthState) => void;
  onBackToHome?: () => void;
}

export default function AuthForm({
  authApi,
  initialMode = 'signIn',
  onAuthChange,
  onBackToHome,
}: Props) {
  const [mode, setMode] = useState<'signIn' | 'signUp'>(initialMode);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setMode(initialMode);
    setError('');
    setSuccessMsg('');
  }, [initialMode]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    const trimmedUser = username.trim();
    if (!trimmedUser) {
      setError('Email or username is required.');
      return;
    }
    if (!password) {
      setError('Password is required.');
      return;
    }
    if (mode === 'signUp' && password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }

    setLoading(true);

    try {
      const next: AuthState =
        mode === 'signIn'
          ? await authApi.setAuthState({ action: 'signIn', username: trimmedUser, password })
          : await authApi.setAuthState({ action: 'signUp', username: trimmedUser, password });

      if (next.state === 'signedIn') {
        setSuccessMsg(
          mode === 'signIn'
            ? 'Signed in! Redirecting to your StudyFlow workspace…'
            : 'Account created! Launching your StudyFlow workspace…',
        );
        onAuthChange(next);
      } else if (next.error) {
        setError(next.error);
      } else {
        setError('Authentication could not be completed. Please verify your details.');
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  function switchMode(targetMode?: 'signIn' | 'signUp') {
    setMode(targetMode ?? (mode === 'signIn' ? 'signUp' : 'signIn'));
    setError('');
    setSuccessMsg('');
  }

  const passwordValid = password.length >= 8;

  return (
    <div className="auth-page">
      <div className="cosmic-backdrop" aria-hidden="true">
        <div className="aurora-orb aurora-orb--indigo" />
        <div className="aurora-orb aurora-orb--purple" />
        <div className="aurora-orb aurora-orb--cyan" />
      </div>

      <div className="auth-wrapper">
        {onBackToHome && (
          <button type="button" className="auth-back-btn" onClick={onBackToHome}>
            <ChevronLeftIcon size={16} />
            <span>Back to StudyFlow Home</span>
          </button>
        )}

        <div className="auth-shell">
          {/* Split-screen hero panel */}
          <section className="auth-hero" aria-label="Application overview">
            <div className="auth-hero-top">
              <div className="auth-brand">
                <BrandLogo size={40} animated />
                <div>
                  <span className="auth-brand-name">StudyFlow</span>
                  <span className="auth-brand-tag">Smart Student Platform</span>
                </div>
              </div>

              <div className="auth-pill">
                <SparklesIcon size={14} />
                <span>Intelligent study companion</span>
              </div>

              <h1 className="auth-hero-title">
                Your Goals. Your Time. Your Success.
              </h1>
              <p className="auth-hero-desc">
                Sign in to access your tasks, priority deadlines, study analytics, calendar reminders, and AI-style voice assistant.
              </p>
            </div>

            <div className="auth-preview-card" aria-hidden="true">
              <div className="auth-preview-head">
                <span>Session Focus</span>
                <span className="auth-preview-pct">85% Complete</span>
              </div>
              <div className="auth-preview-bar">
                <div className="auth-preview-bar-fill" />
              </div>
              <ul className="auth-preview-list">
                <li className="auth-preview-item auth-preview-item--done">
                  <CheckCircleIcon size={15} />
                  <span>Review Data Structures trees</span>
                </li>
                <li className="auth-preview-item auth-preview-item--done">
                  <CheckCircleIcon size={15} />
                  <span>Submit Physics lab report</span>
                </li>
                <li className="auth-preview-item">
                  <span className="auth-preview-circle" />
                  <span>Prepare Chemistry flashcards</span>
                </li>
              </ul>
            </div>
          </section>

          {/* Glowing form container */}
          <section className="auth-card">
            <div className="auth-tabs" role="tablist" aria-label="Authentication mode">
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'signIn'}
                className={`auth-tab${mode === 'signIn' ? ' auth-tab--active' : ''}`}
                onClick={() => switchMode('signIn')}
                disabled={loading}
              >
                Sign In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'signUp'}
                className={`auth-tab${mode === 'signUp' ? ' auth-tab--active' : ''}`}
                onClick={() => switchMode('signUp')}
                disabled={loading}
              >
                Create Account
              </button>
            </div>

            <div className="auth-card-head">
              <h2>{mode === 'signIn' ? 'Welcome back' : 'Create your account'}</h2>
              <p>
                {mode === 'signIn'
                  ? 'Enter your email or username and password to continue.'
                  : 'Create an account to save tasks, deadlines, and preferences.'}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="auth-form" noValidate>
              <div className="form-group">
                <label htmlFor="username">Email or Username</label>
                <div className="input-with-icon">
                  <span className="input-icon">
                    <UserIcon size={16} />
                  </span>
                  <input
                    id="username"
                    type="text"
                    className="input-control input-control--icon"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="student@university.edu"
                    required
                    autoComplete="username"
                    disabled={loading}
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="password">Password</label>
                <div className="input-with-icon">
                  <span className="input-icon">
                    <LockIcon size={16} />
                  </span>
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    className="input-control input-control--icon input-control--trailing"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === 'signUp' ? 'Minimum 8 characters' : 'Enter your password'}
                    required
                    autoComplete={mode === 'signIn' ? 'current-password' : 'new-password'}
                    disabled={loading}
                  />
                  <button
                    type="button"
                    className="input-trailing-btn"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    tabIndex={-1}
                  >
                    {showPassword ? <EyeOffIcon size={16} /> : <EyeIcon size={16} />}
                  </button>
                </div>
                {mode === 'signUp' && (
                  <div className={`password-hint${passwordValid ? ' password-hint--ok' : ''}`}>
                    <CheckCircleIcon size={13} />
                    <span>At least 8 characters required</span>
                  </div>
                )}
              </div>

              {error && (
                <div className="form-error" role="alert">
                  <AlertCircleIcon size={16} />
                  <span>{error}</span>
                </div>
              )}

              {successMsg && (
                <div className="form-success" role="status">
                  <CheckCircleIcon size={16} />
                  <span>{successMsg}</span>
                </div>
              )}

              <button type="submit" className="btn btn-neon btn-lg btn-full" disabled={loading}>
                {loading ? (
                  <>
                    <span className="spinner spinner--sm" aria-hidden="true" />
                    Authenticating…
                  </>
                ) : mode === 'signIn' ? (
                  'Sign In to StudyFlow'
                ) : (
                  'Create Account'
                )}
              </button>
            </form>

            <p className="auth-switch">
              {mode === 'signIn' ? "Don't have an account?" : 'Already have an account?'}{' '}
              <button type="button" className="link-btn" onClick={() => switchMode()} disabled={loading}>
                {mode === 'signIn' ? 'Create account' : 'Sign in'}
              </button>
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
