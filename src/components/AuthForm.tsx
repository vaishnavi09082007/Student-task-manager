/**
 * AuthForm — handles sign-in and sign-up using the AuthBasic state machine.
 *
 * We call `authApi.setAuthState({ action, username, password })` which returns
 * an updated AuthState. On success (signedIn) we notify the parent.
 */
import React, { useState } from 'react';
import type { AuthState } from '@aws-blocks/bb-auth-basic';
import { authApi as _authApi } from 'aws-blocks';
import {
  AlertCircleIcon,
  BrandLogo,
  CheckCircleIcon,
  EyeIcon,
  EyeOffIcon,
  LockIcon,
  SparklesIcon,
  UserIcon,
} from './Icons';

// Use the real authApi type so props are compatible
type AuthApiType = typeof _authApi;

interface Props {
  authApi: AuthApiType;
  onAuthChange: (state: AuthState) => void;
}

export default function AuthForm({ authApi, onAuthChange }: Props) {
  const [mode, setMode] = useState<'signIn' | 'signUp'>('signIn');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    // Client-side validation — catch obvious mistakes before the round-trip
    if (!username.trim()) {
      setError('Username is required.');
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
      let next: AuthState;
      if (mode === 'signIn') {
        next = await authApi.setAuthState({ action: 'signIn', username, password });
      } else {
        next = await authApi.setAuthState({ action: 'signUp', username, password });
      }

      if (next.state === 'signedIn') {
        onAuthChange(next);
      } else if (next.error) {
        setError(next.error);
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
  }

  const passwordValid = password.length >= 8;

  return (
    <div className="auth-page">
      <div className="auth-shell">
        {/* Brand showcase panel */}
        <section className="auth-hero" aria-label="Application overview">
          <div className="auth-hero-top">
            <div className="auth-brand">
              <BrandLogo size={38} />
              <div>
                <span className="auth-brand-name">StudyFlow</span>
                <span className="auth-brand-tag">Student Task Manager</span>
              </div>
            </div>

            <div className="auth-pill">
              <SparklesIcon size={14} />
              <span>Focused academic workspace</span>
            </div>

            <h1 className="auth-hero-title">
              Stay on top of every assignment, deadline, and study goal.
            </h1>
            <p className="auth-hero-desc">
              Organize your coursework in a distraction-free dashboard with real-time progress tracking and clean task management.
            </p>
          </div>

          <div className="auth-preview-card" aria-hidden="true">
            <div className="auth-preview-head">
              <span>Today&apos;s Progress</span>
              <span className="auth-preview-pct">75%</span>
            </div>
            <div className="auth-preview-bar">
              <div className="auth-preview-bar-fill" />
            </div>
            <ul className="auth-preview-list">
              <li className="auth-preview-item auth-preview-item--done">
                <CheckCircleIcon size={15} />
                <span>Review Linear Algebra notes</span>
              </li>
              <li className="auth-preview-item auth-preview-item--done">
                <CheckCircleIcon size={15} />
                <span>Submit Biology lab report</span>
              </li>
              <li className="auth-preview-item">
                <span className="auth-preview-circle" />
                <span>Read Chapter 5: Operating Systems</span>
              </li>
            </ul>
          </div>
        </section>

        {/* Auth form panel */}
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
              Sign in
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signUp'}
              className={`auth-tab${mode === 'signUp' ? ' auth-tab--active' : ''}`}
              onClick={() => switchMode('signUp')}
              disabled={loading}
            >
              Create account
            </button>
          </div>

          <div className="auth-card-head">
            <h2>{mode === 'signIn' ? 'Welcome back' : 'Create your account'}</h2>
            <p>
              {mode === 'signIn'
                ? 'Sign in with your username and password to access your tasks.'
                : 'Set up your personal workspace in seconds.'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="auth-form" noValidate>
            <div className="form-group">
              <label htmlFor="username">Username</label>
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
                  placeholder="Enter your username"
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
                  placeholder={mode === 'signUp' ? 'At least 8 characters' : 'Enter your password'}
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
                  <span>Must be at least 8 characters long</span>
                </div>
              )}
            </div>

            {error && (
              <div className="form-error" role="alert">
                <AlertCircleIcon size={16} />
                <span>{error}</span>
              </div>
            )}

            <button type="submit" className="btn btn-primary btn-lg btn-full" disabled={loading}>
              {loading ? (
                <>
                  <span className="spinner spinner--sm" aria-hidden="true" />
                  Please wait…
                </>
              ) : mode === 'signIn' ? (
                'Sign in to StudyFlow'
              ) : (
                'Create account'
              )}
            </button>
          </form>

          <p className="auth-switch">
            {mode === 'signIn' ? "Don't have an account?" : 'Already have an account?'}{' '}
            <button type="button" className="link-btn" onClick={() => switchMode()} disabled={loading}>
              {mode === 'signIn' ? 'Sign up' : 'Sign in'}
            </button>
          </p>
        </section>
      </div>
    </div>
  );
}
