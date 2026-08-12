/**
 * AuthForm — handles sign-in and sign-up using the AuthBasic state machine.
 *
 * We call `authApi.setAuthState({ action, username, password })` which returns
 * an updated AuthState. On success (signedIn) we notify the parent.
 */
import React, { useState } from 'react';
import type { AuthState } from '@aws-blocks/bb-auth-basic';
import { authApi as _authApi } from 'aws-blocks';

// Use the real authApi type so props are compatible
type AuthApiType = typeof _authApi;

interface Props {
  authApi: AuthApiType;
  onAuthChange: (state: AuthState) => void;
}

export default function AuthForm({ authApi, onAuthChange }: Props) {
  // 'signIn' | 'signUp'
  const [mode, setMode] = useState<'signIn' | 'signUp'>('signIn');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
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

  function switchMode() {
    setMode(mode === 'signIn' ? 'signUp' : 'signIn');
    setError('');
  }

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h2>{mode === 'signIn' ? 'Sign in' : 'Create account'}</h2>

        <form onSubmit={handleSubmit} className="auth-form" noValidate>
          <div className="form-group">
            <label htmlFor="username">Username</label>
            <input
              id="username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter your username"
              required
              autoComplete="username"
              disabled={loading}
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === 'signUp' ? 'At least 8 characters' : 'Enter your password'}
              required
              autoComplete={mode === 'signIn' ? 'current-password' : 'new-password'}
              disabled={loading}
            />
          </div>

          {error && <p className="form-error" role="alert">{error}</p>}

          <button type="submit" className="btn btn-primary btn-full" disabled={loading}>
            {loading ? 'Please wait…' : mode === 'signIn' ? 'Sign in' : 'Create account'}
          </button>
        </form>

        <p className="auth-switch">
          {mode === 'signIn' ? "Don't have an account?" : 'Already have an account?'}{' '}
          <button type="button" className="link-btn" onClick={switchMode} disabled={loading}>
            {mode === 'signIn' ? 'Sign up' : 'Sign in'}
          </button>
        </p>
      </div>
    </div>
  );
}
